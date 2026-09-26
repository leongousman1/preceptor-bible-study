export const BOOKS = [
  ['Genesis', 50], ['Exodus', 40], ['Leviticus', 27], ['Numbers', 36], ['Deuteronomy', 34], ['Joshua', 24], ['Judges', 21], ['Ruth', 4],
  ['1 Samuel', 31], ['2 Samuel', 24], ['1 Kings', 22], ['2 Kings', 25], ['1 Chronicles', 29], ['2 Chronicles', 36], ['Ezra', 10], ['Nehemiah', 13],
  ['Esther', 10], ['Job', 42], ['Psalms', 150], ['Proverbs', 31], ['Ecclesiastes', 12], ['Song of Solomon', 8], ['Isaiah', 66], ['Jeremiah', 52],
  ['Lamentations', 5], ['Ezekiel', 48], ['Daniel', 12], ['Hosea', 14], ['Joel', 3], ['Amos', 9], ['Obadiah', 1], ['Jonah', 4], ['Micah', 7],
  ['Nahum', 3], ['Habakkuk', 3], ['Zephaniah', 3], ['Haggai', 2], ['Zechariah', 14], ['Malachi', 4],
  ['Matthew', 28], ['Mark', 16], ['Luke', 24], ['John', 21], ['Acts', 28], ['Romans', 16], ['1 Corinthians', 16], ['2 Corinthians', 13],
  ['Galatians', 6], ['Ephesians', 6], ['Philippians', 4], ['Colossians', 4], ['1 Thessalonians', 5], ['2 Thessalonians', 3], ['1 Timothy', 6],
  ['2 Timothy', 4], ['Titus', 3], ['Philemon', 1], ['Hebrews', 13], ['James', 5], ['1 Peter', 5], ['2 Peter', 3], ['1 John', 5], ['2 John', 1],
  ['3 John', 1], ['Jude', 1], ['Revelation', 22],
].map(([name, chapters], i) => ({ name, chapters, testament: i < 39 ? 'OT' : 'NT' }));

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const ALIASES = { psalm: 'Psalms', ps: 'Psalms', song: 'Song of Solomon', songofsongs: 'Song of Solomon', rev: 'Revelation', revelations: 'Revelation' };

export function findBook(input) {
  const n = norm(input);
  if (!n) return null;
  if (ALIASES[n]) return BOOKS.find((b) => b.name === ALIASES[n]);
  return BOOKS.find((b) => norm(b.name) === n) || (n.length >= 2 ? BOOKS.find((b) => norm(b.name).startsWith(n)) : null) || null;
}

export function parseReference(q) {
  if (!q) return null;
  const m = q.trim().match(/^((?:[1-3]\s*)?[a-zA-Z][a-zA-Z .]*?)\s*(\d+)(?:\s*:\s*(\d+)(?:\s*-\s*(\d+))?)?$/);
  if (!m) return null;
  const book = findBook(m[1]);
  if (!book) return null;
  const chapter = Number(m[2]);
  if (chapter < 1 || chapter > book.chapters) return null;
  const verse = m[3] ? Number(m[3]) : null;
  const verseEnd = m[4] ? Number(m[4]) : verse;
  return { book: book.name, chapter, verse, verseEnd };
}

export const formatRef = (r) =>
  `${r.book} ${r.chapter}${r.verse ? `:${r.verse}` : ''}${r.verseEnd && r.verseEnd !== r.verse ? `-${r.verseEnd}` : ''}`;

export const verseRef = (book, chapter, verse) => `${book} ${chapter}:${verse}`;

export const startVerseRef = (str) => {
  const r = parseReference(str);
  return verseRef(r.book, r.chapter, r.verse || 1);
};

export const refCovers = (range, book, chapter, verse) =>
  !!range && range.book === book && range.chapter === chapter && verse >= range.verse && verse <= (range.verseEnd || range.verse);

export function neighborChapter(book, chapter, delta) {
  const i = BOOKS.findIndex((b) => b.name === book);
  const c = chapter + delta;
  if (c >= 1 && c <= BOOKS[i].chapters) return { book, chapter: c };
  const j = i + delta;
  if (j < 0 || j >= BOOKS.length) return null;
  return { book: BOOKS[j].name, chapter: delta > 0 ? 1 : BOOKS[j].chapters };
}

export const s12For = (mappings, r) => (r ? mappings.filter((m) => refCovers(m.range, r.book, r.chapter, r.verse)) : []);