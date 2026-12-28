import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import visits from "../api/visits.js";

test("the database owns counts, deduplication, presence expiry and network limits", async (t) => {
  const db = new PGlite();
  t.after(() => db.close());
  await db.exec(
    readFileSync("supabase/migrations/202612280001_visitors.sql", "utf8"),
  );
  const id = randomUUID();
  const record = async (uid, download = false) =>
    (
      await db.query("select portfolio_stats.record_event($1,$2,$3) as total", [
        uid,
        "a".repeat(64),
        download,
      ])
    ).rows[0].total;
  const summary = async () =>
    (await db.query("select * from portfolio_stats.summary")).rows[0];
  await db.exec("set role portfolio_tracker");
  await assert.rejects(
    db.exec("update portfolio_stats.totals set visitors=999"),
    /permission denied/,
  );
  await assert.rejects(
    db.exec("select * from portfolio_stats.visitors"),
    /permission denied/,
  );
  assert.equal(await record(id, true), null);
  assert.equal(await record(id), 1);
  assert.equal(await record(id), 1);
  await record(id, true);
  await record(id, true);
  await db.exec("reset role");
  assert.deepEqual(await summary(), {
    unique_visitors: 1,
    active_visitors: 1,
    cv_downloads: 1,
  });
  await db.exec(
    "update portfolio_stats.visitors set last_seen=now()-interval '91 seconds',last_download=now()-interval '61 seconds'",
  );
  assert.equal((await summary()).active_visitors, 0);
  await record(id);
  await record(id, true);
  assert.equal((await summary()).cv_downloads, 2);
  assert.equal((await summary()).active_visitors, 1);
  for (let i = 2; i <= 12; i++) assert.equal(await record(randomUUID()), i);
  assert.equal(await record(randomUUID()), null);
  assert.equal(await record(id), 12);
});
test("API rejects cross-site writes and forged cookies, and fails open for the PDF", async () => {
  const env = {
    VERCEL: "1",
    SUPABASE_DB_URL: "postgres://invalid",
    VISITOR_SECRET: randomUUID(),
  };
  const headers = {
    host: "example.com",
    origin: "https://example.com",
    "x-portfolio": "visit",
    "x-vercel-forwarded-for": "192.0.2.2",
    "sec-fetch-site": "cross-site",
  };
  const req = { headers, method: "POST", url: "/api/visits" };
  const res = {
    setHeader(k, v) {
      this[k] = v;
    },
    writeHead(status, h) {
      this.status = status;
      this.headers = h;
    },
    end() {},
  };
  await visits(req, res, env);
  assert.equal(res.status, 403);
  headers["sec-fetch-site"] = "same-origin";
  await visits(req, res, env);
  assert.equal(res.status, 202);
  assert.match(res["Set-Cookie"], /HttpOnly.*Secure/);
  headers.cookie = res["Set-Cookie"]
    .split(";")[0]
    .replace(/.{64}$/, "0".repeat(64));
  await visits(req, res, env);
  assert.equal(res.status, 202);
  await visits({ ...req, method: "GET", url: "/api/visits?cv" }, res, {});
  assert.equal(res.status, 302);
  assert.match(res.headers.Location, /\.pdf$/);
});
