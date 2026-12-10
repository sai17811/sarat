import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const parts = await Promise.all(['01', '02'].map((part) =>
  readFile(new URL(`media/doomsday/projector-${part}.bin`, root))));
const trailer = Buffer.concat(parts);
const sha = createHash('sha1').update(`blob ${trailer.length}\0`).update(trailer).digest('hex');
if (sha !== 'e9f9cbcbe3d66c7884051e68de5f4fc3545887b2') {
  throw new Error('Projector video checksum does not match the approved cut.');
}
await mkdir(new URL('public/cinema/', root), { recursive: true });
await writeFile(new URL('public/cinema/sarathi-doomsday-from-10s.mp4', root), trailer);
console.log('Prepared verified Doomsday projector video.');
