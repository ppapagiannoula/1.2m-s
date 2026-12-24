// Regenerates the sample library from the Internet Archive metadata API.
// Usage: node scripts/fetch-sample-library.mjs [archive-identifier] [album title] [licence label]
import { writeFile } from 'node:fs/promises';

const [id = 'badpanda018', album = 'Brick City Love Song', source = 'Bad Panda 018, CC BY-NC-SA 3.0'] =
  process.argv.slice(2);
const response = await fetch(`https://archive.org/metadata/${encodeURIComponent(id)}`);
if (!response.ok) throw new Error(`Internet Archive returned ${response.status}`);
const { files, metadata } = await response.json();
const artist = [metadata.creator].flat()[0] ?? 'Unknown artist';

const tracks = files
  .filter((f) => f.name.endsWith('.mp3') && /^\d+/.test(f.name))
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((f, i) => ({
    id: `${id}-${i + 1}`,
    title: f.name.replace(/\.mp3$/, ''),
    artist,
    album,
    source,
    duration: Math.round(Number(f.length)),
    url: `https://archive.org/download/${id}/${encodeURIComponent(f.name)}`,
  }));

const out = new URL('../src/app/features/library/data/sample-tracks.json', import.meta.url);
await writeFile(out, JSON.stringify(tracks, null, 2) + '\n');
console.log(`Wrote ${tracks.length} tracks. Review the titles before committing.`);
