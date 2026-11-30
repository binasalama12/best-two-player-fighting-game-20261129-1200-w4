import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

// Resolve paths: this file lives in the repo root, output comes from env.
const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// Caps required by the competition dossier format.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  // The output directory may be a mount point: create if needed, never remove.
  mkdirSync(outputDir, { recursive: true });

  // Copy the playable game and its screenshots verbatim into the output.
  cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
  cpSync(join(repoDir, 'screenshots'), join(outputDir, 'screenshots'), {
    recursive: true,
  });

  // buildDossier is synchronous and returns the dossier file as raw bytes;
  // write them exactly as returned — no stringify, no re-encoding.
  const dossierBytes = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);
  console.log(`dossier.json: ${dossierBytes.byteLength} bytes`);
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  const kind = err instanceof DossierError ? 'DossierError' : 'Error';
  console.error(`${kind}: ${message}`);
  process.exitCode = 1;
}
