// Cinder Bout — hand-in program.
// Copies the playable game and its screenshots into the output folder,
// then asks the vendored dossier builder to describe them.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFileSync } from "node:fs";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Start from a clean slate so stale files never leak into a submission.
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

for (const folder of ["game", "screenshots"]) {
  cpSync(join(here, folder), join(outDir, folder), { recursive: true });
}

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(here, caps);
  writeFileSync(join(outDir, "dossier.json"), dossier);
  console.log(`Cinder Bout handed in: ${dossier.byteLength} dossier bytes -> ${outDir}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(err.message);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
