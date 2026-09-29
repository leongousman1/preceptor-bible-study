import React, { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import PageShell from '@/components/PageShell';
import { Card, SectionLabel, OutlineButton, Chip } from '@/components/ui/study';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Trash2, Plus, Pencil, X } from 'lucide-react';

// Field config per curated entity. type: text | number | textarea | select | csv | json | boolean.
const FIELDS = {
  Subject: [
    { name: 'slug', label: 'Slug', type: 'text' },
    { name: 'title', label: 'Title', type: 'text' },
    { name: 'overview', label: 'Overview', type: 'textarea' },
    { name: 'anchor_ref', label: 'Anchor ref', type: 'text' },
    { name: 'aliases', label: 'Aliases (comma-separated)', type: 'csv' },
    { name: 'related_subject_ids', label: 'Related subject IDs (comma-separated)', type: 'csv' },
    { name: 'status', label: 'Status', type: 'select', options: ['active', 'archived'] },
  ],
  Precept: [
    { name: 'source_ref', label: 'Source ref', type: 'text' },
    { name: 'target_ref', label: 'Target ref', type: 'text' },
    { name: 'title', label: 'Title', type: 'text' },
    { name: 'relationship_type', label: 'Relationship type', type: 'text' },
    { name: 'claim', label: 'Claim', type: 'textarea' },
    { name: 'justification', label: 'Justification', type: 'textarea' },
    { name: 'explanation', label: 'Explanation (legacy fallback)', type: 'textarea' },
    { name: 'confidence', label: 'Confidence (0–1)', type: 'number' },
    { name: 'review_state', label: 'Review state', type: 'select', options: ['draft', 'reviewed', 'approved', 'disputed'] },
    { name: 'provenance', label: 'Provenance', type: 'select', options: ['curated', 'personal'] },
    { name: 'subject_id', label: 'Subject ID', type: 'text' },
    { name: 'chain_id', label: 'Chain ID', type: 'text' },
    { name: 'status', label: 'Status', type: 'select', options: ['active', 'retired'] },
  ],
  PreceptChain: [
    { name: 'title', label: 'Title', type: 'text' },
    { name: 'subject_id', label: 'Subject ID', type: 'text' },
    { name: 'anchor_ref', label: 'Anchor ref', type: 'text' },
    { name: 'provenance', label: 'Provenance', type: 'select', options: ['curated', 'curated_fixture', 'personal'] },
    { name: 'summary', label: 'Summary', type: 'textarea' },
    { name: 'steps', label: 'Steps (JSON array)', type: 'json' },
  ],
  StorylineEra: [
    { name: 'code', label: 'Code (e.g. E01)', type: 'text' },
    { name: 'name', label: 'Name', type: 'text' },
    { name: 'short_name', label: 'Short name', type: 'text' },
    { name: 'sequence', label: 'Sequence', type: 'number' },
    { name: 'summary', label: 'Summary', type: 'textarea' },
    { name: 'framework_version', label: 'Framework version', type: 'text' },
    { name: 'status', label: 'Status', type: 'select', options: ['active', 'archived'] },
  ],
  PassageContextRecord: [
    { name: 'passage_ref', label: 'Passage ref', type: 'text' },
    { name: 'corpus', label: 'Corpus', type: 'select', options: ['OT', 'AP', 'NT'] },
    { name: 'authority_scope', label: 'Authority scope', type: 'text' },
    { name: 'canonical_location', label: 'Canonical location', type: 'text' },
    { name: 'literary_context', label: 'Literary context', type: 'textarea' },
    { name: 'historical_context', label: 'Historical context', type: 'textarea' },
    { name: 'composition_context', label: 'Composition context', type: 'textarea' },
    { name: 'covenant_context', label: 'Covenant context', type: 'textarea' },
    { name: 'storyline_era_id', label: 'Storyline era ID', type: 'text' },
    { name: 'storyline_significance', label: 'Storyline significance', type: 'textarea' },
    { name: 'people', label: 'People', type: 'text' },
    { name: 'location', label: 'Location', type: 'text' },
    { name: 'confidence', label: 'Confidence', type: 'select', options: ['HIGH', 'MEDIUM', 'LOW', 'NOT_APPLICABLE'] },
    { name: 'review_status', label: 'Review status', type: 'select', options: ['draft', 'reviewed', 'approved', 'disputed'] },
    { name: 'source_notes', label: 'Source notes / basis', type: 'textarea' },
    { name: 'framework_version', label: 'Framework version', type: 'text' },
    { name: 'record_revision', label: 'Record revision', type: 'number' },
    { name: 'secondary_relations', label: 'Secondary relations (JSON array)', type: 'json' },
  ],
};

const ENTITIES = Object.keys(FIELDS);

function toFormValue(field, v) {
  if (v === undefined || v === null) return field.type === 'csv' ? '' : v;
  if (field.type === 'csv') return Array.isArray(v) ? v.join(', ') : String(v);
  if (field.type === 'json') return JSON.stringify(v, null, 2);
  if (field.type === 'boolean') return v ? 'true' : 'false';
  return v;
}

function fromFormValue(field, raw) {
  if (field.type === 'number') return raw === '' ? undefined : Number(raw);
  if (field.type === 'csv') return raw.split(',').map((s) => s.trim()).filter(Boolean);
  if (field.type === 'json') { try { return JSON.parse(raw); } catch { return undefined; } }
  if (field.type === 'boolean') return raw === 'true';
  return raw;
}

function FieldInput({ field, value, onChange }) {
  const v = toFormValue(field, value);
  const base = 'w-full h-10 px-3 rounded-lg bg-canvas border border-hairline text-base text-ink placeholder:text-ink-muted focus:outline-none focus:border-gold';
  if (field.type === 'textarea') return <textarea value={v ?? ''} onChange={(e) => onChange(fromFormValue(field, e.target.value))} rows={3} className={base + ' h-auto py-2 font-body text-sm leading-relaxed'} />;
  if (field.type === 'select') return (
    <select value={v ?? ''} onChange={(e) => onChange(fromFormValue(field, e.target.value))} className={base}>
      {field.options.map((o) => <option key={o} value={o}>{o}</option>)}
    </select>
  );
  return <Input value={v ?? ''} onChange={(e) => onChange(fromFormValue(field, e.target.value))} className={base} />;
}

export default function AdminContent() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [entity, setEntity] = useState('Subject');
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | record
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(false);

  const isAdmin = user?.role === 'admin';

  const load = async () => {
    setItems(null);
    setItems(await base44.entities[entity].list('-updated_date', 100));
  };
  useEffect(() => { if (isAdmin) { setEditing(null); load(); } }, [entity, isAdmin]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!isAdmin) {
    return (
      <PageShell eyebrow="Admin" title="Curated content">
        <Card className="p-6 text-sm text-ink-muted">You do not have access to this page.</Card>
      </PageShell>
    );
  }

  const startNew = () => { const d = {}; FIELDS[entity].forEach((f) => { d[f.name] = undefined; }); setDraft(d); setEditing('new'); };
  const startEdit = (rec) => { const d = {}; FIELDS[entity].forEach((f) => { d[f.name] = rec[f.name]; }); setDraft(d); setEditing(rec); };

  const mutate = async (action, payload) => {
    setBusy(true);
    try {
      const res = await base44.functions.invoke('curatedMutation', { entity, action, ...payload });
      toast({ title: `${action} ${entity}: ${res.data?.status || 'done'}` });
      await load();
      setEditing(null);
    } catch (e) {
      toast({ title: 'Mutation failed', description: String(e?.message || e) });
    } finally {
      setBusy(false);
    }
  };

  const save = () => {
    const data = {};
    FIELDS[entity].forEach((f) => { if (draft[f.name] !== undefined) data[f.name] = draft[f.name]; });
    if (editing === 'new') mutate('create', { data });
    else mutate('update', { recordId: editing.id, data });
  };
  const remove = (rec) => mutate('delete', { recordId: rec.id });

  const label = (rec) => {
    if (entity === 'Subject') return rec.title || rec.slug;
    if (entity === 'Precept') return `${rec.source_ref} → ${rec.target_ref}`;
    if (entity === 'PreceptChain') return rec.title;
    if (entity === 'StorylineEra') return `${rec.code} — ${rec.name}`;
    if (entity === 'PassageContextRecord') return rec.passage_ref;
    return rec.id;
  };

  return (
    <PageShell eyebrow="Admin" title="Curated content" intro="Edit Topics, Precepts, Chains, and Biblical Context mappings. Every change is audited through the central mutation gateway.">
      <div className="flex flex-wrap gap-2 mb-5">
        {ENTITIES.map((e) => (
          <button key={e} onClick={() => setEntity(e)}
            className={`h-9 px-3 rounded-lg text-sm border ${e === entity ? 'bg-gold-muted border-gold/50 text-gold' : 'border-hairline text-ink-muted hover:text-ink'}`}>
            {e === 'PassageContextRecord' ? 'Biblical Context' : e === 'StorylineEra' ? 'Storyline Eras' : e === 'PreceptChain' ? 'Chains' : e === 'Precept' ? 'Precepts' : e === 'Subject' ? 'Subjects' : e}
          </button>
        ))}
      </div>

      {!editing && (
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-ink-muted">{items === null ? 'Loading…' : `${items.length} ${entity} record(s)`}</span>
          <Button onClick={startNew} className="bg-gold text-canvas hover:bg-gold/90 h-9"><Plus className="w-4 h-4" /> New</Button>
        </div>
      )}

      {editing ? (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between">
            <SectionLabel>{editing === 'new' ? `New ${entity}` : `Edit ${entity}`}</SectionLabel>
            <button onClick={() => setEditing(null)} className="text-ink-muted hover:text-ink"><X className="w-4 h-4" /></button>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            {FIELDS[entity].map((f) => (
              <div key={f.name} className={f.type === 'textarea' || f.type === 'json' ? 'sm:col-span-2' : ''}>
                <label className="block text-xs uppercase tracking-wider text-ink-muted mb-1.5">{f.label}</label>
                <FieldInput field={f} value={draft[f.name]} onChange={(v) => setDraft((d) => ({ ...d, [f.name]: v }))} />
              </div>
            ))}
          </div>
          <div className="flex gap-2 pt-1">
            <Button onClick={save} disabled={busy} className="bg-gold text-canvas hover:bg-gold/90 h-9">{busy ? 'Saving…' : editing === 'new' ? 'Create' : 'Update'}</Button>
            {editing !== 'new' && <OutlineButton onClick={() => remove(editing)} disabled={busy} className="h-9 gap-1"><Trash2 className="w-4 h-4" /> Delete</OutlineButton>}
          </div>
        </Card>
      ) : (
        <Card className="divide-y divide-hairline overflow-hidden">
          {items === null && <div className="h-24 bg-surface animate-pulse" />}
          {items !== null && items.length === 0 && <div className="p-4 text-sm text-ink-muted">No records.</div>}
          {items !== null && items.map((rec) => (
            <div key={rec.id} className="bg-surface p-4 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-sm text-ink truncate">{label(rec)}</div>
                <div className="text-xs text-ink-muted truncate">{rec.id}</div>
              </div>
              {rec.review_state && <Chip tone={rec.review_state === 'approved' ? 'curated' : 'muted'}>{rec.review_state}</Chip>}
              <OutlineButton onClick={() => startEdit(rec)} className="h-9 gap-1"><Pencil className="w-4 h-4" /> Edit</OutlineButton>
            </div>
          ))}
        </Card>
      )}
    </PageShell>
  );
}