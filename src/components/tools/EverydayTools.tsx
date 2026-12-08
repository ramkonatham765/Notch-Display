import React, { useMemo, useState } from 'react';
import {
  Check,
  CloudSun,
  Copy,
  ExternalLink,
  Pin,
  Plus,
  Search,
  Trash2,
  ArrowLeftRight,
  Droplets,
  Wind,
  Sun,
} from 'lucide-react';
import {
  ClipboardItem,
  NoteEntry,
  SavedLink,
} from '../../types/vayli';
import { filterClipboardItems } from '../../utils/clipboard';
import {
  UNIT_CATEGORIES,
  UnitCategoryId,
  convertUnit,
  formatConvertedValue,
} from '../../utils/units';
import { WEATHER_CITIES } from '../../data/seedData';

/* -------------------------------------------------------------------------- */
/* 1. CLIPBOARD HISTORY                                                       */
/* -------------------------------------------------------------------------- */
export const ClipboardTool: React.FC<{
  items: ClipboardItem[];
  setItems: React.Dispatch<React.SetStateAction<ClipboardItem[]>>;
  onNotify: (title: string, body: string) => void;
}> = ({ items, setItems, onNotify }) => {
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | 'text' | 'link' | 'image'>('all');
  const [skipPasswords, setSkipPasswords] = useState(true);
  const [selectedId, setSelectedId] = useState<string>(items[0]?.id ?? '');
  const [newText, setNewText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleItems = useMemo(
    () => filterClipboardItems(items, query, kindFilter, skipPasswords),
    [items, query, kindFilter, skipPasswords]
  );

  const selected =
    visibleItems.find((i) => i.id === selectedId) ?? visibleItems[0] ?? null;

  const handleCopy = async (item: ClipboardItem) => {
    try {
      await navigator.clipboard?.writeText(item.content);
    } catch {
      // Clipboard API may be restricted in headless contexts
    }
    setCopiedId(item.id);
    window.setTimeout(() => setCopiedId(null), 1500);
    onNotify('Copied to clipboard', item.title ?? item.content.slice(0, 48));
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newText.trim();
    if (!trimmed) return;
    const isLink = /^https?:\/\//i.test(trimmed);
    const created: ClipboardItem = {
      id: `clip-${Date.now()}`,
      kind: isLink ? 'link' : 'text',
      title: isLink ? trimmed.replace(/^https?:\/\//, '').slice(0, 28) : undefined,
      content: trimmed,
      sourceApp: 'Vayli Notch',
      copiedAt: Date.now(),
      pinned: false,
    };
    setItems((prev) => [created, ...prev]);
    setSelectedId(created.id);
    setNewText('');
  };

  const togglePin = (id: string) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, pinned: !item.pinned } : item))
    );
  };

  const removeItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
      <div className="md:col-span-7 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search copied text, links, screenshots..."
              aria-label="Search clipboard history"
              className="w-full rounded-lg border border-white/10 bg-[#151A24] py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
            />
          </div>
          <div className="flex items-center rounded-lg border border-white/10 bg-[#151A24] p-0.5">
            {(['all', 'text', 'link', 'image'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKindFilter(k)}
                className={`rounded-md px-2.5 py-1 text-xs capitalize transition-colors whitespace-nowrap shrink-0 ${
                  kindFilter === k
                    ? 'bg-sky-500/20 text-sky-300 font-medium'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleAdd} className="flex items-center gap-2">
          <input
            type="text"
            value={newText}
            onChange={(e) => setNewText(e.target.value)}
            placeholder="Add snippet or URL to clipboard history..."
            aria-label="Add clipboard snippet"
            className="flex-1 rounded-lg border border-white/10 bg-[#151A24] px-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-medium text-slate-950 hover:bg-sky-400 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Save
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>{visibleItems.length} items</span>
          <label className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={skipPasswords}
              onChange={(e) => setSkipPasswords(e.target.checked)}
              className="rounded border-white/20 bg-slate-900 accent-sky-400"
            />
            <span>Skip password managers</span>
          </label>
        </div>

        <div className="max-h-60 space-y-1 overflow-y-auto pr-1 notch-scroll">
          {visibleItems.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-[#141821] p-6 text-center text-xs text-slate-400">
              No matching clipboard entries. Paste or save a snippet above.
            </div>
          ) : (
            visibleItems.map((item) => (
              <div
                key={item.id}
                className={`group flex items-center justify-between gap-3 rounded-xl border px-3 py-2 transition-colors ${
                  selected?.id === item.id
                    ? 'border-sky-400/40 bg-[#17202E]'
                    : 'border-white/5 bg-[#141821] hover:border-white/15'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-medium text-slate-200 truncate">
                      {item.title ?? item.content}
                    </span>
                    {item.pinned && (
                      <span className="text-[11px] text-amber-400 shrink-0">Pinned</span>
                    )}
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {item.sourceApp} · {item.kind}
                  </p>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => togglePin(item.id)}
                    aria-label={`${item.pinned ? 'Unpin' : 'Pin'} ${item.title ?? 'item'}`}
                    className={`rounded-md p-1.5 transition-colors ${
                      item.pinned
                        ? 'text-amber-400 bg-amber-400/10'
                        : 'text-slate-400 hover:bg-white/10 hover:text-slate-200'
                    }`}
                  >
                    <Pin className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    aria-label={`Copy ${item.title ?? 'item'}`}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-200"
                  >
                    {copiedId === item.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Delete ${item.title ?? 'item'}`}
                    className="rounded-md p-1.5 text-slate-500 hover:bg-rose-500/15 hover:text-rose-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Preview Pane */}
      <div className="md:col-span-5 flex flex-col justify-between rounded-xl border border-white/10 bg-[#12161F] p-4">
        {selected ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>{selected.sourceApp}</span>
              <span className="font-mono tabular-nums">
                {new Date(selected.copiedAt).toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
            {selected.imageUrl ? (
              <div className="overflow-hidden rounded-lg border border-white/10 bg-slate-900">
                <img
                  src={selected.imageUrl}
                  alt={selected.title ?? 'Clipboard screenshot'}
                  referrerPolicy="no-referrer"
                  className="h-36 w-full object-cover"
                />
              </div>
            ) : null}
            <p className="break-words text-xs leading-relaxed text-slate-200">
              {selected.content}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => handleCopy(selected)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-100 hover:bg-white/10 transition-colors"
              >
                {copiedId === selected.id ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Copied to Clipboard
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy Selection
                  </>
                )}
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">Select an item to preview.</p>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. NOTES                                                                   */
/* -------------------------------------------------------------------------- */
export const NotesTool: React.FC<{
  notes: NoteEntry[];
  setNotes: React.Dispatch<React.SetStateAction<NoteEntry[]>>;
}> = ({ notes, setNotes }) => {
  const [selectedId, setSelectedId] = useState<string>(notes[0]?.id ?? '');
  const [newCheckItem, setNewCheckItem] = useState('');

  const activeNote = notes.find((n) => n.id === selectedId) ?? notes[0];
  const pinnedChecklistNote = notes.find((n) => n.pinned && n.checklist.length > 0);

  const updateNote = (id: string, patch: Partial<NoteEntry>) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: Date.now() } : n))
    );
  };

  const toggleChecklist = (noteId: string, itemId: string) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId
          ? {
              ...n,
              updatedAt: Date.now(),
              checklist: n.checklist.map((c) =>
                c.id === itemId ? { ...c, done: !c.done } : c
              ),
            }
          : n
      )
    );
  };

  const addChecklistItem = (e: React.FormEvent, noteId: string) => {
    e.preventDefault();
    const text = newCheckItem.trim();
    if (!text) return;
    setNotes((prev) =>
      prev.map((n) =>
        n.id === noteId
          ? {
              ...n,
              updatedAt: Date.now(),
              checklist: [
                ...n.checklist,
                { id: `chk-${Date.now()}`, text, done: false },
              ],
            }
          : n
      )
    );
    setNewCheckItem('');
  };

  const createNote = () => {
    const id = `note-${Date.now()}`;
    const created: NoteEntry = {
      id,
      title: 'Untitled Note',
      body: '',
      pinned: false,
      updatedAt: Date.now(),
      checklist: [],
    };
    setNotes((prev) => [created, ...prev]);
    setSelectedId(id);
  };

  const deleteNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
      {/* Left: Notes List */}
      <div className="md:col-span-4 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-300">All Notes</span>
          <button
            type="button"
            onClick={createNote}
            className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2.5 py-1 text-xs text-slate-200 hover:bg-white/15"
          >
            <Plus className="h-3 w-3" />
            New Note
          </button>
        </div>
        <div className="max-h-64 space-y-1 overflow-y-auto notch-scroll">
          {notes.map((n) => (
            <div
              key={n.id}
              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 ${
                activeNote?.id === n.id
                  ? 'border-sky-400/40 bg-[#17202E]'
                  : 'border-white/5 bg-[#141821] hover:border-white/15'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedId(n.id)}
                className="min-w-0 flex-1 text-left"
              >
                <p className="truncate text-xs font-medium text-slate-200">
                  {n.title || 'Untitled Note'}
                </p>
                <p className="truncate text-[11px] text-slate-500">
                  {n.checklist.length > 0
                    ? `${n.checklist.filter((c) => c.done).length}/${n.checklist.length} done`
                    : n.body || 'Empty note'}
                </p>
              </button>
              {notes.length > 1 && (
                <button
                  type="button"
                  onClick={() => deleteNote(n.id)}
                  aria-label={`Delete note ${n.title}`}
                  className="rounded p-1 text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Middle/Right: Active Editor + Pinned Launch Checklist */}
      <div className="md:col-span-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {activeNote && (
          <div className="flex flex-col gap-2 rounded-xl border border-white/10 bg-[#12161F] p-3">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={activeNote.title}
                onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
                aria-label="Note title"
                className="w-full bg-transparent text-sm font-semibold text-slate-100 focus:outline-none"
              />
              <span className="text-[11px] text-emerald-400 shrink-0">Saved</span>
            </div>
            <textarea
              value={activeNote.body}
              onChange={(e) => updateNote(activeNote.id, { body: e.target.value })}
              rows={7}
              placeholder="Write a quick note..."
              aria-label="Note content"
              className="w-full resize-none rounded-lg border border-white/5 bg-[#0D1017] p-2.5 text-xs leading-relaxed text-slate-200 placeholder:text-slate-600 focus:border-sky-400/50 focus:outline-none"
            />
          </div>
        )}

        {/* Pinned Checklist */}
        <div className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#12161F] p-3">
          {pinnedChecklistNote ? (
            <>
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200">
                    {pinnedChecklistNote.title}
                  </span>
                  <span className="text-[11px] text-amber-400">Pinned</span>
                </div>
                <div className="max-h-44 space-y-1.5 overflow-y-auto notch-scroll">
                  {pinnedChecklistNote.checklist.map((c) => (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-start gap-2 rounded-md px-1.5 py-1 text-xs hover:bg-white/5"
                    >
                      <input
                        type="checkbox"
                        checked={c.done}
                        onChange={() => toggleChecklist(pinnedChecklistNote.id, c.id)}
                        className="mt-0.5 rounded border-white/20 accent-sky-400"
                      />
                      <span
                        className={
                          c.done ? 'line-through text-slate-500' : 'text-slate-200'
                        }
                      >
                        {c.text}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              <form
                onSubmit={(e) => addChecklistItem(e, pinnedChecklistNote.id)}
                className="mt-2 flex gap-1.5"
              >
                <input
                  type="text"
                  value={newCheckItem}
                  onChange={(e) => setNewCheckItem(e.target.value)}
                  placeholder="Add checklist item..."
                  aria-label="New checklist item"
                  className="flex-1 rounded-md border border-white/10 bg-[#0D1017] px-2.5 py-1 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-md bg-white/10 px-2.5 py-1 text-xs text-slate-100 hover:bg-white/15"
                >
                  Add
                </button>
              </form>
            </>
          ) : (
            <p className="text-xs text-slate-500">Pin a checklist note to view it here.</p>
          )}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. LINKS                                                                   */
/* -------------------------------------------------------------------------- */
const SEARCH_ENGINES = [
  { id: 'google', label: 'Google', baseUrl: 'https://www.google.com/search?q=' },
  { id: 'youtube', label: 'YouTube', baseUrl: 'https://www.youtube.com/results?search_query=' },
  { id: 'github', label: 'GitHub', baseUrl: 'https://github.com/search?q=' },
  { id: 'stackoverflow', label: 'Stack Overflow', baseUrl: 'https://stackoverflow.com/search?q=' },
] as const;

export const LinksTool: React.FC<{
  links: SavedLink[];
  setLinks: React.Dispatch<React.SetStateAction<SavedLink[]>>;
  latestClipboardLink?: string;
  onNotify: (title: string, body: string) => void;
}> = ({ links, setLinks, latestClipboardLink, onNotify }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [engineId, setEngineId] = useState<(typeof SEARCH_ENGINES)[number]['id']>('google');
  const [newLabel, setNewLabel] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [launchedUrl, setLaunchedUrl] = useState<string | null>(null);

  const activeEngine = SEARCH_ENGINES.find((e) => e.id === engineId) ?? SEARCH_ENGINES[0];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchTerm.trim()) return;
    const url = `${activeEngine.baseUrl}${encodeURIComponent(searchTerm.trim())}`;
    setLaunchedUrl(url);
    onNotify(`Search on ${activeEngine.label}`, searchTerm.trim());
  };

  const addLink = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newLabel.trim();
    const url = newUrl.trim();
    if (!label || !url) return;
    const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    setLinks((prev) => [
      { id: `lnk-${Date.now()}`, label, url: normalized, category: 'Custom' },
      ...prev,
    ]);
    setNewLabel('');
    setNewUrl('');
  };

  const saveFromClipboard = () => {
    if (!latestClipboardLink) return;
    const label = latestClipboardLink
      .replace(/^https?:\/\/(www\.)?/, '')
      .split('/')[0];
    setLinks((prev) => [
      { id: `lnk-${Date.now()}`, label, url: latestClipboardLink, category: 'Clipboard' },
      ...prev,
    ]);
    onNotify('Saved link', label);
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleSearch} className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={`Search ${activeEngine.label} straight from the notch...`}
            aria-label="Quick web search"
            className="w-full rounded-lg border border-white/10 bg-[#151A24] py-2 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400/60 focus:outline-none"
          />
        </div>
        <div className="flex items-center rounded-lg border border-white/10 bg-[#151A24] p-0.5">
          {SEARCH_ENGINES.map((eng) => (
            <button
              key={eng.id}
              type="button"
              onClick={() => setEngineId(eng.id)}
              className={`rounded-md px-2.5 py-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                engineId === eng.id
                  ? 'bg-sky-500/20 text-sky-300 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {eng.label}
            </button>
          ))}
        </div>
        <button
          type="submit"
          className="rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-medium text-slate-950 hover:bg-sky-400 whitespace-nowrap shrink-0"
        >
          Search
        </button>
      </form>

      {launchedUrl && (
        <div className="flex items-center justify-between rounded-lg border border-sky-400/30 bg-sky-500/10 px-3 py-2 text-xs">
          <span className="truncate text-sky-200 font-mono">{launchedUrl}</span>
          <a
            href={launchedUrl}
            target="_blank"
            rel="noreferrer"
            className="ml-3 inline-flex items-center gap-1 font-medium text-sky-300 hover:underline shrink-0"
          >
            Open tab <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}

      {/* Everyday links row */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-6">
        {links.map((link) => (
          <div
            key={link.id}
            className="group relative flex flex-col justify-between rounded-xl border border-white/10 bg-[#141821] p-2.5 hover:border-sky-400/40 transition-colors"
          >
            <div className="flex items-center justify-between gap-1">
              <a
                href={link.url}
                target="_blank"
                rel="noreferrer"
                className="truncate text-xs font-semibold text-slate-100 hover:text-sky-300"
              >
                {link.label}
              </a>
              <button
                type="button"
                onClick={() => setLinks((prev) => prev.filter((l) => l.id !== link.id))}
                aria-label={`Remove link ${link.label}`}
                className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-rose-400 transition-opacity"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
            <span className="mt-1 truncate text-[11px] text-slate-500">
              {link.category}
            </span>
          </div>
        ))}
      </div>

      {/* Add new link + Save clipboard link */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
        <form onSubmit={addLink} className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            placeholder="Name (e.g. Docs)"
            aria-label="Link label"
            className="w-32 rounded-md border border-white/10 bg-[#151A24] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
          />
          <input
            type="text"
            value={newUrl}
            onChange={(e) => setNewUrl(e.target.value)}
            placeholder="https://..."
            aria-label="Link URL"
            className="w-44 rounded-md border border-white/10 bg-[#151A24] px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
          />
          <button
            type="submit"
            className="rounded-md bg-white/10 px-3 py-1.5 text-xs font-medium text-slate-100 hover:bg-white/15"
          >
            Add Link
          </button>
        </form>
        {latestClipboardLink && (
          <button
            type="button"
            onClick={saveFromClipboard}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-[#151A24] px-2.5 py-1.5 text-xs text-slate-300 hover:border-sky-400/40"
          >
            <Plus className="h-3 w-3 text-sky-400" />
            Save clipboard URL
          </button>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. WEATHER                                                                 */
/* -------------------------------------------------------------------------- */
export const WeatherTool: React.FC = () => {
  const [cityIndex, setCityIndex] = useState(0);
  const [unit, setUnit] = useState<'C' | 'F'>('C');

  const data = WEATHER_CITIES[cityIndex];
  const fmtTemp = (c: number) =>
    unit === 'C' ? `${Math.round(c)}°` : `${Math.round((c * 9) / 5 + 32)}°`;

  // Hourly SVG polyline coordinates
  const temps = data.hourlyC.map((h) => h.tempC);
  const minT = Math.min(...temps) - 2;
  const maxT = Math.max(...temps) + 2;
  const points = data.hourlyC
    .map((h, i) => {
      const x = 16 + (i * 268) / (data.hourlyC.length - 1);
      const y = 58 - ((h.tempC - minT) / Math.max(1, maxT - minT)) * 42;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {WEATHER_CITIES.map((c, idx) => (
            <button
              key={c.city}
              type="button"
              onClick={() => setCityIndex(idx)}
              className={`rounded-lg px-2.5 py-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
                cityIndex === idx
                  ? 'bg-sky-500/20 text-sky-300 font-medium'
                  : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              {c.city}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setUnit((u) => (u === 'C' ? 'F' : 'C'))}
          aria-label="Toggle Celsius or Fahrenheit"
          className="rounded-lg border border-white/10 bg-[#151A24] px-3 py-1 text-xs font-mono font-medium text-slate-200 hover:border-sky-400/40"
        >
          °{unit} · Switch to °{unit === 'C' ? 'F' : 'C'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="md:col-span-5 flex flex-col justify-between rounded-xl border border-white/10 bg-[#12161F] p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-slate-400">
                {data.city}, {data.region}
              </p>
              <p className="mt-1 text-4xl font-semibold tracking-tight font-mono tabular-nums text-white">
                {fmtTemp(data.tempC)}
              </p>
              <p className="mt-1 text-xs text-sky-300">{data.condition}</p>
            </div>
            <CloudSun className="h-9 w-9 text-amber-300" />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-xs">
            <div>
              <span className="flex items-center gap-1 text-slate-400">
                <Droplets className="h-3 w-3" /> Humidity
              </span>
              <span className="mt-0.5 block font-mono tabular-nums text-slate-100">
                {data.humidity}%
              </span>
            </div>
            <div>
              <span className="flex items-center gap-1 text-slate-400">
                <Wind className="h-3 w-3" /> Wind
              </span>
              <span className="mt-0.5 block font-mono tabular-nums text-slate-100">
                {data.windKmh} km/h
              </span>
            </div>
            <div>
              <span className="flex items-center gap-1 text-slate-400">
                <Sun className="h-3 w-3" /> UV Index
              </span>
              <span className="mt-0.5 block font-mono tabular-nums text-slate-100">
                {data.uv}
              </span>
            </div>
          </div>
        </div>

        <div className="md:col-span-7 flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-[#12161F] p-4">
          <div>
            <p className="mb-1 text-xs font-medium text-slate-300">Hourly Trend</p>
            <svg viewBox="0 0 300 72" className="h-20 w-full overflow-visible">
              <polyline
                fill="none"
                stroke="#38BDF8"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={points}
              />
              {data.hourlyC.map((h, i) => {
                const x = 16 + (i * 268) / (data.hourlyC.length - 1);
                const y = 58 - ((h.tempC - minT) / Math.max(1, maxT - minT)) * 42;
                return (
                  <g key={h.hour}>
                    <circle cx={x} cy={y} r="3" fill="#38BDF8" />
                    <text
                      x={x}
                      y={y - 7}
                      textAnchor="middle"
                      className="fill-slate-300 text-[9px] font-mono"
                    >
                      {fmtTemp(h.tempC)}
                    </text>
                    <text
                      x={x}
                      y="71"
                      textAnchor="middle"
                      className="fill-slate-500 text-[9px]"
                    >
                      {h.hour}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="grid grid-cols-5 gap-2 border-t border-white/10 pt-3">
            {data.forecast.map((d) => (
              <div key={d.day} className="text-center">
                <p className="text-xs font-medium text-slate-200">{d.day}</p>
                <p className="truncate text-[10px] text-slate-500">{d.condition}</p>
                <p className="mt-1 font-mono text-xs tabular-nums text-slate-300">
                  {fmtTemp(d.highC)} <span className="text-slate-500">{fmtTemp(d.lowC)}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. UNITS                                                                   */
/* -------------------------------------------------------------------------- */
interface RecentConversion {
  id: string;
  summary: string;
}

export const UnitsTool: React.FC = () => {
  const [categoryId, setCategoryId] = useState<UnitCategoryId>('currency');
  const [amount, setAmount] = useState('249');
  const [fromCode, setFromCode] = useState('USD');
  const [toCode, setToCode] = useState('INR');
  const [recents, setRecents] = useState<RecentConversion[]>([
    { id: 'rec-1', summary: '249 USD → 21,077.85 INR' },
    { id: 'rec-2', summary: '6 ft → 182.88 cm' },
    { id: 'rec-3', summary: '22 °C → 71.6 °F' },
  ]);

  const category =
    UNIT_CATEGORIES.find((c) => c.id === categoryId) ?? UNIT_CATEGORIES[0];

  const handleCategoryChange = (nextId: UnitCategoryId) => {
    setCategoryId(nextId);
    const nextCat = UNIT_CATEGORIES.find((c) => c.id === nextId)!;
    setFromCode(nextCat.units[0].code);
    setToCode(nextCat.units[1]?.code ?? nextCat.units[0].code);
  };

  const numeric = parseFloat(amount);
  const converted = Number.isFinite(numeric)
    ? convertUnit(numeric, categoryId, fromCode, toCode)
    : 0;
  const formatted = formatConvertedValue(converted);

  const handleSwap = () => {
    setFromCode(toCode);
    setToCode(fromCode);
  };

  const saveRecent = () => {
    if (!Number.isFinite(numeric)) return;
    const summary = `${amount} ${fromCode} → ${formatted} ${toCode}`;
    setRecents((prev) => [
      { id: `rec-${Date.now()}`, summary },
      ...prev.filter((r) => r.summary !== summary).slice(0, 4),
    ]);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {UNIT_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategoryChange(cat.id)}
            className={`rounded-lg px-2.5 py-1 text-xs transition-colors whitespace-nowrap shrink-0 ${
              categoryId === cat.id
                ? 'bg-sky-500/20 text-sky-300 font-medium'
                : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-center gap-3 rounded-xl border border-white/10 bg-[#12161F] p-4 sm:grid-cols-11">
        <div className="sm:col-span-5 space-y-2">
          <div className="flex gap-2">
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              aria-label="Amount to convert"
              className="w-full rounded-lg border border-white/10 bg-[#0B0E14] px-3 py-2 font-mono text-sm tabular-nums text-white focus:border-sky-400/60 focus:outline-none"
            />
            <select
              value={fromCode}
              onChange={(e) => setFromCode(e.target.value)}
              aria-label="From unit"
              className="rounded-lg border border-white/10 bg-[#0B0E14] px-2.5 py-2 text-xs text-slate-100 focus:outline-none"
            >
              {category.units.map((u) => (
                <option key={u.code} value={u.code}>
                  {u.code} · {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="sm:col-span-1 flex justify-center">
          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap units"
            className="rounded-full border border-white/10 bg-[#1A202C] p-2 text-slate-300 hover:border-sky-400/40 hover:text-white"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="sm:col-span-5 space-y-2">
          <div className="flex gap-2">
            <div
              data-testid="units-result"
              className="flex-1 rounded-lg border border-white/10 bg-[#0B0E14] px-3 py-2 font-mono text-sm font-semibold tabular-nums text-sky-300"
            >
              {formatted}
            </div>
            <select
              value={toCode}
              onChange={(e) => setToCode(e.target.value)}
              aria-label="To unit"
              className="rounded-lg border border-white/10 bg-[#0B0E14] px-2.5 py-2 text-xs text-slate-100 focus:outline-none"
            >
              {category.units.map((u) => (
                <option key={u.code} value={u.code}>
                  {u.code} · {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
          <span className="text-slate-500">Recent:</span>
          {recents.map((r) => (
            <span key={r.id} className="font-mono text-[11px] tabular-nums text-slate-300">
              {r.summary}
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={saveRecent}
          className="rounded-md bg-white/10 px-3 py-1.5 text-xs text-slate-200 hover:bg-white/15"
        >
          Pin to Recent
        </button>
      </div>
    </div>
  );
};
