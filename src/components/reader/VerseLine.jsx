import React, { useEffect, useRef, useState } from 'react';
import {
  Bookmark, Link2, NotebookPen, Underline as UnderlineIcon, X,
  KeyRound, Grape, Sword, Star, GlassWater, CircleHelp, Plus, Volume2,
} from 'lucide-react';

// Highlight colors are semantic topic marks, not brand tokens.
// Literal class maps so Tailwind JIT generates each variant.
const HIGHLIGHT_LABEL = {
  green: 'Keys',
  blue: 'Law',
  yellow: 'Elect / Chosen',
  pink: 'New Covenant',
  purple: 'Prophecy',
  orange: 'Promise',
  red: 'Judgment',
};
const BAR_SHADOW = {
  green: 'shadow-[inset_3px_0_0_#10B981]',
  blue: 'shadow-[inset_3px_0_0_#0EA5E9]',
  yellow: 'shadow-[inset_3px_0_0_#EAB308]',
  pink: 'shadow-[inset_3px_0_0_#EC4899]',
  purple: 'shadow-[inset_3px_0_0_#C084FC]',
  orange: 'shadow-[inset_3px_0_0_#FB923C]',
  red: 'shadow-[inset_3px_0_0_#F87171]',
};
const TINT_BG = {
  green: 'bg-emerald-400/10',
  blue: 'bg-sky-400/10',
  yellow: 'bg-yellow-400/10',
  pink: 'bg-pink-400/10',
  purple: 'bg-purple-400/10',
  orange: 'bg-orange-400/10',
  red: 'bg-red-400/10',
};
const PHRASE_BG = {
  green: 'bg-emerald-300/35',
  blue: 'bg-sky-300/35',
  yellow: 'bg-yellow-300/35',
  pink: 'bg-pink-300/35',
  purple: 'bg-purple-300/35',
  orange: 'bg-orange-300/35',
  red: 'bg-red-300/35',
};
const DOT_BG = {
  green: 'bg-emerald-400',
  blue: 'bg-sky-400',
  yellow: 'bg-yellow-400',
  pink: 'bg-pink-400',
  purple: 'bg-purple-400',
  orange: 'bg-orange-400',
  red: 'bg-red-400',
};
const PICKER = [
  { key: 'green', cls: 'bg-emerald-400', label: 'Keys' },
  { key: 'blue', cls: 'bg-sky-400', label: 'Law' },
  { key: 'yellow', cls: 'bg-yellow-400', label: 'Elect / Chosen' },
  { key: 'pink', cls: 'bg-pink-400', label: 'New Covenant' },
  { key: 'purple', cls: 'bg-purple-400', label: 'Prophecy' },
  { key: 'orange', cls: 'bg-orange-400', label: 'Promise' },
  { key: 'red', cls: 'bg-red-400', label: 'Judgment' },
];

const ICONS = [
  { key: 'KEY_ANCHOR', label: 'Key / Anchor', Icon: KeyRound },
  { key: 'FINE_WINE', label: 'Fine Wine', Icon: Grape },
  { key: 'REBUTTAL_CUT', label: 'Rebuttal / Cut', Icon: Sword },
  { key: 'PRIORITY_VERSE', label: 'Priority Verse', Icon: Star },
  { key: 'SOMBER_WARNING', label: 'Somber / Warning', Icon: GlassWater },
  { key: 'OPEN_QUESTION', label: 'Open Question', Icon: CircleHelp },
];
const ICON_BY_TYPE = Object.fromEntries(ICONS.map((x) => [x.key, x]));

const validSpan = (mark, length) =>
  !!mark &&
  Number.isFinite(mark.start_offset) &&
  Number.isFinite(mark.end_offset) &&
  mark.start_offset >= 0 &&
  mark.end_offset > mark.start_offset &&
  mark.end_offset <= length;

function MarkedText({ text, highlight, underline }) {
  const hasHighlightSpan = validSpan(highlight, text.length);
  const hasUnderlineSpan = validSpan(underline, text.length);
  if (!hasHighlightSpan && !hasUnderlineSpan) return text;

  const points = new Set([0, text.length]);
  if (hasHighlightSpan) {
    points.add(highlight.start_offset);
    points.add(highlight.end_offset);
  }
  if (hasUnderlineSpan) {
    points.add(underline.start_offset);
    points.add(underline.end_offset);
  }
  const boundaries = [...points].sort((a, b) => a - b);

  return boundaries.slice(0, -1).map((start, i) => {
    const end = boundaries[i + 1];
    const inHighlight = hasHighlightSpan && start >= highlight.start_offset && end <= highlight.end_offset;
    const inUnderline = hasUnderlineSpan && start >= underline.start_offset && end <= underline.end_offset;
    const classes = [
      inHighlight ? `${PHRASE_BG[highlight.color] || ''} rounded-[2px]` : '',
      inUnderline ? 'underline decoration-gold decoration-2 underline-offset-4' : '',
    ].filter(Boolean).join(' ');
    return <span key={`${start}-${end}`} className={classes}>{text.slice(start, end)}</span>;
  });
}

export default function VerseLine({
  n,
  text,
  selected,
  hasPrecepts,
  markupVisible = true,
  preceptRefs = [],
  onFollowPreceptRef,
  hasNote,
  bookmarked,
  highlight,
  underline,
  functionalIcon,
  fontSize,
  onClick,
  onPhraseHighlight,
  onRemoveHighlight,
  onUnderline,
  onRemoveUnderline,
  onSetFunctionalIcon,
  onMoveFunctionalIcon,
  onRemoveFunctionalIcon,
  onListenFromHere,
}) {
  const textRef = useRef(null);
  const rowRef = useRef(null);
  const [selection, setSelection] = useState(null);
  const [iconPickerOpen, setIconPickerOpen] = useState(false);
  const [dragPos, setDragPos] = useState(null);
  const dragRef = useRef(null);

  useEffect(() => {
    if (!functionalIcon) setDragPos(null);
  }, [functionalIcon]);

  useEffect(() => {
    if (!markupVisible) {
      window.getSelection?.()?.removeAllRanges();
      setSelection(null);
      setIconPickerOpen(false);
    }
  }, [markupVisible]);
  const wholeVerseHighlight = highlight && !validSpan(highlight, text.length) ? highlight.color : null;
  const highlightColor = highlight?.color || null;
  const base = 'w-full text-left flex gap-3 rounded-lg px-3 py-2 transition-colors scroll-mt-40 ring-inset';
  const stateCls = wholeVerseHighlight
    ? `${TINT_BG[wholeVerseHighlight]} ${BAR_SHADOW[wholeVerseHighlight]} ${selected ? 'ring-1 ring-gold/35' : 'hover:ring-1 hover:ring-hairline/60'}`
    : selected
      ? 'bg-gold-muted shadow-[inset_3px_0_0_#D4A359] ring-1 ring-gold/25'
      : 'hover:bg-surface hover:ring-1 hover:ring-hairline/60';

  const captureSelection = () => {
    if (!markupVisible) return;
    const root = textRef.current;
    const sel = window.getSelection?.();
    if (!root || !sel || sel.rangeCount === 0 || sel.isCollapsed) return;
    const range = sel.getRangeAt(0);
    if (!root.contains(range.startContainer) || !root.contains(range.endContainer)) return;

    const before = range.cloneRange();
    before.selectNodeContents(root);
    before.setEnd(range.startContainer, range.startOffset);
    const raw = range.toString();
    const leading = raw.match(/^\s*/)?.[0]?.length || 0;
    const selectedText = raw.trim();
    if (!selectedText) return;
    const start = before.toString().length + leading;
    const end = start + selectedText.length;
    setSelection({ start, end, text: selectedText });
  };

  const clearBrowserSelection = () => {
    window.getSelection?.()?.removeAllRanges();
    setSelection(null);
  };

  const sameSpan = (mark) =>
    selection &&
    validSpan(mark, text.length) &&
    mark.start_offset === selection.start &&
    mark.end_offset === selection.end;

  const activateRow = () => {
    const browserSelection = window.getSelection?.();
    if (selection || (browserSelection && !browserSelection.isCollapsed && browserSelection.toString().trim())) return;
    onClick?.();
  };

  const iconPosition = dragPos || (functionalIcon ? {
    x: Number.isFinite(functionalIcon.x_norm) ? functionalIcon.x_norm : 0.9,
    y: Number.isFinite(functionalIcon.y_norm) ? functionalIcon.y_norm : 0.2,
  } : null);

  const pointerToNorm = (clientX, clientY) => {
    const rect = rowRef.current?.getBoundingClientRect();
    if (!rect || !rect.width || !rect.height) return null;
    const padX = Math.min(18, rect.width / 4);
    const padY = Math.min(18, rect.height / 4);
    const x = Math.max(padX, Math.min(rect.width - padX, clientX - rect.left)) / rect.width;
    const y = Math.max(padY, Math.min(rect.height - padY, clientY - rect.top)) / rect.height;
    return { x, y };
  };

  const beginIconDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    dragRef.current = { pointerId: e.pointerId };
    const p = pointerToNorm(e.clientX, e.clientY);
    if (p) setDragPos(p);
  };

  const moveIconDrag = (e) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    const p = pointerToNorm(e.clientX, e.clientY);
    if (p) setDragPos(p);
  };

  const endIconDrag = (e) => {
    if (!dragRef.current || dragRef.current.pointerId !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    const p = pointerToNorm(e.clientX, e.clientY) || dragPos;
    dragRef.current = null;
    if (p) {
      setDragPos(p);
      onMoveFunctionalIcon?.(p.x, p.y);
    }
  };

  const iconMeta = functionalIcon ? ICON_BY_TYPE[functionalIcon.icon_type] : null;
  const FunctionalIcon = iconMeta?.Icon || null;

  return (
    <div id={`v-${n}`} className="relative">
      <div
        ref={rowRef}
        role="button"
        tabIndex={0}
        onClick={activateRow}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activateRow();
          }
        }}
        aria-pressed={selected}
        aria-label={highlightColor ? `Highlighted ${highlightColor}: ${HIGHLIGHT_LABEL[highlightColor] || highlightColor}` : undefined}
        className={`${base} ${stateCls}`}
      >
        <span className="font-display text-gold text-sm pt-1.5 w-7 shrink-0 text-right tabular-nums">{n}</span>
        <span
          ref={textRef}
          className={`font-body text-ink flex-1 ${markupVisible ? 'select-text cursor-text' : 'select-text'}`}
          style={{ fontSize, lineHeight: 1.75 }}
          onMouseUp={(e) => { e.stopPropagation(); captureSelection(); }}
          onClick={(e) => {
            const browserSelection = window.getSelection?.();
            if (browserSelection && !browserSelection.isCollapsed && browserSelection.toString().trim()) e.stopPropagation();
          }}
          onTouchEnd={() => setTimeout(captureSelection, 0)}
        >
          <MarkedText text={text} highlight={highlight} underline={underline} />
        </span>
        <span className="flex flex-col gap-1.5 pt-2 shrink-0 w-5">
          {markupVisible && <button
            type="button"
            title={functionalIcon ? "Change functional icon" : "Add functional icon"}
            aria-label={functionalIcon ? "Change functional icon" : "Add functional icon"}
            onClick={(e) => { e.stopPropagation(); setIconPickerOpen((v) => !v); }}
            className={`w-5 h-5 rounded flex items-center justify-center ${functionalIcon ? 'text-gold' : 'text-ink-muted hover:text-gold'}`}
          >
            {functionalIcon && FunctionalIcon
              ? <FunctionalIcon className="w-4 h-4" aria-hidden />
              : <Plus className="w-3.5 h-3.5" aria-hidden />}
          </button>}
          {markupVisible && highlightColor && <span aria-hidden className={`w-2 h-2 rounded-full ${DOT_BG[highlightColor]} mt-0.5 ml-1.5`} />}
          {markupVisible && underline && <><UnderlineIcon className="w-4 h-4 text-gold ml-0.5" aria-hidden /><span className="sr-only">Has trigger underline</span></>}
          {markupVisible && hasPrecepts && <><Link2 className="w-4 h-4 text-gold ml-0.5" aria-hidden /><span className="sr-only">Has precepts</span></>}
          {hasNote && <><NotebookPen className="w-4 h-4 text-ink-muted ml-0.5" aria-hidden /><span className="sr-only">Has note</span></>}
          {bookmarked && <><Bookmark className="w-4 h-4 text-ember fill-ember ml-0.5" aria-hidden /><span className="sr-only">Bookmarked</span></>}
        </span>

        {functionalIcon && FunctionalIcon && iconPosition && (
          <button
            type="button"
            aria-label={`${iconMeta.label}. Drag to reposition.`}
            title={`${iconMeta.label} — drag to reposition`}
            onPointerDown={beginIconDrag}
            onPointerMove={moveIconDrag}
            onPointerUp={endIconDrag}
            onPointerCancel={endIconDrag}
            onClick={(e) => e.stopPropagation()}
            className="absolute z-10 w-9 h-9 rounded-full border border-gold/50 bg-canvas/95 text-gold shadow-lg flex items-center justify-center touch-none cursor-grab active:cursor-grabbing"
            style={{
              left: `${iconPosition.x * 100}%`,
              top: `${iconPosition.y * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            <FunctionalIcon className={`w-5 h-5 ${functionalIcon.icon_type === 'SOMBER_WARNING' ? 'rotate-[28deg]' : ''}`} aria-hidden />
          </button>
        )}
      </div>

      {selected && (
        <div className="ml-10 mr-3 mt-1">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onListenFromHere?.(); }}
            className="h-8 px-2.5 rounded-md border border-gold/40 text-gold text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-gold-muted"
          >
            <Volume2 className="w-3.5 h-3.5" /> Listen from here
          </button>
        </div>
      )}

      {markupVisible && preceptRefs.length > 0 && (
        <div className="ml-10 mr-3 mt-1 flex items-center gap-1.5 flex-wrap" aria-label="Scripture connections">
          {preceptRefs.slice(0, 3).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={(e) => { e.stopPropagation(); onFollowPreceptRef?.(item); }}
              className={`h-7 px-2 rounded border text-[11px] font-medium tracking-wide ${item.direction === 'out' ? 'border-gold/40 text-gold hover:bg-gold-muted' : 'border-hairline text-ink-muted hover:text-gold hover:border-gold/40'}`}
              title={item.direction === 'out' ? 'Follow Precept connection' : 'Follow backlink to source'}
            >
              {item.label}
            </button>
          ))}
          {preceptRefs.length > 3 && (
            <span className="text-[11px] text-ink-muted">+{preceptRefs.length - 3} more</span>
          )}
        </div>
      )}

      {markupVisible && iconPickerOpen && (
        <div
          className="ml-10 mr-3 mt-1 rounded-lg border border-hairline bg-surface p-2 shadow-lg"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="text-[11px] uppercase tracking-[0.14em] text-ink-muted mb-2">Functional icon</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {ICONS.map(({ key, label, Icon }) => (
              <button
                key={key}
                type="button"
                onClick={() => { onSetFunctionalIcon?.(key); setIconPickerOpen(false); }}
                className={`h-9 px-2 rounded-md border text-xs flex items-center gap-2 text-left ${functionalIcon?.icon_type === key ? 'border-gold text-gold bg-gold-muted' : 'border-hairline text-ink hover:text-gold'}`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${key === 'SOMBER_WARNING' ? 'rotate-[28deg]' : ''}`} />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="flex gap-2 mt-2">
            {functionalIcon && (
              <button
                type="button"
                onClick={() => { onRemoveFunctionalIcon?.(); setIconPickerOpen(false); }}
                className="h-8 px-2.5 rounded-md border border-hairline text-xs text-ink-muted hover:text-ember"
              >
                Remove icon
              </button>
            )}
            <button
              type="button"
              onClick={() => setIconPickerOpen(false)}
              className="ml-auto h-8 px-2.5 rounded-md border border-hairline text-xs text-ink-muted hover:text-ink"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {markupVisible && selection && (
        <div
          className="ml-10 mr-3 mt-1 rounded-lg border border-hairline bg-surface p-2 shadow-lg"
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div className="text-[11px] uppercase tracking-[0.14em] text-ink-muted mb-2 truncate">
            Mark selected phrase
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {PICKER.map((c) => (
              <button
                key={c.key}
                type="button"
                title={`Highlight: ${c.label}`}
                aria-label={`Highlight selected phrase: ${c.label}`}
                onClick={() => {
                  onPhraseHighlight?.(selection, c.key);
                  clearBrowserSelection();
                }}
                className={`w-8 h-8 rounded-md ${c.cls} hover:ring-2 hover:ring-gold/60`}
              />
            ))}
            <button
              type="button"
              onClick={() => {
                onUnderline?.(selection);
                clearBrowserSelection();
              }}
              className="h-8 px-2.5 rounded-md border border-gold/50 text-gold text-xs font-semibold flex items-center gap-1 hover:bg-gold-muted"
            >
              <UnderlineIcon className="w-3.5 h-3.5" /> Underline
            </button>
            {sameSpan(highlight) && (
              <button type="button" onClick={() => { onRemoveHighlight?.(); clearBrowserSelection(); }}
                className="h-8 px-2 rounded-md border border-hairline text-xs text-ink-muted hover:text-ember">
                Clear highlight
              </button>
            )}
            {sameSpan(underline) && (
              <button type="button" onClick={() => { onRemoveUnderline?.(); clearBrowserSelection(); }}
                className="h-8 px-2 rounded-md border border-hairline text-xs text-ink-muted hover:text-ember">
                Clear underline
              </button>
            )}
            <button type="button" onClick={clearBrowserSelection} aria-label="Close phrase markup controls"
              className="ml-auto w-8 h-8 rounded-md border border-hairline text-ink-muted hover:text-ink flex items-center justify-center">
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
