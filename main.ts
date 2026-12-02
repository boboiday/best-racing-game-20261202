// Ember Coast Grand Prix — hand-in program for the make.fun racing bounty.
// Copies game/ and screenshots/ into the output directory and writes the
// dossier the platform scores, using the vendored make.fun library.
import { closeSync, cpSync, existsSync, mkdirSync, openSync, readdirSync, readSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: GAME_PATH_MAX_BYTES,
};

function walkFiles(dir: string, base: string, out: string[]): void {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = join(base, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkFiles(full, rel, out);
    } else if (st.isFile()) {
      out.push(rel);
    }
  }
}

function listRefusals(outDir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(outDir, 'game');
  const shotsDir = join(outDir, 'screenshots');
  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    problems.push('missing game directory');
  } else {
    const indexPath = join(gameDir, 'index.html');
    if (!existsSync(indexPath)) {
      problems.push('missing game/index.html');
    } else if (statSync(indexPath).size > INDEX_HTML_MAX_BYTES) {
      problems.push(`game/index.html is ${statSync(indexPath).size} bytes, over the ${INDEX_HTML_MAX_BYTES} byte cap`);
    }
    const entries: string[] = [];
    walkFiles(gameDir, 'game', entries);
    if (entries.length > 993) {
      problems.push(`game/ holds ${entries.length} files, over the 993 file cap`);
    }
    let totalBytes = 0;
    for (const rel of entries) {
      const size = statSync(join(outDir, rel)).size;
      totalBytes += size;
      if (Buffer.byteLength(rel, 'utf8') - 5 > GAME_PATH_MAX_BYTES) {
        problems.push(`game path too long: ${rel}`);
      }
    }
    if (totalBytes > 50331648) {
      problems.push(`game/ totals ${totalBytes} bytes, over the 50331648 byte cap`);
    }
  }
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    problems.push('missing screenshots directory');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => statSync(join(shotsDir, n)).isFile());
    if (shots.length === 0) {
      problems.push('screenshots/ holds no image');
    }
    if (shots.length > DOSSIER_MAX_IMAGES) {
      problems.push(`screenshots/ holds ${shots.length} images, over the ${DOSSIER_MAX_IMAGES} image cap`);
    }
    for (const name of shots) {
      const full = join(shotsDir, name);
      const size = statSync(full).size;
      const okName = /^\d+-[a-z0-9-]+\.(png|jpe?g)$/i.test(name);
      if (!okName) problems.push(`bad screenshot name: ${name}`);
      if (size > 262144) problems.push(`screenshot ${name} is ${size} bytes, over the 262144 byte cap`);
      const head = new Uint8Array(4);
      const fd = openSync(full, 'r');
      readSync(fd, head, 0, 4, 0);
      closeSync(fd);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      if (!isJpeg && !isPng) problems.push(`screenshot ${name} is neither PNG nor JPEG`);
    }
  }
  return problems;
}

async function main(): Promise<void> {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const gameSrc = join(REPO_ROOT, 'game');
  const shotsSrc = join(REPO_ROOT, 'screenshots');
  if (existsSync(gameSrc)) cpSync(gameSrc, join(OUTPUT_DIR, 'game'), { recursive: true });
  if (existsSync(shotsSrc)) cpSync(shotsSrc, join(OUTPUT_DIR, 'screenshots'), { recursive: true });

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(OUTPUT_DIR, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`dossier refused: ${err.message}${err.limit ? ` (limit: ${err.limit})` : ''}`);
    } else {
      console.error(`dossier failed: ${err instanceof Error ? err.message : String(err)}`);
    }
    for (const problem of listRefusals(OUTPUT_DIR)) {
      console.error(` - ${problem}`);
    }
    process.exit(1);
  }
  if (dossier.length > DOSSIER_MAX_BYTES) {
    console.error(`dossier is ${dossier.length} bytes, over the ${DOSSIER_MAX_BYTES} byte cap`);
    process.exit(1);
  }
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);
  console.log(`dossier written: ${join(OUTPUT_DIR, 'dossier.json')} (${dossier.length} bytes)`);
}

await main();
