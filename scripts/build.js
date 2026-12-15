import { execFileSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { releasePolicy } from '../extension/lib/release-policy.js';
import { bundleExtension } from './bundle.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const preview = process.argv.includes('--preview');
const source = join(root, 'extension');
const dist = join(root, 'dist');

async function bytesIn(directory, omitData = false) {
  let bytes = 0;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      if (!(omitData && entry.name === 'data')) bytes += await bytesIn(path);
    } else {
      bytes += (await stat(path)).size;
    }
  }
  return bytes;
}

try {
  execFileSync(process.execPath, [join(root, 'scripts/validate-data.js'), ...(preview ? ['--preview'] : [])], {
    stdio: 'inherit'
  });
  if (!preview && Object.values(releasePolicy).some(decision => !decision)) {
    throw new Error('Release requires the decisions in SRS section 9.');
  }
  const manifest = JSON.parse(await readFile(join(source, 'manifest.json'), 'utf8'));
  if (manifest.permissions.includes('search') !== releasePolicy.searchApproved) {
    throw new Error('The manifest search permission must match the approved search policy.');
  }
  await bundleExtension();
  const bytes = await bytesIn(source, true);
  if (bytes > 500_000) throw new Error(`Extension code and assets exceed 500 KB (${bytes} bytes).`);

  await mkdir(dist, { recursive: true });
  const stage = await mkdtemp(join(dist, '.freshmind-'));
  const name = preview ? 'freshmind-preview.zip' : 'freshmind.zip';
  try {
    await cp(source, join(stage, 'extension'), { recursive: true });
    execFileSync('zip', ['-q', '-r', join(stage, name), '.'], { cwd: join(stage, 'extension') });
    const size = (await stat(join(stage, name))).size;
    if (size > 1_000_000) throw new Error(`ZIP exceeds 1 MB (${size} bytes).`);
    await rename(join(stage, name), join(dist, name));
    console.log(`dist/${name} (${size} bytes ZIP, ${bytes} bytes excluding data)`);
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
