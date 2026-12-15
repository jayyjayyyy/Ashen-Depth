// Backup code: export from one device, import on another, and refuse broken codes.
import assert from "node:assert/strict";
const mk = (init = {}) => { const m = new Map(Object.entries(init)); return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), _m: m }; };
globalThis.localStorage = mk();
const S = await import("../src/game/save.js");

const from = mk({ "ashen-depths-save-v1": JSON.stringify({ version: 1, char: { classId: "samurai", level: 7, floor: 10 } }), "ashen-depths-codex-v1": '{"n":"ü✹"}', "other-app": "not ours" });
const code = S.exportBackup(from);
assert.ok(code.startsWith("ASHEN1:"));
assert.ok(!code.includes("not ours"));

const to = mk({ "ashen-depths-feats-v1": "replaced", "other-app": "kept" });
const r = S.importBackup(code, to);
assert.equal(r.ok, true);
assert.equal(r.char.level, 7);
assert.equal(to.getItem("ashen-depths-codex-v1"), '{"n":"ü✹"}');
assert.equal(to.getItem("ashen-depths-feats-v1"), null);
assert.equal(to.getItem("other-app"), "kept");

assert.equal(S.readBackup(code.replace(/(.{20})/g, "$1\n ")).ok, true, "line breaks from pasting are fine");
assert.equal(S.readBackup("hello").ok, false);
assert.equal(S.readBackup(code.slice(0, -4)).ok, false);
const before = to.getItem("ashen-depths-save-v1");
assert.equal(S.importBackup(code.slice(0, 60), to).ok, false);
assert.equal(to.getItem("ashen-depths-save-v1"), before, "a broken code changes nothing");
console.log("backup tests passed");
