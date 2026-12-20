import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.resolve(__dirname, '../../data');
const destDir = path.resolve(__dirname, '../public/data');

if (!fs.existsSync(srcDir)) {
  console.error(`[sync-data] Source directory not found: ${srcDir}`);
  process.exit(1);
}

fs.rmSync(destDir, { recursive: true, force: true });
fs.mkdirSync(destDir, { recursive: true });
fs.cpSync(srcDir, destDir, { recursive: true });
console.log(`[sync-data] Synced ${srcDir} -> ${destDir}`);
