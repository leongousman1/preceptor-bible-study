import { useQuery } from '@tanstack/react-query';
import { getChapter } from '@/lib/scripture';

export function useChapter(book, chapter) {
  return useQuery({
    queryKey: ['chapter', book, chapter],
    queryFn: () => getChapter(book, chapter),
    staleTime: Infinity,
    retry: 1,
  });
}