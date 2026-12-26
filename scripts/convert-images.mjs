// Converts the supplied JPEG illustrations into the WebP files named in
// docs/implementation-contract.md. The source JPEGs are only read, never written.
//
// Mapping chosen from the image contents (the drink and the speech bubble):
//   200.jpeg  happy teapot, black tea, 「紅茶なら大歓迎！」       -> teapot_black_tea.webp
//   418.jpeg  angry teapot, coffee pot, 「コーヒーは勘弁」         -> teapot_coffee.webp
//   206.jpeg  reluctant teapot, green tea, 「緑茶なら…まあいいだろう」 -> teapot_green_tea.webp
//
// Usage: node scripts/convert-images.mjs
import { mkdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(root, 'public', 'assets');
const mapping = [
  ['200.jpeg', 'teapot_black_tea.webp', 768],
  ['418.jpeg', 'teapot_coffee.webp', 768],
  ['206.jpeg', 'teapot_green_tea.webp', 768],
  ['top.jpeg', 'teapot_title.webp', 1440],
];

await mkdir(outDir, { recursive: true });
for (const [source, target, sizeLimit] of mapping) {
  const input = path.join(root, source);
  const output = path.join(outDir, target);
  const info = await sharp(input)
    .resize(sizeLimit, sizeLimit, { fit: 'inside' })
    .webp({ quality: 80 })
    .toFile(output);
  const { size } = await stat(output);
  console.log(`${source} -> public/assets/${target} ${info.width}x${info.height} ${size} bytes`);
}
