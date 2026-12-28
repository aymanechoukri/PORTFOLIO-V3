import test from "node:test";
import assert from "node:assert/strict";
import { validationForm } from "../src/validation.ts";

const email = "demo@example.com";
test("accepts accented, hyphenated and Arabic names and multiline messages", () => {
  for (const name of ["Aymane Chokri", "Jean-Luc", "أمين", "Zoé O'Connor"])
    assert.equal(
      validationForm(name, email, "A project\nwith a deadline"),
      true,
    );
});
test("rejects invalid names, emails, blank messages and trimmed lengths outside the allowed range", () => {
  for (const input of [
    ["123", email, "A valid message"],
    ["Alex", "bad@domain", "A valid message"],
    ["Alex", email, " ".repeat(12)],
    ["Alex", email, "  123456789 "],
    ["Alex", email, "a".repeat(1001)],
  ])
    assert.equal(validationForm(...input), false);
  for (const length of [10, 1000])
    assert.equal(validationForm("Alex", email, "a".repeat(length)), true);
});
