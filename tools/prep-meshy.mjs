// Get a Meshy GLB export ready for the game:
//   - renames its attack clips: the first one listed becomes Attack_<name> (the basic hit),
//     the second becomes Attack_Alt (the alternate swing). Walking/Running/Idle are kept as they are.
//   - shrinks textures to 1024px WebP (Meshy exports 2K PNG/JPEG, far too heavy for phones)
//   - optionally slims the mesh to about --tris triangles (for unrigged models like the Spectral Blade)
//
//   node tools/prep-meshy.mjs IN.glb public/models/boss_hierophant.glb --attack Charged_Spell_Cast_1 --alt Mage_Spell_Cast_2
//   node tools/prep-meshy.mjs IN.glb public/models/spectralblade.glb --tris 8000
//
// --attack / --alt match clip names loosely (case and spaces/underscores ignored, substring ok).
// --drop NAME removes a clip. Run with --list to just print the clips in a file.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { textureCompress, simplify, weld, prune, dedup } from "@gltf-transform/functions";
import { MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const args = process.argv.slice(2);
const [input, output] = args.filter((a, i) => !a.startsWith("--") && !(args[i - 1] || "").startsWith("--"));
const opt = (k) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };
const drops = args.flatMap((a, i) => (a === "--drop" ? [args[i + 1]] : []));
if (!input) { console.error("Usage: node tools/prep-meshy.mjs IN.glb OUT.glb [--attack NAME] [--alt NAME] [--drop NAME] [--tris N] [--list]"); process.exit(2); }

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.read(input);
const root = doc.getRoot();
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const clips = root.listAnimations();
console.log(`${input}: ${clips.length} clips: ${clips.map((c) => c.getName()).join(", ") || "(none)"}`);
let tris = 0;
for (const m of root.listMeshes()) for (const p of m.listPrimitives()) tris += (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3;
console.log(`  ${Math.round(tris)} triangles, ${root.listTextures().length} textures`);
if (args.includes("--list") || !output) process.exit(0);

const pick = (name) => name && clips.find((c) => norm(c.getName()).includes(norm(name)));
for (const d of drops) { const c = pick(d); if (c) { console.log(`  drop ${c.getName()}`); c.dispose(); } }
const attack = pick(opt("attack")), alt = pick(opt("alt"));
if (opt("attack") && !attack) { console.error(`  no clip matches --attack ${opt("attack")}`); process.exit(1); }
if (opt("alt") && !alt) { console.error(`  no clip matches --alt ${opt("alt")}`); process.exit(1); }
if (attack) { const n = `Attack_${attack.getName().replace(/^attack_?/i, "").replace(/\W+/g, "_")}`; console.log(`  ${attack.getName()} -> ${n}`); attack.setName(n); }
if (alt) { console.log(`  ${alt.getName()} -> Attack_Alt`); alt.setName("Attack_Alt"); }

const target = Number(opt("tris") || 0);
if (target && tris > target) {
  await MeshoptSimplifier.ready;
  await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: target / tris, error: 0.01 }));
  let after = 0;
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) after += p.getIndices().getCount() / 3;
  console.log(`  simplified ${Math.round(tris)} -> ${Math.round(after)} triangles`);
}
await doc.transform(
  dedup(),
  prune(),
  textureCompress({ encoder: sharp, targetFormat: "webp", resize: [1024, 1024], quality: 82 }),
);
await io.write(output, doc);
const { statSync } = await import("node:fs");
console.log(`  wrote ${output} (${(statSync(output).size / 1048576).toFixed(2)} MB)`);
