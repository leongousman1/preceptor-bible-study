// Self-hosted Scripture corpus (1769 KJV + full 15-book Apocrypha).
// Sourced from seven1m/open-bibles `eng-kjv.osis.xml` (Public Domain) and bundled as
// per-book JSON under src/data/scripture. No runtime external API dependency.
import { OSIS_ID } from '@/lib/bible';

// Vite splits each per-book JSON into its own lazy chunk, loaded on first access.
const bookModules = import.meta.glob('../data/scripture/*.json');

const cache = new Map();

export async function loadBook(bookName) {
  const osisId = OSIS_ID[bookName];
  if (!osisId) throw new Error(`Unknown book: ${bookName}`);
  if (cache.has(osisId)) return cache.get(osisId);
  const importer = bookModules[`../data/scripture/${osisId}.json`];
  if (!importer) throw new Error(`Corpus missing for ${bookName}`);
  // Vite glob imports are typed as unknown; each bundled book JSON has
  // a default export with chapters keyed by chapter number.
  const mod = /** @type {{ default: { chapters: Record<string, Array<{ verse: number, text: string }>> } }} */ (await importer());
  cache.set(osisId, mod.default);
  return mod.default;
}

// Returns { verses: [{ verse, text }] } — the same shape the Reader expects.
export async function getChapter(book, chapter) {
  const data = await loadBook(book);
  const verses = data.chapters[String(chapter)] || [];
  return { verses: verses.map((v) => ({ verse: v.verse, text: v.text })) };
}