import React, { useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileArchive,
  FileImage,
  FileText,
  Lock,
  Plus,
  RefreshCw,
  Send,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { ShelfItem } from '../../types/vayli';
import { estimateConvertedBytes, formatBytes } from '../../utils/notch';
import { SAMPLE_PHOTO_URL } from '../../data/seedData';

/* -------------------------------------------------------------------------- */
/* 6. VAYLI DROP                                                              */
/* -------------------------------------------------------------------------- */
export const DropTool: React.FC<{
  onNotify: (title: string, body: string) => void;
}> = ({ onNotify }) => {
  const [direction, setDirection] = useState<'send' | 'receive'>('send');
  const [pinEnabled, setPinEnabled] = useState(true);
  const [pinCode, setPinCode] = useState('4829');
  const [transfers, setTransfers] = useState<
    { id: string; name: string; size: string; status: string }[]
  >([
    { id: 'tr-1', name: 'IMG_4029_Desk.jpg', size: '2.4 MB', status: 'Received via LAN' },
    { id: 'tr-2', name: 'Build-Notes.pdf', size: '410 KB', status: 'Sent to Pixel 9' },
  ]);

  // Deterministic 11x11 QR pattern SVG seeded from session + direction + pin
  const qrCells = useMemo(() => {
    const seed = `${direction}-${pinEnabled ? pinCode : 'open'}-192.168.1.42`;
    let hash = 0;
    for (let i = 0; i < seed.length; i++) {
      hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
    }
    const grid: boolean[] = [];
    for (let r = 0; r < 11; r++) {
      for (let c = 0; c < 11; c++) {
        const isCorner =
          (r < 3 && c < 3) || (r < 3 && c > 7) || (r > 7 && c < 3);
        if (isCorner) {
          grid.push(true);
        } else {
          const bit = ((hash >> ((r * 11 + c) % 24)) ^ (r * 7 + c * 13)) & 1;
          grid.push(bit === 1);
        }
      }
    }
    return grid;
  }, [direction, pinEnabled, pinCode]);

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setTransfers((prev) => [
      {
        id: `tr-${Date.now()}`,
        name: file.name,
        size: formatBytes(file.size),
        status: direction === 'send' ? 'Ready for phone scan' : 'Queued on PC',
      },
      ...prev,
    ]);
    onNotify('Vayli Drop ready', `${file.name} (${formatBytes(file.size)})`);
  };

  const regeneratePin = () => {
    const next = String(Math.floor(1000 + Math.random() * 9000));
    setPinCode(next);
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
      <div className="md:col-span-5 flex flex-col items-center justify-between rounded-xl border border-white/10 bg-[#12161F] p-4 text-center">
        <div className="flex w-full items-center justify-between">
          <div className="flex rounded-lg border border-white/10 bg-[#0B0E14] p-0.5">
            {(['send', 'receive'] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDirection(d)}
                className={`rounded-md px-2.5 py-1 text-xs capitalize ${
                  direction === d
                    ? 'bg-sky-500/20 text-sky-300 font-medium'
                    : 'text-slate-400'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setPinEnabled((p) => !p)}
            className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs ${
              pinEnabled ? 'bg-amber-500/15 text-amber-300' : 'text-slate-400 hover:bg-white/5'
            }`}
          >
            <Lock className="h-3 w-3" />
            {pinEnabled ? `PIN ${pinCode}` : 'No PIN'}
          </button>
        </div>

        <div className="my-3 rounded-xl bg-white p-2.5">
          <svg
            viewBox="0 0 11 11"
            className="h-28 w-28"
            role="img"
            aria-label="Local network QR code for Vayli Drop"
          >
            {qrCells.map((filled, idx) => {
              const x = idx % 11;
              const y = Math.floor(idx / 11);
              return filled ? (
                <rect key={idx} x={x} y={y} width="0.92" height="0.92" fill="#0B0E14" />
              ) : null;
            })}
          </svg>
        </div>

        <div className="space-y-1">
          <p className="font-mono text-xs text-slate-200">http://192.168.1.42:8740</p>
          <p className="text-[11px] text-slate-400">
            Local network only · Nothing uploaded to cloud
          </p>
          {pinEnabled && (
            <button
              type="button"
              onClick={regeneratePin}
              className="mt-1 inline-flex items-center gap-1 text-[11px] text-sky-300 hover:underline"
            >
              <RefreshCw className="h-3 w-3" /> Rotate PIN
            </button>
          )}
        </div>
      </div>

      <div className="md:col-span-7 flex flex-col justify-between gap-3">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-semibold text-slate-100">
              {direction === 'send' ? 'Send to Phone' : 'Receive from Phone'}
            </h4>
            <p className="text-xs text-slate-400">
              Scan with phone camera — no app install or login needed.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-medium text-slate-950 hover:bg-sky-400">
            <Send className="h-3.5 w-3.5" />
            Queue File
            <input type="file" onChange={handleFilePick} className="sr-only" />
          </label>
        </div>

        <div className="space-y-1.5">
          {transfers.map((t) => (
            <div
              key={t.id}
              className="flex items-center justify-between rounded-xl border border-white/10 bg-[#141821] px-3 py-2.5 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Smartphone className="h-4 w-4 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-200">{t.name}</p>
                  <p className="text-[11px] text-slate-400">{t.status}</p>
                </div>
              </div>
              <span className="font-mono tabular-nums text-slate-400 shrink-0">
                {t.size}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. FILE SHELF                                                              */
/* -------------------------------------------------------------------------- */
const SHELVES = [
  { id: 'work', label: 'Active Work' },
  { id: 'downloads', label: 'Downloads' },
  { id: 'moodboard', label: 'Moodboard' },
];

export const ShelfTool: React.FC<{
  items: ShelfItem[];
  setItems: React.Dispatch<React.SetStateAction<ShelfItem[]>>;
  onNotify: (title: string, body: string) => void;
}> = ({ items, setItems, onNotify }) => {
  const [activeShelf, setActiveShelf] = useState('work');
  const [dragOver, setDragOver] = useState(false);
  const [copiedAll, setCopiedAll] = useState(false);

  const visible = items.filter((i) => i.shelfId === activeShelf);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const next: ShelfItem[] = Array.from(fileList).map((f) => ({
      id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      shelfId: activeShelf,
      name: f.name,
      sizeBytes: f.size,
      mimeType: f.type || 'application/octet-stream',
      addedAt: Date.now(),
      previewUrl: f.type.startsWith('image/') ? URL.createObjectURL(f) : undefined,
    }));
    setItems((prev) => [...next, ...prev]);
    onNotify('Parked on File Shelf', `${next.length} file(s) added`);
  };

  const handleCopyAll = async () => {
    const names = visible.map((v) => v.name).join('\n');
    try {
      await navigator.clipboard?.writeText(names);
    } catch {
      // Ignore in restricted env
    }
    setCopiedAll(true);
    window.setTimeout(() => setCopiedAll(false), 1500);
    onNotify('Copied file list', `${visible.length} items copied`);
  };

  const renderIcon = (item: ShelfItem) => {
    if (item.previewUrl) {
      return (
        <img
          src={item.previewUrl}
          alt={item.name}
          referrerPolicy="no-referrer"
          className="h-9 w-9 rounded-md object-cover shrink-0"
        />
      );
    }
    if (item.name.endsWith('.zip'))
      return <FileArchive className="h-5 w-5 text-amber-400 shrink-0" />;
    if (item.mimeType.startsWith('image/'))
      return <FileImage className="h-5 w-5 text-sky-400 shrink-0" />;
    return <FileText className="h-5 w-5 text-slate-300 shrink-0" />;
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#151A24] p-0.5">
          {SHELVES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveShelf(s.id)}
              className={`rounded-md px-2.5 py-1 text-xs whitespace-nowrap shrink-0 ${
                activeShelf === s.id
                  ? 'bg-sky-500/20 text-sky-300 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {s.label} ({items.filter((i) => i.shelfId === s.id).length})
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopyAll}
            disabled={visible.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#151A24] px-2.5 py-1.5 text-xs text-slate-200 hover:border-sky-400/40 disabled:opacity-40"
          >
            {copiedAll ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            Copy All
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-medium text-slate-950 hover:bg-sky-400">
            <Plus className="h-3.5 w-3.5" />
            Park Files
            <input type="file" multiple onChange={(e) => addFiles(e.target.files)} className="sr-only" />
          </label>
        </div>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          addFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border border-dashed p-3 transition-colors ${
          dragOver
            ? 'border-sky-400 bg-sky-500/10'
            : 'border-white/15 bg-[#12161F]'
        }`}
      >
        {visible.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            Drag & drop files onto the shelf to park them between apps.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {visible.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#171C26] px-3 py-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {renderIcon(item)}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-200">
                      {item.name}
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-slate-500">
                      {formatBytes(item.sizeBytes)}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setItems((prev) => prev.filter((i) => i.id !== item.id))
                  }
                  aria-label={`Remove ${item.name}`}
                  className="rounded p-1 text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. FILE CONVERTER                                                          */
/* -------------------------------------------------------------------------- */
interface QueuedImage {
  id: string;
  name: string;
  originalBytes: number;
  srcUrl: string;
  convertedUrl?: string;
  convertedBytes?: number;
}

export const ConverterTool: React.FC<{
  onNotify: (title: string, body: string) => void;
}> = ({ onNotify }) => {
  const [format, setFormat] = useState<'jpg' | 'png' | 'pdf' | 'ico'>('jpg');
  const [quality, setQuality] = useState(82);
  const [queue, setQueue] = useState<QueuedImage[]>([
    {
      id: 'cv-1',
      name: 'Studio-Desk-Raw.png',
      originalBytes: 2_840_000,
      srcUrl: SAMPLE_PHOTO_URL,
    },
    {
      id: 'cv-2',
      name: 'Keyboard-Shot.png',
      originalBytes: 1_920_000,
      srcUrl: SAMPLE_PHOTO_URL,
    },
    {
      id: 'cv-3',
      name: 'Coffee-Notebook.png',
      originalBytes: 1_450_000,
      srcUrl: SAMPLE_PHOTO_URL,
    },
  ]);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const totalOrig = queue.reduce((acc, q) => acc + q.originalBytes, 0);
  const totalEst = queue.reduce(
    (acc, q) =>
      acc + (q.convertedBytes ?? estimateConvertedBytes(q.originalBytes, format, quality)),
    0
  );
  const savedPct = totalOrig > 0 ? Math.max(0, Math.round(((totalOrig - totalEst) / totalOrig) * 100)) : 0;

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const added: QueuedImage[] = Array.from(files).map((f) => ({
      id: `cv-${Date.now()}-${f.name}`,
      name: f.name,
      originalBytes: f.size,
      srcUrl: URL.createObjectURL(f),
    }));
    setQueue((prev) => [...added, ...prev]);
  };

  const convertAll = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updated: QueuedImage[] = [];
    for (const item of queue) {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve) => {
        img.onload = () => resolve();
        img.onerror = () => resolve();
        img.src = item.srcUrl;
      });
      const w = format === 'ico' ? 64 : img.naturalWidth || 800;
      const h = format === 'ico' ? 64 : img.naturalHeight || 600;
      canvas.width = w;
      canvas.height = h;
      ctx.drawImage(img, 0, 0, w, h);

      const mime = format === 'png' || format === 'ico' ? 'image/png' : 'image/jpeg';
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, mime, quality / 100)
      );

      if (blob) {
        const url = URL.createObjectURL(blob);
        updated.push({
          ...item,
          convertedUrl: url,
          convertedBytes: estimateConvertedBytes(item.originalBytes, format, quality),
        });
      } else {
        updated.push({
          ...item,
          convertedBytes: estimateConvertedBytes(item.originalBytes, format, quality),
        });
      }
    }
    setQueue(updated);
    onNotify('Images converted locally', `${updated.length} files converted to ${format.toUpperCase()}`);
  };

  return (
    <div className="space-y-4">
      <canvas ref={canvasRef} className="hidden" />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 rounded-lg border border-white/10 bg-[#151A24] p-0.5">
          {(['jpg', 'png', 'pdf', 'ico'] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setFormat(fmt)}
              className={`rounded-md px-3 py-1 text-xs uppercase font-medium ${
                format === fmt
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-300">
          <span>Quality:</span>
          <input
            type="range"
            min={25}
            max={100}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            aria-label="Conversion quality"
            className="w-24 accent-sky-400"
          />
          <span className="font-mono tabular-nums w-9">{quality}%</span>
        </label>

        <div className="flex items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-[#151A24] px-3 py-1.5 text-xs text-slate-200 hover:border-white/25">
            <Upload className="h-3.5 w-3.5" />
            Add Photos
            <input type="file" accept="image/*" multiple onChange={handleUpload} className="sr-only" />
          </label>
          <button
            type="button"
            onClick={convertAll}
            className="rounded-lg bg-sky-500 px-3.5 py-1.5 text-xs font-medium text-slate-950 hover:bg-sky-400"
          >
            Convert Locally
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#12161F] px-4 py-2.5 text-xs">
        <span className="text-slate-400">
          {queue.length} queued · Processed on-device, zero upload
        </span>
        <span className="font-mono tabular-nums text-emerald-400" data-testid="converter-savings">
          {formatBytes(totalOrig)} → {formatBytes(totalEst)} ({savedPct}% saved)
        </span>
      </div>

      <div className="space-y-1.5">
        {queue.map((q) => {
          const est = q.convertedBytes ?? estimateConvertedBytes(q.originalBytes, format, quality);
          const outName = q.name.replace(/\.[^.]+$/, '') + `.${format}`;
          return (
            <div
              key={q.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#141821] px-3 py-2 text-xs"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={q.srcUrl}
                  alt={q.name}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded object-cover shrink-0"
                />
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-200">{q.name}</p>
                  <p className="font-mono text-[11px] tabular-nums text-slate-400">
                    {formatBytes(q.originalBytes)} → {formatBytes(est)} ({format.toUpperCase()})
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {q.convertedUrl && (
                  <a
                    href={q.convertedUrl}
                    download={outName}
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
                  >
                    <Download className="h-3 w-3" />
                    Download
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setQueue((prev) => prev.filter((item) => item.id !== q.id))}
                  aria-label={`Remove ${q.name}`}
                  className="rounded p-1 text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
