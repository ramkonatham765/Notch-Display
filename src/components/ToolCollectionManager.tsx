import React from 'react';
import { ToolCategory, ToolId } from '../types/vayli';
import { VAYLI_TOOLS } from '../utils/notch';

const CATEGORIES: { id: ToolCategory; label: string; count: number }[] = [
  { id: 'everyday', label: 'Everyday', count: 5 },
  { id: 'files', label: 'Files', count: 3 },
  { id: 'time-focus', label: 'Time and focus', count: 4 },
  { id: 'desktop', label: 'Desktop', count: 3 },
  { id: 'specialist', label: 'Specialist', count: 3 },
];

interface ToolCollectionManagerProps {
  enabledTools: ToolId[];
  onToggleTool: (id: ToolId) => void;
  onOpenTool: (id: ToolId) => void;
  activeTool: ToolId;
  compact?: boolean;
}

export const ToolCollectionManager: React.FC<ToolCollectionManagerProps> = ({
  enabledTools,
  onToggleTool,
  onOpenTool,
  activeTool,
  compact = false,
}) => {
  return (
    <div className="space-y-6">
      {CATEGORIES.map((cat) => {
        const tools = VAYLI_TOOLS.filter((t) => t.category === cat.id);
        return (
          <section key={cat.id} className="space-y-3">
            <div className="flex items-baseline justify-between border-b border-white/10 pb-2">
              <h3 className="text-sm font-semibold text-white">{cat.label}</h3>
              <span className="text-xs text-slate-400">{cat.count} tools</span>
            </div>
            <div
              className={`grid gap-3 ${
                compact
                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
                  : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
              }`}
            >
              {tools.map((tool) => {
                const enabled = enabledTools.includes(tool.id);
                const isActive = activeTool === tool.id;
                return (
                  <div
                    key={tool.id}
                    className={`flex flex-col justify-between rounded-xl border p-3.5 transition-colors ${
                      isActive
                        ? 'border-sky-400/50 bg-[#151D2B]'
                        : enabled
                        ? 'border-white/10 bg-[#11151E]/90 hover:border-white/20'
                        : 'border-white/5 bg-[#0D1017]/75 opacity-65'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenTool(tool.id)}
                          className="text-left text-sm font-semibold text-white hover:text-sky-300 transition-colors"
                        >
                          {tool.name}
                        </button>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          aria-label={`Toggle ${tool.name}`}
                          onClick={() => onToggleTool(tool.id)}
                          className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                            enabled ? 'bg-sky-500' : 'bg-slate-700'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                              enabled ? 'translate-x-4.5' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </div>
                      <p className="mt-1 text-xs font-medium text-sky-300/90">
                        {tool.tagline}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-400">
                        {tool.description}
                      </p>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-white/5 pt-2.5 text-xs">
                      <span className="text-slate-500">
                        {enabled ? 'In notch bar' : 'Hidden from notch'}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenTool(tool.id)}
                        className="font-medium text-sky-300 hover:text-sky-200 whitespace-nowrap shrink-0"
                      >
                        Open in Notch →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
};
