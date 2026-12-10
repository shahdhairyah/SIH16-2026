import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { IndiaGisMap, type MapProjectItem } from '../../components/maps/IndiaGisMap';
import { publicGet } from '../../services/api';

export const PublicMapPage: React.FC = () => {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ['public-overview'],
    queryFn: () => publicGet<{ publicProjects: MapProjectItem[]; datasetLabel: string }>('/api/public/overview'),
  });

  const projects = data?.publicProjects ?? [];

  return (
    <div className="mx-auto max-w-7xl px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {data?.datasetLabel ?? 'SIH 2026 Demonstration Data'} · OpenStreetMap & Satellite Layers
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#071C35] dark:text-white">
            Public National Infrastructure Corridor Map
          </h1>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4 space-y-2 max-h-[580px] overflow-y-auto pr-1">
          {isLoading ? (
            <div className="h-40 animate-pulse rounded-xl bg-slate-200 dark:bg-slate-800" />
          ) : (
            projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedId(p.id)}
                className={`w-full rounded-xl border p-4 text-left transition-colors ${
                  selectedId === p.id
                    ? 'border-[#071C35] dark:border-emerald-500 bg-white dark:bg-[#11243D]'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-mono">{p.projectCode}</span>
                  <span className="capitalize font-medium">{p.status}</span>
                </div>
                <p className="mt-1 font-display text-sm font-bold text-[#071C35] dark:text-white">{p.name}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {p.districtName}, {p.stateName} · {p.acquiredAreaHa}/{p.proposedAreaHa} ha acquired
                </p>
              </button>
            ))
          )}
        </div>

        <div className="lg:col-span-8">
          <IndiaGisMap
            projects={projects}
            selectedProjectId={selectedId}
            onSelectProject={(p) => setSelectedId(p.id)}
            heightClass="h-[580px]"
          />
        </div>
      </div>
    </div>
  );
};
