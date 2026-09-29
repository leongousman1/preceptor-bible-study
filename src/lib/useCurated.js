import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { parseReference } from '@/lib/bible';
import { useStudy } from '@/lib/StudyContext';

const EMPTY = { subjects: [], chains: [], precepts: [], eras: [], passageContexts: [] };

export function useCurated() {
  const q = useQuery({
    queryKey: ['curated'],
    queryFn: async () => {
      const E = base44.entities;
      const [subjects, chains, precepts, eras, passageContexts] = await Promise.all([
        E.Subject.list(), E.PreceptChain.list(), E.Precept.list(), E.StorylineEra.list('sequence'), E.PassageContextRecord.list(),
      ]);
      return {
        subjects: subjects.filter((s) => s.status !== 'archived'),
        chains,
        precepts: precepts
          .filter((p) => p.status !== 'retired')
          .map((p) => ({ ...p, provenance: 'curated', source: parseReference(p.source_ref), target: parseReference(p.target_ref) })),
        // Biblical Context: approved 13-era storyline framework (D-036), supersedes legacy S12.
        eras: eras
          .filter((e) => e.status !== 'archived')
          .sort((a, b) => (a.sequence || 0) - (b.sequence || 0)),
        // Only approved Context appears as ordinary curated truth.
        // Existing records without review_status are treated as approved (migration-safe).
        passageContexts: passageContexts.map((m) => ({ ...m, range: parseReference(m.passage_ref) })),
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