// Dosya: src/components/StatsPanel.tsx
'use client';

import { Activity, Map as MapIcon, ShieldAlert } from 'lucide-react';

type Stats = {
  total: number;
  maxMagnitude: number;
  riskyCity: string;
};

export default function StatsPanel({ total, maxMagnitude, riskyCity }: Stats) {
  const items = [
    {
      label: 'Toplam Deprem',
      value: total.toLocaleString('tr-TR'),
      icon: <Activity className="h-5 w-5 text-orange-400" />,
      chip: 'Son 25 Yıl',
    },
    {
      label: 'Maks. Büyüklük',
      value: maxMagnitude ? maxMagnitude.toFixed(1) : '—',
      icon: <MapIcon className="h-5 w-5 text-orange-400" />,
      chip: 'Güncel',
    },
    {
      label: 'En Riskli Şehir',
      value: riskyCity || '—',
      icon: <ShieldAlert className="h-5 w-5 text-orange-400" />,
      chip: 'Analiz',
    },
  ];

  return (
    <div className="flex h-full flex-col gap-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 shadow-lg backdrop-blur-md">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-orange-500/15">
                {item.icon}
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">{item.label}</p>
                <p className="text-2xl font-semibold text-white">{item.value}</p>
              </div>
            </div>
            <span className="rounded-full bg-slate-800 px-3 py-1 text-xs font-semibold text-orange-300">
              {item.chip}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

