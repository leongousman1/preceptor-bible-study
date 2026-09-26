import { useQuery } from '@tanstack/react-query';

export function useChapter(book, chapter) {
  return useQuery({
    queryKey: ['chapter', book, chapter],
    queryFn: async () => {
      const res = await fetch(`https://bible-api.com/${encodeURIComponent(`${book} ${chapter}`)}?translation=kjv`);
      if (!res.ok) throw new Error('Scripture could not be loaded');
      const json = await res.json();
      return { verses: json.verses.map((v) => ({ verse: v.verse, text: v.text.replace(/\s+/g, ' ').trim() })) };
    },
    staleTime: Infinity,
    retry: 1,
  });
}