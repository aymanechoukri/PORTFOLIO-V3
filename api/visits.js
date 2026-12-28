import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import postgres from "postgres";
import cv from "../src/cv.json" with { type: "json" };

let db;
export default async function visits(req, res, env = process.env) {
  const { SUPABASE_DB_URL: url, VISITOR_SECRET: key } = env;
  const headers = req.headers;
  const download =
    req.method === "GET" &&
    new URLSearchParams(req.url.split("?")[1] || "").has("cv");
  res.setHeader("Cache-Control", "private, no-store");
  function finish(status, total) {
    if (download) {
      res.writeHead(302, { Location: encodeURI(cv.path) });
      return res.end();
    }
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(total ? { total } : {}));
  }
  if (!download && req.method !== "POST") return finish(405);
  if (!url || !key || key.length < 32) return finish(204);
  const local =
    !env.VERCEL && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(headers.host);
  const ip = local
    ? req.socket.remoteAddress
    : env.VERCEL
      ? headers["x-vercel-forwarded-for"]
      : null;
  if (
    !isIP(ip || "") ||
    headers["sec-fetch-site"] !== "same-origin" ||
    (!download &&
      (headers.origin !== (local ? "http" : "https") + "://" + headers.host ||
        headers["x-portfolio"] !== "visit"))
  )
    return finish(403);
  const sign = (text) => createHmac("sha256", key).update(text).digest("hex");
  const name = local ? "ac_visit" : "__Host-ac_visit";
  const cookie =
    headers.cookie
      ?.split(/;\s*/)
      .find((v) => v.startsWith(name + "="))
      ?.slice(name.length + 1) ?? "";
  const [id, expiry, mac] = cookie.split(".");
  if (
    !/^[0-9a-f-]{36}$/.test(id) ||
    !(Number(expiry) > Date.now()) ||
    !/^\w{64}$/.test(mac ?? "") ||
    !timingSafeEqual(Buffer.from(mac), Buffer.from(sign(id + "." + expiry)))
  ) {
    if (download) return finish(204);
    const token = randomUUID() + "." + (Date.now() + 31536000000);
    res.setHeader(
      "Set-Cookie",
      name +
        "=" +
        token +
        "." +
        sign(token) +
        "; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000" +
        (local ? "" : "; Secure"),
    );
    return finish(202);
  }
  try {
    // Never ship the connection string or signed network identifier to the client.
    db ??= postgres(url, {
      prepare: false,
      max: 2,
      idle_timeout: 10,
      connect_timeout: 3,
      ssl:
        local && ["localhost", "127.0.0.1"].includes(new URL(url).hostname)
          ? false
          : { rejectUnauthorized: true },
      onnotice: () => {},
    });
    const network = sign("limit:" + Math.floor(Date.now() / 600000) + ":" + ip);
    const query = db`select portfolio_stats.record_event(${id}::uuid,${network},${download}) as total`;
    const timer = setTimeout(
      () => query.cancel()?.catch(() => {}),
      download ? 800 : 4000,
    );
    try {
      const [{ total }] = await query;
      return total ? finish(200, total) : finish(429);
    } finally {
      clearTimeout(timer);
    }
  } catch {
    console.warn("Portfolio analytics unavailable");
    return finish(503);
  }
}
