// Nova Bloom's hand-in program (Node 22, standard library only). It copies this
// repository's game/ and screenshots/ to /output and writes /output/dossier.json,
// the summary the judge reads, with the kit's vendored make.fun library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output. The program runs
// twice in the grader and both runs must write the same bytes, so it writes
// nothing but the copied files and the dossier, and never a timestamp.
import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  buildDossier,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: the dossier text cap shapes the bytes, the
// rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(lines: string[]): never {
  for (const line of lines) console.error(line);
  process.exit(1);
}

// Walk a tree once and collect what the gate would refuse: a symlink, a path over
// its cap, too many entries, too many bytes, a missing or oversized index.html, and
// for screenshots/ a bad name, a bad format or an oversized file.
function checkTree(root: string, label: string): string[] {
  const problems: string[] = [];
  const fmt = (n: number) => n.toLocaleString('en-US');
  let entries = 0;
  let bytes = 0;
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    let listing;
    try {
      listing = readdirSync(rel === '' ? root : join(root, rel), { withFileTypes: true });
    } catch {
      problems.push(`${label}: ${rel === '' ? label : `${label}/${rel}`} cannot be read`);
      continue;
    }
    for (const e of listing) {
      const path = rel === '' ? e.name : `${rel}/${e.name}`;
      entries += 1;
      if (Buffer.byteLength(path) > 1000) problems.push(`${label} cap: ${label}/${path} is over 1,000 bytes of path`);
      let st;
      try {
        st = lstatSync(join(root, path));
      } catch {
        problems.push(`${label}: ${label}/${path} cannot be read`);
        continue;
      }
      if (st.isSymbolicLink()) problems.push(`${label}: ${label}/${path} is a symbolic link (${label}/ holds plain files only)`);
      else if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) bytes += st.size;
    }
  }
  if (entries > 993) problems.push(`${label} cap: ${label}/ has ${fmt(entries)} files and directories (max 993)`);
  if (bytes > 50331648) problems.push(`${label} cap: ${label}/'s files come to ${fmt(bytes)} bytes (max 50,331,648)`);
  return problems;
}

function checkShots(dir: string): string[] {
  const problems: string[] = [];
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  let names: string[] = [];
  try {
    names = readdirSync(dir)
      .filter((n) => {
        try {
          return lstatSync(join(dir, n)).isFile() && !n.startsWith('.');
        } catch {
          return false;
        }
      })
      .sort();
  } catch {
    return ['dossier: screenshots/ is missing or not a directory'];
  }
  if (names.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  if (names.length > 4) problems.push(`dossier cap: screenshots/ has ${names.length} files (max 4)`);
  for (const name of names) {
    const path = join(dir, name);
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const size = lstatSync(path).size;
    if (size > 262144) problems.push(`dossier cap: screenshots/${name} is ${size.toLocaleString('en-US')} bytes (max 262,144)`);
    const head = Buffer.alloc(8);
    const fd = openSync(path, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

const gameDir = join(here, 'game');
const shotsDir = join(here, 'screenshots');
const problems: string[] = [];
if (!existsSync(gameDir)) {
  fail(['main.ts: game/ is missing (the static files a browser opens, index.html at its root)']);
}
if (!existsSync(join(gameDir, 'index.html'))) {
  problems.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
} else if (lstatSync(join(gameDir, 'index.html')).size > INDEX_HTML_MAX_BYTES) {
  problems.push(`dossier cap: game/index.html is over ${INDEX_HTML_MAX_BYTES.toLocaleString('en-US')} bytes`);
}
problems.push(...checkTree(gameDir, 'game'));
problems.push(...checkShots(shotsDir));
if (problems.length > 0) fail(['main.ts: the entry fails its own checks:', ...problems.map((p) => `  ${p}`)]);

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  fail([
    'main.ts: no dossier.json written: buildDossier refuses this entry.',
    `  (buildDossier stopped at the first it met: ${err.message})`,
    `  (caps checked first: dossier at most ${DOSSIER_MAX_BYTES.toLocaleString('en-US')} bytes, ${DOSSIER_MAX_IMAGES} images; game paths at most ${GAME_PATH_MAX_BYTES} bytes)`,
  ]);
}
console.log(`main.ts: wrote ${out}/game, ${out}/screenshots and ${out}/dossier.json`);
