// Book model, reference parsing, and corpus mapping.
// Canonical book names are preserved exactly so existing references (e.g. John 1:1)
// remain valid. The full 15-book KJV Apocrypha (testament 'AP') is interleaved OT<NT,
// matching the 1611 KJV order. OSIS_ID maps each display name to its self-hosted
// corpus file id (sourced from seven1m/open-bibles eng-kjv.osis.xml, Public Domain).

const OT_BOOKS = [
  ['Genesis', 50], ['Exodus', 40], ['Leviticus', 27], ['Numbers', 36], ['Deuteronomy', 34], ['Joshua', 24], ['Judges', 21], ['Ruth', 4],
  ['1 Samuel', 31], ['2 Samuel', 24], ['1 Kings', 22], ['2 Kings', 25], ['1 Chronicles', 29], ['2 Chronicles', 36], ['Ezra', 10], ['Nehemiah', 13],
  ['Esther', 10], ['Job', 42], ['Psalms', 150], ['Proverbs', 31], ['Ecclesiastes', 12], ['Song of Solomon', 8], ['Isaiah', 66], ['Jeremiah', 52],
  ['Lamentations', 5], ['Ezekiel', 48], ['Daniel', 12], ['Hosea', 14], ['Joel', 3], ['Amos', 9], ['Obadiah', 1], ['Jonah', 4], ['Micah', 7],
  ['Nahum', 3], ['Habakkuk', 3], ['Zephaniah', 3], ['Haggai', 2], ['Zechariah', 14], ['Malachi', 4],
];

const AP_BOOKS = [
  ['Tobit', 14], ['Judith', 16], ['Rest of Esther', 7], ['Wisdom of Solomon', 19], ['Sirach', 51],
  ['Baruch', 5], ['Epistle of Jeremiah', 1], ['Song of the Three Children', 1], ['Susanna', 1],
  ['Bel and the Dragon', 1], ['1 Maccabees', 16], ['2 Maccabees', 15], ['1 Esdras', 9],
  ['Prayer of Manasseh', 1], ['2 Esdras', 16],
];

const NT_BOOKS = [
  ['Matthew', 28], ['Mark', 16], ['Luke', 24], ['John', 21], ['Acts', 28], ['Romans', 16], ['1 Corinthians', 16], ['2 Corinthians', 13],
  ['Galatians', 6], ['Ephesians', 6], ['Philippians', 4], ['Colossians', 4], ['1 Thessalonians', 5], ['2 Thessalonians', 3], ['1 Timothy', 6],
  ['2 Timothy', 4], ['Titus', 3], ['Philemon', 1], ['Hebrews', 13], ['James', 5], ['1 Peter', 5], ['2 Peter', 3], ['1 John', 5], ['2 John', 1],
  ['3 John', 1], ['Jude', 1], ['Revelation', 22],
];

export const BOOKS = [
  ...OT_BOOKS.map(([name, chapters]) => ({ name, chapters, testament: 'OT' })),
  ...AP_BOOKS.map(([name, chapters]) => ({ name, chapters, testament: 'AP' })),
  ...NT_BOOKS.map(([name, chapters]) => ({ name, chapters, testament: 'NT' })),
];

export const OSIS_ID = {
  Genesis: 'Gen', Exodus: 'Exod', Leviticus: 'Lev', Numbers: 'Num', Deuteronomy: 'Deut', Joshua: 'Josh',
  Judges: 'Judg', Ruth: 'Ruth', '1 Samuel': '1Sam', '2 Samuel': '2Sam', '1 Kings': '1Kgs', '2 Kings': '2Kgs',
  '1 Chronicles': '1Chr', '2 Chronicles': '2Chr', Ezra: 'Ezra', Nehemiah: 'Neh', Esther: 'Esth', Job: 'Job',
  Psalms: 'Ps', Proverbs: 'Prov', Ecclesiastes: 'Eccl', 'Song of Solomon': 'Song', Isaiah: 'Isa',
  Jeremiah: 'Jer', Lamentations: 'Lam', Ezekiel: 'Ezek', Daniel: 'Dan', Hosea: 'Hos', Joel: 'Joel', Amos: 'Amos',
  Obadiah: 'Obad', Jonah: 'Jonah', Micah: 'Mic', Nahum: 'Nah', Habakkuk: 'Hab', Zephaniah: 'Zeph',
  Haggai: 'Hag', Zechariah: 'Zech', Malachi: 'Mal',
  Tobit: 'Tob', Judith: 'Jdt', 'Rest of Esther': 'EsthGr', 'Wisdom of Solomon': 'Wis', Sirach: 'Sir',
  Baruch: 'Bar', 'Epistle of Jeremiah': 'EpJer', 'Song of the Three Children': 'PrAzar', Susanna: 'Sus',
  'Bel and the Dragon': 'Bel', '1 Maccabees': '1Macc', '2 Maccabees': '2Macc', '1 Esdras': '1Esd',
  'Prayer of Manasseh': 'PrMan', '2 Esdras': '2Esd',
  Matthew: 'Matt', Mark: 'Mark', Luke: 'Luke', John: 'John', Acts: 'Acts', Romans: 'Rom',
  '1 Corinthians': '1Cor', '2 Corinthians': '2Cor', Galatians: 'Gal', Ephesians: 'Eph', Philippians: 'Phil',
  Colossians: 'Col', '1 Thessalonians': '1Thess', '2 Thessalonians': '2Thess', '1 Timothy': '1Tim',
  '2 Timothy': '2Tim', Titus: 'Titus', Philemon: 'Phlm', Hebrews: 'Heb', James: 'Jas', '1 Peter': '1Pet',
  '2 Peter': '2Pet', '1 John': '1John', '2 John': '2John', '3 John': '3John', Jude: 'Jude', Revelation: 'Rev',
};

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const ALIASES = {
  psalm: 'Psalms', ps: 'Psalms', psa: 'Psalms',
  song: 'Song of Solomon', songofsongs: 'Song of Solomon', canticles: 'Song of Solomon',
  rev: 'Revelation', revelations: 'Revelation',
  ecclesiasticus: 'Sirach', sir: 'Sirach',
  prayerofazariah: 'Song of the Three Children', prazar: 'Song of the Three Children',
  songofthree: 'Song of the Three Children', songofthethree: 'Song of the Three Children',
  additionstoesther: 'Rest of Esther', restofesther: 'Rest of Esther',
  epjer: 'Epistle of Jeremiah', epistleofjeremiah: 'Epistle of Jeremiah',
  '1macc': '1 Maccabees', '2macc': '2 Maccabees', '1esd': '1 Esdras', '2esd': '2 Esdras',
  '1mac': '1 Maccabees', '2mac': '2 Maccabees', prayerofmanasseh: 'Prayer of Manasseh',
};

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
  if (chapter < 1 || chapter > Number(book.chapters)) return null;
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

// Biblical Context: passage-level context records (D-036). Each record carries
// a parsed range from passage_ref; a selected verse matches when it falls in range.
export const contextFor = (records, r) => (r ? records.filter((m) => m.range && refCovers(m.range, r.book, r.chapter, r.verse)) : []);