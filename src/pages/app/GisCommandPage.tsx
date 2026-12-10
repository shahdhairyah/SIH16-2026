import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { IndiaGisMap, type MapParcelItem, type MapProjectItem } from '../../components/maps/IndiaGisMap';
import { apiGet, apiPost } from '../../services/api';

export const GisCommandPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [selectedParcel, setSelectedParcel] = useState<MapParcelItem | null>(null);
  const [drawnPolygon, setDrawnPolygon] = useState<any | null>(null);
  const [surveyNum, setSurveyNum] = useState('');
  const [villageName, setVillageName] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const { data: projData } = useQuery({
    queryKey: ['projects'],
    queryFn: () => apiGet<{ projects: MapProjectItem[] }>('/api/projects'),
  });

  const { data: parcelData } = useQuery({
    queryKey: ['parcels', selectedProjectId],
    queryFn: () =>
      apiGet<{ parcels: MapParcelItem[] }>(
        selectedProjectId ? `/api/parcels?projectId=${selectedProjectId}` : '/api/parcels'
      ),
  });

  const saveParcelMutation = useMutation({
    mutationFn: () =>
      apiPost('/api/parcels', {
        projectId: selectedProjectId ?? projData?.projects?.[0]?.id,
        villageName: villageName.trim() || 'GIS Digitized Sector',
        surveyNumber: surveyNum.trim() || String(Math.floor(500 + Math.random() * 400)),
        subdivisionNumber: 'A',
        recordedAreaHa: Math.max(0.05, drawnPolygon.areaHa),
        proposedAreaHa: Math.max(0.05, drawnPolygon.areaHa),
        landClassification: 'Agricultural',
        geometryGeoJson: drawnPolygon.geometry,
        centroidLat: drawnPolygon.centroid[0],
        centroidLng: drawnPolygon.centroid[1],
      }),
    onSuccess: (res: any) => {
      setSaveMessage(
        `Saved ${res.parcel.parcelCode} (${res.spatialValidation.verifiedAreaHa} ha · Overlap=${res.spatialValidation.hasOverlapFlag ? 'Flagged' : 'Clean'})`
      );
      setDrawnPolygon(null);
      setSurveyNum('');
      setVillageName('');
      queryClient.invalidateQueries({ queryKey: ['parcels'] });
    },
  });

  const projects = projData?.projects ?? [];
  const parcels = parcelData?.parcels ?? [];
  const overlapCount = parcels.filter((p) => p.hasOverlapFlag || p.duplicateFlag).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">GIS Spatial Command Centre</h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Interactive Leaflet workspace with OpenStreetMap/Satellite imagery, Turf.js WGS84 geodesic area & overlap detection, and GeoJSON/CSV coordinate import.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Focus infrastructure corridor"
            value={selectedProjectId ?? ''}
            onChange={(e) => setSelectedProjectId(e.target.value ? Number(e.target.value) : null)}
            className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0D1B2E] px-3 py-1.5 font-medium"
          >
            <option value="">All India Corridors ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.projectCode} — {p.districtName} ({p.stateName})
              </option>
            ))}
          </select>
          <span className="font-mono text-slate-500">
            {parcels.length} Parcels · {overlapCount} Spatial Flags
          </span>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-9">
          <IndiaGisMap
            projects={projects}
            parcels={parcels}
            selectedProjectId={selectedProjectId}
            enableTools
            heightClass="h-[620px]"
            onSelectParcel={(pcl) => setSelectedParcel(pcl)}
            onSelectProject={(proj) => setSelectedProjectId(proj.id)}
            onPolygonDrawn={(res) => setDrawnPolygon(res)}
          />
        </div>

        <div className="lg:col-span-3 space-y-4">
          {drawnPolygon && (
            <div className="rounded-xl border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#0D1B2E] p-4 space-y-3">
              <h2 className="font-display text-sm font-bold text-emerald-700 dark:text-emerald-400">
                Save Digitized Parcel to PostgreSQL
              </h2>
              <div className="text-xs font-mono space-y-1">
                <p>Geodesic Area: <strong>{drawnPolygon.areaHa} ha</strong></p>
                <p>Perimeter: <strong>{drawnPolygon.perimeterKm} km</strong></p>
                <p>Overlap Intersections: <strong>{drawnPolygon.overlapCount}</strong></p>
                <p>Topology: <strong>{drawnPolygon.isValid ? 'Valid Polygon' : 'Invalid (Self-Intersecting)'}</strong></p>
              </div>
              <input
                value={villageName}
                onChange={(e) => setVillageName(e.target.value)}
                placeholder="Village Name"
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-xs"
              />
              <input
                value={surveyNum}
                onChange={(e) => setSurveyNum(e.target.value)}
                placeholder="Survey Number (e.g. 412)"
                className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-transparent px-2.5 py-1.5 text-xs font-mono"
              />
              <button
                type="button"
                disabled={!drawnPolygon.isValid || saveParcelMutation.isPending}
                onClick={() => saveParcelMutation.mutate()}
                className="w-full rounded-lg bg-emerald-600 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {saveParcelMutation.isPending ? 'Saving...' : 'Persist Verified Parcel'}
              </button>
            </div>
          )}

          {saveMessage && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/30 p-3 text-xs text-emerald-800 dark:text-emerald-200">
              {saveMessage}
            </div>
          )}

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] p-4 space-y-3">
            <h2 className="font-display text-sm font-bold">Selected Parcel Dossier</h2>
            {selectedParcel ? (
              <div className="space-y-2 text-xs">
                <p className="font-mono text-sm font-bold text-[#071C35] dark:text-white">{selectedParcel.parcelCode}</p>
                <p className="text-slate-500">
                  Survey {selectedParcel.surveyNumber}/{selectedParcel.subdivisionNumber} · {selectedParcel.villageName}, {selectedParcel.districtName}
                </p>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 font-mono">
                  <div><span className="text-slate-400 block">Verified Area</span>{selectedParcel.verifiedAreaHa} ha</div>
                  <div><span className="text-slate-400 block">Class</span>{selectedParcel.landClassification}</div>
                  <div><span className="text-slate-400 block">Acquisition</span>{selectedParcel.acquisitionStatus}</div>
                  <div><span className="text-slate-400 block">Compensation</span>{selectedParcel.compensationStatus}</div>
                </div>
                {(selectedParcel.hasOverlapFlag || selectedParcel.duplicateFlag) && (
                  <p className="rounded bg-red-50 dark:bg-red-950/40 p-2 text-red-700 dark:text-red-300 font-medium">
                    Flagged for human verification: Potential spatial boundary overlap or duplicate survey reference.
                  </p>
                )}
                <Link
                  to={`/app/parcels/${selectedParcel.id}`}
                  className="inline-block pt-1 font-semibold text-[#123B65] dark:text-emerald-400 hover:underline"
                >
                  Open Full Ownership & Valuation Dossier →
                </Link>
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Click any corridor marker or land parcel polygon on the map to inspect its spatial integrity, survey metadata, and acquisition status.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
