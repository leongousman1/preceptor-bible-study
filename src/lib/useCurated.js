import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { parseReference } from '@/lib/bible';
import { useStudy } from '@/lib/StudyContext';

const EMPTY = { subjects: [], chains: [], precepts: [], stages: [], mappings: [] };

export function useCurated() {
  const q = useQuery({
    queryKey: ['curated'],
    queryFn: async () => {
      const E = base44.entities;
      const [subjects, chains, precepts, stages, mappings] = await Promise.all([
        E.Subject.list(), E.PreceptChain.list(), E.Precept.list(), E.S12Stage.list('order'), E.S12Mapping.list(),
      ]);
      return {
        subjects: subjects.filter((s) => s.status !== 'archived'),
        chains,
        precepts: precepts
          .filter((p) => p.status !== 'retired')
          .map((p) => ({ ...p, provenance: 'curated', source: parseReference(p.source_ref), target: parseReference(p.target_ref) })),
        stages,
        // Only approved Context appears as ordinary curated truth.
        // Existing records without review_state are treated as approved (migration-safe).
        mappings: mappings
          .filter((m) => (m.review_state || 'approved') === 'approved')
          .map((m) => ({ ...m, range: { book: m.book, chapter: m.chapter, verse: m.verse_start, verseEnd: m.verse_end || m.verse_start } })),
      };
    },
    staleTime: Infinity,
  });
  return { ...(q.data || EMPTY), isLoading: q.isLoading };
}

export function useAllPrecepts() {
  const { precepts } = useCurated();
  const { state } = useStudy();
  return useMemo(
    () => [...precepts, ...state.personal.map((p) => ({ ...p, source: parseReference(p.source_ref), target: parseReference(p.target_ref) }))],
    [precepts, state.personal]
  );
}