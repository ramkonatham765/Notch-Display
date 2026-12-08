import React, { useState } from 'react';
import { Flame, Globe, TrendingUp } from 'lucide-react';

/* -------------------------------------------------------------------------- */
/* 16. AI CODING                                                              */
/* -------------------------------------------------------------------------- */
export const AiCodingTool: React.FC = () => {
  const [sourceFilter, setSourceFilter] = useState<'all' | 'claude' | 'codex'>('all');

  const models = [
    { name: 'Claude Sonnet 4', source: 'claude', tokens: '680K', msgs: 142, cost: '$4.18' },
    { name: 'Codex CLI (o4-mini)', source: 'codex', tokens: '310K', msgs: 74, cost: '$1.36' },
    { name: 'Claude Haiku', source: 'claude', tokens: '110K', msgs: 58, cost: '$0.22' },
  ].filter((m) => sourceFilter === 'all' || m.source === sourceFilter);

  const hourly = [18, 42, 76, 94, 65, 88, 52, 31];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center rounded-lg border border-white/10 bg-[#151A24] p-0.5">
          {(
            [
              { id: 'all', label: 'All Local Logs' },
              { id: 'claude', label: 'Claude Code' },
              { id: 'codex', label: 'Codex' },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSourceFilter(s.id)}
              className={`rounded-md px-3 py-1 text-xs whitespace-nowrap shrink-0 ${
                sourceFilter === s.id
                  ? 'bg-sky-500/20 text-sky-300 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-amber-300">
          <Flame className="h-3.5 w-3.5" /> 12-day coding streak
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <p className="text-xs text-slate-400">Tokens Today</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
            1.1M
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Read from ~/.claude & ~/.codex</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <p className="text-xs text-slate-400">Messages</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
            274
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">No account · No API key</p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <p className="text-xs text-slate-400">Estimated API Cost</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-400">
            $5.76
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">Cached + input/output weighted</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
        <div className="md:col-span-5 rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <p className="text-xs font-medium text-slate-300 mb-2">Active Hours</p>
          <div className="flex items-end gap-1.5 h-20">
            {hourly.map((v, i) => (
              <div
                key={i}
                className="flex-1 rounded-t bg-sky-400/80"
                style={{ height: `${v}%` }}
                title={`${9 + i * 2}:00`}
              />
            ))}
          </div>
        </div>

        <div className="md:col-span-7 rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <p className="text-xs font-medium text-slate-300 mb-2">Usage by Model</p>
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500 border-b border-white/10">
                <th className="pb-1.5 font-medium">Model</th>
                <th className="pb-1.5 font-medium text-right">Tokens</th>
                <th className="pb-1.5 font-medium text-right">Msgs</th>
                <th className="pb-1.5 font-medium text-right">Est.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {models.map((m) => (
                <tr key={m.name}>
                  <td className="py-1.5 text-slate-200">{m.name}</td>
                  <td className="py-1.5 text-right font-mono tabular-nums text-slate-300">
                    {m.tokens}
                  </td>
                  <td className="py-1.5 text-right font-mono tabular-nums text-slate-400">
                    {m.msgs}
                  </td>
                  <td className="py-1.5 text-right font-mono tabular-nums text-emerald-400">
                    {m.cost}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 17. ANALYTICS                                                              */
/* -------------------------------------------------------------------------- */
export const AnalyticsTool: React.FC<{
  showOnlineInNotch: boolean;
  setShowOnlineInNotch: React.Dispatch<React.SetStateAction<boolean>>;
  onlineCount: number;
}> = ({ showOnlineInNotch, setShowOnlineInNotch, onlineCount }) => {
  const [range, setRange] = useState<'today' | 'week' | 'month'>('week');
  const [provider, setProvider] = useState<'Plausible' | 'DataFast'>('Plausible');

  const stats =
    range === 'today'
      ? { visitors: '438', delta: '+12%', revenue: '$640' }
      : range === 'week'
      ? { visitors: '2,847', delta: '+18%', revenue: '$4,290' }
      : { visitors: '11,940', delta: '+24%', revenue: '$18,410' };

  const pages = [
    { path: '/', views: '1,420' },
    { path: '/download', views: '692' },
    { path: '/pricing', views: '415' },
  ];

  const sources = [
    { name: 'Direct / Bookmark', pct: 44 },
    { name: 'GitHub', pct: 29 },
    { name: 'X / Social', pct: 18 },
    { name: 'Google Search', pct: 9 },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-white/10 bg-[#151A24] p-0.5">
            {(['Plausible', 'DataFast'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setProvider(p)}
                className={`rounded-md px-2.5 py-1 text-xs ${
                  provider === p
                    ? 'bg-sky-500/20 text-sky-300 font-medium'
                    : 'text-slate-400'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
          <div className="flex rounded-lg border border-white/10 bg-[#151A24] p-0.5">
            {(['today', 'week', 'month'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-md px-2.5 py-1 text-xs capitalize ${
                  range === r ? 'bg-white/10 text-white font-medium' : 'text-slate-400'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-300">
          <input
            type="checkbox"
            checked={showOnlineInNotch}
            onChange={(e) => setShowOnlineInNotch(e.target.checked)}
            className="accent-emerald-400"
          />
          <span>Show live online ({onlineCount}) in notch</span>
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <p className="text-xs text-slate-400">Demo Shop Visitors ({provider})</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums text-white">
              {stats.visitors}
            </span>
            <span className="inline-flex items-center gap-0.5 font-mono text-xs text-emerald-400">
              <TrendingUp className="h-3 w-3" /> {stats.delta}
            </span>
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <p className="text-xs text-slate-400">Attributed Revenue</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
            {stats.revenue}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <p className="text-xs text-slate-400">Top Countries</p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-200">
            <Globe className="h-3.5 w-3.5 text-sky-400" /> US · IN · DE · UK
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5 space-y-2">
          <p className="text-xs font-medium text-slate-300">Top Pages</p>
          {pages.map((p) => (
            <div key={p.path} className="flex justify-between text-xs">
              <span className="font-mono text-slate-200">{p.path}</span>
              <span className="font-mono tabular-nums text-slate-400">{p.views}</span>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5 space-y-2">
          <p className="text-xs font-medium text-slate-300">Sources</p>
          {sources.map((s) => (
            <div key={s.name} className="flex justify-between text-xs">
              <span className="text-slate-200">{s.name}</span>
              <span className="font-mono tabular-nums text-slate-400">{s.pct}%</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 18. REVENUE                                                                */
/* -------------------------------------------------------------------------- */
export const RevenueTool: React.FC = () => {
  const [provider, setProvider] = useState<'Stripe' | 'Gumroad'>('Stripe');

  const data =
    provider === 'Stripe'
      ? {
          todayGross: '$642.00',
          feesRefunds: '-$28.40',
          netToday: '$613.60',
          balance: '$8,412.90',
          sales: [
            { id: 'ch_1', item: 'Vayli Pro License', buyer: 'alex@studio.co', net: '$27.90', time: '14m ago' },
            { id: 'ch_2', item: 'Team 5-Seat Pack', buyer: 'ops@northstar.io', net: '$115.20', time: '1h ago' },
            { id: 'ch_3', item: 'Vayli Pro License', buyer: 'mira.k@design.uk', net: '$27.90', time: '3h ago' },
          ],
        }
      : {
          todayGross: '$218.00',
          feesRefunds: '-$21.80',
          netToday: '$196.20',
          balance: '$1,940.50',
          sales: [
            { id: 'gm_1', item: 'Windows Icon Kit', buyer: 'ravi@dev.in', net: '$17.10', time: '22m ago' },
            { id: 'gm_2', item: 'Vayli Pro License', buyer: 'sara@craft.de', net: '$26.10', time: '2h ago' },
          ],
        };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex rounded-lg border border-white/10 bg-[#151A24] p-0.5">
          {(['Stripe', 'Gumroad'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setProvider(p)}
              className={`rounded-md px-3 py-1 text-xs ${
                provider === p
                  ? 'bg-sky-500/20 text-sky-300 font-medium'
                  : 'text-slate-400'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
        <span className="text-xs text-slate-400">Updated moments ago</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <p className="text-xs text-slate-400">Today’s Gross Sales</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
            {data.todayGross}
          </p>
          <p className="mt-0.5 font-mono text-[11px] text-slate-500">
            Fees & refunds: {data.feesRefunds}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <p className="text-xs text-slate-400">Net Today</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-400">
            {data.netToday}
          </p>
        </div>
        <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5">
          <p className="text-xs text-slate-400">{provider} Balance</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white">
            {data.balance}
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-white/10 bg-[#12161F] p-3.5">
        <p className="mb-2 text-xs font-medium text-slate-300">Recent Transactions</p>
        <div className="space-y-2">
          {data.sales.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between text-xs border-b border-white/5 pb-1.5 last:border-0 last:pb-0"
            >
              <div>
                <p className="font-medium text-slate-200">{s.item}</p>
                <p className="text-[11px] text-slate-500">
                  {s.buyer} · {s.time}
                </p>
              </div>
              <span className="font-mono tabular-nums text-emerald-400">{s.net}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
