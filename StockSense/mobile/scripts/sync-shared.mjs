import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mobileRoot = path.resolve(__dirname, '..');
const webSrc = path.resolve(mobileRoot, '..', 'src');
const sharedDest = path.resolve(mobileRoot, 'src', 'shared');

const filesToSync = [
  'types/index.ts',
  'utils/restocking.ts',
  'utils/forecasting.ts',
  'data/demoData.ts',
  'i18n/translations.ts',
];

for (const rel of filesToSync) {
  const srcPath = path.join(webSrc, rel);
  const destPath = path.join(sharedDest, rel);
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  fs.copyFileSync(srcPath, destPath);
}

console.log(`Synced ${filesToSync.length} shared modules into mobile/src/shared/`);
