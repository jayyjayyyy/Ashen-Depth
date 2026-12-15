// Progress is saved only at bonfires (every 5th floor). Quitting mid-floor
// brings you back to the last bonfire you rested at.
const KEY = "ashen-depths-save-v1";
const LOST_KEY = "ashen-depths-lost-embers";

export function saveGame(char) {
  try { localStorage.setItem(KEY, JSON.stringify({ version: 1, savedAt: Date.now(), char })); return true; }
  catch { return false; }
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data?.char) return null;
    // Iaido Dash was replaced by Riposte.
    for (const list of [data.char.slots, data.char.unlocked]) if (Array.isArray(list)) list.forEach((id, i) => { if (id === "iaido_dash") list[i] = "riposte"; });
    return data;
  } catch { return null; }
}

export function clearSave() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } clearLostEmbers(); }

// Embers dropped when you die: { floor, amount }. Only one pile exists; dying again replaces it.
export function saveLostEmbers(pile) { try { localStorage.setItem(LOST_KEY, JSON.stringify(pile)); } catch { /* ignore */ } }
export function loadLostEmbers() { try { return JSON.parse(localStorage.getItem(LOST_KEY) || "null"); } catch { return null; } }
export function clearLostEmbers() { try { localStorage.removeItem(LOST_KEY); } catch { /* ignore */ } }

// ---- Backup code ----
// Everything the game keeps on this device (saved run, best floors, codex, feats, ascension, settings) as one
// text code. Copy it somewhere safe, then paste it back on a new phone or after reinstalling.
const PREFIX = "ashen-depths-";
const CODE_HEAD = "ASHEN1:";

const toB64 = (str) => { const bytes = new TextEncoder().encode(str); let bin = ""; for (const b of bytes) bin += String.fromCharCode(b); return btoa(bin); };
const fromB64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
const sum = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };

export function exportBackup(store = localStorage) {
  const data = {};
  for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k && k.startsWith(PREFIX)) data[k] = store.getItem(k); }
  const body = JSON.stringify({ v: 1, at: Date.now(), data });
  return CODE_HEAD + toB64(body) + "." + sum(body);
}

// Checks a pasted code. Returns { ok: true, keys, savedAt, char } or { ok: false, why }.
export function readBackup(code) {
  const c = String(code || "").replace(/\s+/g, "");
  if (!c.startsWith(CODE_HEAD)) return { ok: false, why: "That isn't an Ashen Depths backup code." };
  const [b64, check] = c.slice(CODE_HEAD.length).split(".");
  let body;
  try { body = fromB64(b64); } catch { return { ok: false, why: "That code is incomplete. Copy the whole code and try again." }; }
  if (sum(body) !== check) return { ok: false, why: "That code is incomplete or changed. Copy the whole code and try again." };
  let parsed;
  try { parsed = JSON.parse(body); } catch { return { ok: false, why: "That code couldn't be read." }; }
  const data = parsed?.data;
  if (!data || typeof data !== "object") return { ok: false, why: "That code has nothing in it." };
  const keys = Object.keys(data).filter((k) => k.startsWith(PREFIX) && typeof data[k] === "string");
  let char = null;
  try { char = JSON.parse(data[KEY] || "null")?.char || null; } catch { /* ignore */ }
  return { ok: true, keys, data, savedAt: parsed.at || null, char };
}

// Replaces everything the game has saved on this device with the backup. Returns the readBackup result.
export function importBackup(code, store = localStorage) {
  const r = readBackup(code);
  if (!r.ok) return r;
  const old = [];
  for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k && k.startsWith(PREFIX)) old.push(k); }
  try {
    old.forEach((k) => store.removeItem(k));
    r.keys.forEach((k) => store.setItem(k, r.data[k]));
  } catch { return { ok: false, why: "This device wouldn't save the backup. Free up some space and try again." }; }
  return r;
}
