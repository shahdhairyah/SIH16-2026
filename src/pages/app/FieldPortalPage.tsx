import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  CloudUpload,
  Compass,
  Crosshair,
  MapPin,
  RefreshCw,
  Save,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { PWAInstallButton } from '../../components/shared/PWAInstallButton';
import {
  listOfflineInspections,
  removeOfflineInspection,
  saveOfflineInspection,
  updateOfflineInspectionStatus,
  type OfflineFieldDraft,
} from '../../lib/offlineQueue';
import { apiGet, apiPost } from '../../services/api';

interface ProjectOption {
  id: number;
  projectCode: string;
  name: string;
  stateName: string;
  districtName: string;
  centroidLat: string;
  centroidLng: string;
}

interface ParcelOption {
  id: number;
  projectId: number;
  parcelCode: string;
  villageName: string;
  surveyNumber: string;
  acquisitionStatus: string;
  centroidLat: string;
  centroidLng: string;
}

interface FieldInspectionRecord {
  id: number;
  idempotencyKey: string;
  projectId: number;
  parcelId: number | null;
  officerName: string;
  gpsLat: string;
  gpsLng: string;
  accuracyMeters: string;
  boundaryVerified: boolean;
  encroachmentObserved: boolean;
  cropStructureNotes: string;
  verificationStatus: string;
  evidenceCount: number;
  syncedFromOffline: boolean;
  inspectedAt: string;
  createdAt: string;
}

export const FieldPortalPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [queue, setQueue] = useState<OfflineFieldDraft[]>([]);
  const [activeTab, setActiveTab] = useState<'capture' | 'queue' | 'synced'>('capture');

  // Form fields
  const [projectId, setProjectId] = useState<number>(0);
  const [parcelId, setParcelId] = useState<number>(0);
  const [gpsLat, setGpsLat] = useState<string>('22.307200');
  const [gpsLng, setGpsLng] = useState<string>('73.181200');
  const [accuracyMeters, setAccuracyMeters] = useState<string>('4.5');
  const [boundaryVerified, setBoundaryVerified] = useState<boolean>(true);
  const [encroachmentObserved, setEncroachmentObserved] = useState<boolean>(false);
  const [evidenceCount, setEvidenceCount] = useState<number>(2);
  const [cropStructureNotes, setCropStructureNotes] = useState<string>('');
  const [geoBusy, setGeoBusy] = useState<boolean>(false);
  const [syncBusy, setSyncBusy] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'info' | 'error'; text: string } | null>(null);

  const { data: projectsData } = useQuery({
    queryKey: ['field-projects'],
    queryFn: () => apiGet<{ projects: ProjectOption[] }>('/api/projects'),
  });

  const { data: parcelsData } = useQuery({
    queryKey: ['field-parcels'],
    queryFn: () => apiGet<{ parcels: ParcelOption[] }>('/api/parcels'),
  });

  const { data: inspectionsData, isLoading: loadingInspections } = useQuery({
    queryKey: ['field-inspections'],
    queryFn: () => apiGet<{ inspections: FieldInspectionRecord[] }>('/api/field/inspections'),
  });

  const projects = projectsData?.projects ?? [];
  const allParcels = parcelsData?.parcels ?? [];
  const projectParcels = projectId ? allParcels.filter((p) => p.projectId === projectId) : allParcels.slice(0, 20);
  const inspections = inspectionsData?.inspections ?? [];

  useEffect(() => {
    if (projects.length > 0 && projectId === 0) {
      const first = projects[0];
      setProjectId(first.id);
      setGpsLat(Number(first.centroidLat).toFixed(6));
      setGpsLng(Number(first.centroidLng).toFixed(6));
    }
  }, [projects, projectId]);

  const refreshQueue = async () => {
    try {
      const items = await listOfflineInspections();
      setQueue(items);
    } catch {
      // IndexedDB unavailable
    }
  };

  useEffect(() => {
    refreshQueue();
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleProjectChange = (nextId: number) => {
    setProjectId(nextId);
    setParcelId(0);
    const proj = projects.find((p) => p.id === nextId);
    if (proj) {
      setGpsLat(Number(proj.centroidLat).toFixed(6));
      setGpsLng(Number(proj.centroidLng).toFixed(6));
    }
  };

  const handleParcelChange = (nextParcelId: number) => {
    setParcelId(nextParcelId);
    const pcl = allParcels.find((p) => p.id === nextParcelId);
    if (pcl) {
      setGpsLat(Number(pcl.centroidLat).toFixed(6));
      setGpsLng(Number(pcl.centroidLng).toFixed(6));
    }
  };

  const handleCaptureGps = () => {
    setFeedback(null);
    if (!navigator.geolocation) {
      setFeedback({ type: 'error', text: 'Geolocation API is not available in this browser. Enter WGS84 coordinates manually.' });
      return;
    }
    setGeoBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        // Validate India bounding box (6..37 N, 68..98 E) for demo corridor verification
        if (lat >= 6 && lat <= 37 && lng >= 68 && lng <= 98) {
          setGpsLat(lat.toFixed(6));
          setGpsLng(lng.toFixed(6));
          setAccuracyMeters((pos.coords.accuracy || 5).toFixed(1));
          setFeedback({ type: 'success', text: `GPS lock acquired (${lat.toFixed(5)}°N, ${lng.toFixed(5)}°E, ±${(pos.coords.accuracy || 5).toFixed(1)}m).` });
        } else {
          // Keep corridor coordinates if user browser is outside India while logging device fix
          setAccuracyMeters((pos.coords.accuracy || 6).toFixed(1));
          setFeedback({
            type: 'info',
            text: `Device GPS (${lat.toFixed(3)}, ${lng.toFixed(3)}) is outside Indian corridor bounds; retained selected project parcel WGS84 coordinates for validation.`,
          });
        }
        setGeoBusy(false);
      },
      () => {
        setGeoBusy(false);
        setFeedback({ type: 'info', text: 'Location permission declined or unavailable. Using selected parcel centroid coordinates.' });
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const buildDraftPayload = (): OfflineFieldDraft | null => {
    if (!projectId) {
      setFeedback({ type: 'error', text: 'Select a project corridor before recording an inspection.' });
      return null;
    }
    const latNum = Number(gpsLat);
    const lngNum = Number(gpsLng);
    if (!Number.isFinite(latNum) || latNum < 6 || latNum > 37 || !Number.isFinite(lngNum) || lngNum < 68 || lngNum > 98) {
      setFeedback({ type: 'error', text: 'Coordinates must fall within Indian geographic bounds (Lat 6–37°N, Lng 68–98°E).' });
      return null;
    }
    if (cropStructureNotes.trim().length < 5) {
      setFeedback({ type: 'error', text: 'Enter at least 5 characters describing field boundary, crop, or structure observations.' });
      return null;
    }
    const key = `FLD-${projectId}-${parcelId || 'GEN'}-${Date.now()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
    return {
      idempotencyKey: key,
      projectId,
      parcelId: parcelId || undefined,
      gpsLat: latNum,
      gpsLng: lngNum,
      accuracyMeters: Number(accuracyMeters) || 5,
      boundaryVerified,
      encroachmentObserved,
      cropStructureNotes: cropStructureNotes.trim(),
      evidenceCount: Math.max(0, Number(evidenceCount) || 0),
      inspectedAt: new Date().toISOString().slice(0, 10),
      syncStatus: 'pending',
      createdAt: new Date().toISOString(),
    };
  };

  const handleSaveOfflineDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const draft = buildDraftPayload();
    if (!draft) return;

    await saveOfflineInspection(draft);
    await refreshQueue();
    setCropStructureNotes('');
    setFeedback({
      type: 'success',
      text: `Saved offline draft ${draft.idempotencyKey} to device IndexedDB queue. Sync whenever connectivity is available.`,
    });
  };

  const handleSubmitDirectNow = async () => {
    setFeedback(null);
    const draft = buildDraftPayload();
    if (!draft) return;

    if (!isOnline) {
      await saveOfflineInspection(draft);
      await refreshQueue();
      setCropStructureNotes('');
      setFeedback({
        type: 'info',
        text: `Device is currently offline. Saved ${draft.idempotencyKey} safely into the IndexedDB offline queue.`,
      });
      return;
    }

    setSyncBusy(true);
    try {
      const res = await apiPost<{ inspection: FieldInspectionRecord; deduplicated: boolean }>(
        '/api/field/inspections/sync',
        {
          idempotencyKey: draft.idempotencyKey,
          projectId: draft.projectId,
          parcelId: draft.parcelId,
          gpsLat: draft.gpsLat,
          gpsLng: draft.gpsLng,
          accuracyMeters: draft.accuracyMeters,
          boundaryVerified: draft.boundaryVerified,
          encroachmentObserved: draft.encroachmentObserved,
          cropStructureNotes: draft.cropStructureNotes,
          evidenceCount: draft.evidenceCount,
          syncedFromOffline: false,
          inspectedAt: draft.inspectedAt,
        }
      );
      setCropStructureNotes('');
      queryClient.invalidateQueries({ queryKey: ['field-inspections'] });
      setFeedback({
        type: 'success',
        text: res.deduplicated
          ? 'Duplicate submission detected and safely deduplicated on server.'
          : `Field inspection #${res.inspection.id} synchronized to PostgreSQL and audit trail updated.`,
      });
    } catch (err) {
      await saveOfflineInspection({ ...draft, syncStatus: 'failed', lastError: err instanceof Error ? err.message : 'Network error' });
      await refreshQueue();
      setFeedback({
        type: 'error',
        text: `Upload interrupted (${err instanceof Error ? err.message : 'network error'}). Draft preserved in offline queue for retry.`,
      });
    } finally {
      setSyncBusy(false);
    }
  };

  const handleSyncQueue = async () => {
    const pendingItems = queue.filter((q) => q.syncStatus !== 'synced');
    if (pendingItems.length === 0) {
      setFeedback({ type: 'info', text: 'All queued field inspections are already synchronized.' });
      return;
    }
    if (!isOnline) {
      setFeedback({ type: 'error', text: 'Cannot synchronize while offline. Reconnect to sync queued inspections.' });
      return;
    }

    setSyncBusy(true);
    let syncedCount = 0;
    let dedupCount = 0;
    let failCount = 0;

    for (const item of pendingItems) {
      try {
        const res = await apiPost<{ deduplicated: boolean }>('/api/field/inspections/sync', {
          idempotencyKey: item.idempotencyKey,
          projectId: item.projectId,
          parcelId: item.parcelId,
          gpsLat: item.gpsLat,
          gpsLng: item.gpsLng,
          accuracyMeters: item.accuracyMeters,
          boundaryVerified: item.boundaryVerified,
          encroachmentObserved: item.encroachmentObserved,
          cropStructureNotes: item.cropStructureNotes,
          evidenceCount: item.evidenceCount,
          syncedFromOffline: true,
          inspectedAt: item.inspectedAt,
        });
        await updateOfflineInspectionStatus(item.idempotencyKey, 'synced');
        syncedCount += 1;
        if (res.deduplicated) dedupCount += 1;
      } catch (err) {
        await updateOfflineInspectionStatus(
          item.idempotencyKey,
          'failed',
          err instanceof Error ? err.message : 'Sync failed'
        );
        failCount += 1;
      }
    }

    await refreshQueue();
    queryClient.invalidateQueries({ queryKey: ['field-inspections'] });
    setSyncBusy(false);
    setFeedback({
      type: failCount > 0 ? 'error' : 'success',
      text: `Sync complete: ${syncedCount} uploaded (${dedupCount} deduplicated), ${failCount} failed.`,
    });
  };

  const handleDeleteDraft = async (key: string) => {
    await removeOfflineInspection(key);
    await refreshQueue();
  };

  const pendingCount = queue.filter((q) => q.syncStatus !== 'synced').length;

  return (
    <div className="space-y-6">
      {/* Grounded Mobile-First Header */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] overflow-hidden">
        <div className="grid lg:grid-cols-12">
          <div className="lg:col-span-8 p-6 flex flex-col justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-[#0F766E] dark:text-emerald-400 font-semibold">
                  {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5 text-amber-500" />}
                  {isOnline ? 'Connected · Live Sync Ready' : 'Offline Mode · IndexedDB Queue Active'}
                </span>
                <span>·</span>
                <span>Idempotent Retry Safe</span>
                <span>·</span>
                <span className="tabular-nums">{pendingCount} Pending Drafts</span>
              </div>
              <h1 className="mt-2 font-display text-2xl font-bold text-[#071C35] dark:text-white">
                Field Verification Mobile PWA
              </h1>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
                Capture geo-tagged parcel boundary inspections, crop and structure inventories, and encroachment checks in
                low-connectivity rural zones. Records persist locally in IndexedDB and synchronize idempotently.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <PWAInstallButton variant="full" />
              <button
                type="button"
                onClick={handleSyncQueue}
                disabled={syncBusy || pendingCount === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-[#071C35] dark:bg-[#123B65] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0D2B4E] disabled:opacity-50 whitespace-nowrap"
              >
                <CloudUpload className="h-4 w-4" />
                {syncBusy ? 'Syncing Queue...' : `Sync Pending Queue (${pendingCount})`}
              </button>
            </div>
          </div>
          <div className="lg:col-span-4 relative min-h-[180px] bg-slate-900">
            <img
              src="/src/assets/images/field_survey_team_1796930478551.jpg"
              alt="Field survey verification team inspecting land parcel boundaries"
              className="h-full w-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#071C35]/90 via-[#071C35]/20 to-transparent flex items-end p-4">
              <div className="text-xs text-slate-200">
                <p className="font-semibold text-white">Joint Measurement Survey (JMS) Companion</p>
                <p className="text-slate-300">WGS84 Geo-Tagging · Offline IndexedDB Vault</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
              : feedback.type === 'error'
              ? 'border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 text-red-900 dark:text-red-200'
              : 'border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200'
          }`}
        >
          {feedback.type === 'error' ? <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" /> : <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Segmented Navigation for Touch Ergonomics */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'capture', label: 'New Field Inspection', icon: <Compass className="h-4 w-4" /> },
          { id: 'queue', label: `Offline Draft Queue (${queue.length})`, icon: <CloudOff className="h-4 w-4" /> },
          { id: 'synced', label: `Verified Server Records (${inspections.length})`, icon: <CheckCircle2 className="h-4 w-4" /> },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as typeof activeTab)}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-[#071C35] text-white dark:bg-[#123B65]'
                : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0B172A] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Field Capture Form */}
      {activeTab === 'capture' && (
        <form
          onSubmit={handleSaveOfflineDraft}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] p-6 space-y-5"
        >
          <div className="grid md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Project Corridor
              </label>
              <select
                value={projectId}
                onChange={(e) => handleProjectChange(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2.5 text-sm"
                required
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.projectCode} — {p.name} ({p.stateName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                Land Parcel (Optional Survey Link)
              </label>
              <select
                value={parcelId}
                onChange={(e) => handleParcelChange(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3 py-2.5 text-sm"
              >
                <option value={0}>General Corridor Check (No Specific Parcel)</option>
                {projectParcels.map((pcl) => (
                  <option key={pcl.id} value={pcl.id}>
                    {pcl.parcelCode} · Survey {pcl.surveyNumber} · {pcl.villageName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* GPS Capture Strip */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#071C35] dark:text-white">
                <MapPin className="h-4 w-4 text-[#0F766E]" />
                <span>WGS84 GPS Geo-Tag Coordinates</span>
              </div>
              <button
                type="button"
                onClick={handleCaptureGps}
                disabled={geoBusy}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0B172A] px-3 py-1.5 text-xs font-semibold text-[#071C35] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                <Crosshair className="h-3.5 w-3.5" />
                {geoBusy ? 'Acquiring GPS...' : 'Capture Device GPS'}
              </button>
            </div>
            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Latitude (°N)</label>
                <input
                  type="number"
                  step="0.000001"
                  value={gpsLat}
                  onChange={(e) => setGpsLat(e.target.value)}
                  className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0A1628] px-3 py-2 text-sm font-mono tabular-nums"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">Longitude (°E)</label>
                <input
                  type="number"
                  step="0.000001"
                  value={gpsLng}
                  onChange={(e) => setGpsLng(e.target.value)}
                  className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0A1628] px-3 py-2 text-sm font-mono tabular-nums"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">GPS Accuracy (±m)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  value={accuracyMeters}
                  onChange={(e) => setAccuracyMeters(e.target.value)}
                  className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0A1628] px-3 py-2 text-sm font-mono tabular-nums"
                />
              </div>
            </div>
          </div>

          {/* Checklist & Evidence */}
          <div className="grid sm:grid-cols-3 gap-4">
            <label className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={boundaryVerified}
                onChange={(e) => setBoundaryVerified(e.target.checked)}
                className="h-4 w-4 rounded accent-[#0F766E]"
              />
              <span className="text-sm font-medium">Boundary Stones & Cadastral Line Verified</span>
            </label>
            <label className="flex items-center gap-3 rounded-lg border border-slate-200 dark:border-slate-700 p-3.5 cursor-pointer">
              <input
                type="checkbox"
                checked={encroachmentObserved}
                onChange={(e) => setEncroachmentObserved(e.target.checked)}
                className="h-4 w-4 rounded accent-amber-600"
              />
              <span className="text-sm font-medium">Encroachment / Unmapped Structure Flag</span>
            </label>
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 p-3">
              <label className="block text-[11px] font-medium text-slate-500 mb-1">Geo-Tagged Photos / Evidence Count</label>
              <input
                type="number"
                min={0}
                max={50}
                value={evidenceCount}
                onChange={(e) => setEvidenceCount(Number(e.target.value))}
                className="w-full rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-2.5 py-1 text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
              Standing Crops, Borewells, Structures & Field Remarks
            </label>
            <textarea
              rows={3}
              value={cropStructureNotes}
              onChange={(e) => setCropStructureNotes(e.target.value)}
              placeholder="e.g., Northern boundary pillar intact; 1 brick pump-house and seasonal cotton crop recorded with landowner witness signature."
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0D1B2E] px-3.5 py-2.5 text-sm"
              required
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleSubmitDirectNow}
              disabled={syncBusy}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F766E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0D625B] disabled:opacity-50 whitespace-nowrap"
            >
              <CloudUpload className="h-4 w-4" />
              {syncBusy ? 'Uploading...' : 'Submit & Sync Now'}
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-[#0D1B2E] px-5 py-2.5 text-sm font-semibold text-[#071C35] dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Save className="h-4 w-4" />
              Save to Offline Queue (IndexedDB)
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Offline Queue */}
      {activeTab === 'queue' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">
                Local IndexedDB Inspection Queue
              </h2>
              <p className="text-xs text-slate-500">
                Each draft carries a unique idempotency key so retries never create duplicate server records.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSyncQueue}
              disabled={syncBusy || pendingCount === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-[#071C35] dark:bg-[#123B65] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncBusy ? 'animate-spin' : ''}`} />
              Sync {pendingCount} Pending
            </button>
          </div>
          {queue.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No local offline drafts stored. Use "Save to Offline Queue (IndexedDB)" when working without network coverage.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {queue.map((item) => (
                <div key={item.idempotencyKey} className="p-4 flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#071C35] dark:text-white">{item.idempotencyKey}</span>
                      <span
                        className={`font-semibold uppercase ${
                          item.syncStatus === 'synced'
                            ? 'text-emerald-600'
                            : item.syncStatus === 'failed'
                            ? 'text-red-600'
                            : 'text-amber-600'
                        }`}
                      >
                        {item.syncStatus}
                      </span>
                      <span className="text-slate-400 font-mono tabular-nums">
                        {item.gpsLat.toFixed(5)}°N, {item.gpsLng.toFixed(5)}°E (±{item.accuracyMeters}m)
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{item.cropStructureNotes}</p>
                    {item.lastError && <p className="text-xs text-red-600">{item.lastError}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteDraft(item.idempotencyKey)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-400 hover:text-red-600"
                    title="Remove local draft"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Synced Server Records */}
      {activeTab === 'synced' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0B172A] overflow-hidden">
          <div className="border-b border-slate-200 dark:border-slate-800 px-5 py-4">
            <h2 className="font-display text-base font-bold text-[#071C35] dark:text-white">
              Synchronized Field Verification Logs
            </h2>
          </div>
          {loadingInspections ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading field verification records...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0D1B2E] text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Date & Officer</th>
                    <th className="px-4 py-3">GPS Coordinates</th>
                    <th className="px-4 py-3">Boundary / Encroachment</th>
                    <th className="px-4 py-3">Field Observations</th>
                    <th className="px-4 py-3 text-right">Sync Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {inspections.map((insp) => (
                    <tr key={insp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 align-top">
                        <p className="font-semibold text-[#071C35] dark:text-white">{insp.officerName}</p>
                        <p className="text-xs text-slate-500 tabular-nums">{insp.inspectedAt}</p>
                      </td>
                      <td className="px-4 py-3 align-top font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">
                        {Number(insp.gpsLat).toFixed(5)}°N, {Number(insp.gpsLng).toFixed(5)}°E
                        <div className="text-slate-400">±{insp.accuracyMeters}m · {insp.evidenceCount} files</div>
                      </td>
                      <td className="px-4 py-3 align-top text-xs">
                        <p className={insp.boundaryVerified ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-600 font-semibold'}>
                          {insp.boundaryVerified ? 'Boundary Verified' : 'Boundary Pending'}
                        </p>
                        <p className={insp.encroachmentObserved ? 'text-red-600 font-medium' : 'text-slate-500'}>
                          {insp.encroachmentObserved ? 'Encroachment Flagged' : 'Clear of Encroachment'}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-top text-xs text-slate-600 dark:text-slate-300 max-w-sm">
                        {insp.cropStructureNotes}
                      </td>
                      <td className="px-4 py-3 align-top text-right text-xs font-medium text-slate-500">
                        {insp.syncedFromOffline ? 'Offline PWA Sync' : 'Direct Online'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
