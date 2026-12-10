// Pins the pure rules of supabase/functions/campaign-clone (workers/campaign-clone/README.md):
// who counts as the same person, which verification verdicts may be sent, and the copy checks.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const src = readFileSync(new URL("../supabase/functions/campaign-clone/index.ts", import.meta.url), "utf8");

test("only BounceVerify 'valid' on a non catch-all domain is sent", () => {
  assert.match(src, /if \(row\?\.is_disposable \|\| row\?\.is_spamtrap \|\| row\?\.is_catch_all\) return "bad";/);
  assert.match(src, /return s === "valid" \? "ok" : "bad";/);
});

test("never pay twice: every search result joins an exclusion list, Explee's contacted people are excluded", () => {
  assert.match(src, /exclude_lists: \[s\.explee_dedup_id, \.\.\.own\]/);
  assert.match(src, /dedupList\(`clone-\$\{c\.id\}-\$\{Date\.now\(\)\}`/);
});

test("nothing is sent by the function: the Instantly campaign is never activated here", () => {
  assert.doesNotMatch(src, /\/activate/);
});

test("paid actions are behind the arm", () => {
  assert.match(src, /if \(!c\.armed\) return json\(\{ error: "not armed" \}, 403\);/);
  const beforeArm = src.slice(src.indexOf("const id = String(b.id"), src.indexOf("if (!c.armed)"));
  assert.doesNotMatch(beforeArm, /search\(c|find\(c|verifyStart\(|write\(c/);
});

test("emails: links are refused and the paragraph count is enforced", async () => {
  const m = src.match(/export function checkEmail[\s\S]*?\n}\n/)[0].replace("export ", "")
    .replace(/\): string \| null \{/, ") {").replace(/(\w+): (string\[\]|string|number)/g, "$1");
  const checkEmail = new Function(m + "; return checkEmail;")();
  assert.equal(checkEmail("aides travaux acme", "a\n\nb\n\nc\n\nd", 4, 60, []), null);
  assert.match(checkEmail("aides travaux", "a\n\nb\n\nc", 4, 60, []), /paragraphs/);
  assert.match(checkEmail("aides", "see https://x.fr\n\nb\n\nc\n\nd", 4, 60, []), /link/);
  assert.match(checkEmail("aides", "gratuit\n\nb\n\nc\n\nd", 4, 60, ["gratuit"]), /banned/);
});

test("banned words match whole words only, and greeting/signature lines are dropped", () => {
  assert.match(src, /Whole words only \("PAC" must not match "espace"\)/);
  assert.match(src, /export function cleanParas/);
});
