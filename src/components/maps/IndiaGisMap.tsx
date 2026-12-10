import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import * as turf from '@turf/turf';
import { Crosshair, Layers, Pencil, Ruler, Trash2, Upload } from 'lucide-react';

export interface MapProjectItem {
  id: number;
  projectCode: string;
  name: string;
  category: string;
  stateName: string;
  districtName: string;
  status: string;
  currentStage: string;
  proposedAreaHa: number | string;
  acquiredAreaHa: number | string;
  centroidLat: number | string;
  centroidLng: number | string;
  boundaryGeoJson?: any;
}

export interface MapParcelItem {
  id: number;
  parcelCode: string;
  projectId: number;
  villageName: string;
  districtName: string;
  surveyNumber: string;
  subdivisionNumber: string;
  proposedAreaHa: number | string;
  verifiedAreaHa: number | string;
  landClassification: string;
  acquisitionStatus: string;
  compensationStatus: string;
  possessionStatus: string;
  centroidLat: number | string;
  centroidLng: number | string;
  geometryGeoJson?: any;
  hasOverlapFlag?: boolean;
  duplicateFlag?: boolean;
}

interface DrawnResult {
  geometry: any;
  areaHa: number;
  perimeterKm: number;
  overlapCount: number;
  isValid: boolean;
  centroid: [number, number];
}

interface IndiaGisMapProps {
  projects: MapProjectItem[];
  parcels?: MapParcelItem[];
  heightClass?: string;
  enableTools?: boolean;
  selectedProjectId?: number | null;
  onSelectParcel?: (parcel: MapParcelItem) => void;
  onSelectProject?: (project: MapProjectItem) => void;
  onPolygonDrawn?: (result: DrawnResult) => void;
}

const PARCEL_COLORS: Record<string, string> = {
  proposed: '#64748B',
  notified: '#F59E0B',
  surveyed: '#0284C7',
  awarded: '#7C3AED',
  acquired: '#10B981',
  possession_taken: '#059669',
};

export const IndiaGisMap: React.FC<IndiaGisMapProps> = ({
  projects,
  parcels = [],
  heightClass = 'h-[540px]',
  enableTools = false,
  selectedProjectId = null,
  onSelectParcel,
  onSelectProject,
  onPolygonDrawn,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const projectLayerRef = useRef<L.LayerGroup | null>(null);
  const parcelLayerRef = useRef<L.LayerGroup | null>(null);
  const drawLayerRef = useRef<L.LayerGroup | null>(null);

  const [basemap, setBasemap] = useState<'osm' | 'satellite' | 'topo'>('osm');
  const [showProjects, setShowProjects] = useState(true);
  const [showParcels, setShowParcels] = useState(true);
  const [onlyOverlaps, setOnlyOverlaps] = useState(false);
  const [toolMode, setToolMode] = useState<'pan' | 'draw' | 'measure'>('pan');
  const [drawPoints, setDrawPoints] = useState<Array<[number, number]>>([]);
  const [measurementText, setMeasurementText] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  // Initialize Leaflet map
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [21.7, 78.5],
      zoom: 5,
      zoomControl: true,
    });

    projectLayerRef.current = L.layerGroup().addTo(map);
    parcelLayerRef.current = L.layerGroup().addTo(map);
    drawLayerRef.current = L.layerGroup().addTo(map);

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Switch basemap tiles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const tileConfig =
      basemap === 'satellite'
        ? {
            url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
            attribution: 'Tiles &copy; Esri World Imagery',
          }
        : basemap === 'topo'
          ? {
              url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
              attribution: '&copy; OpenStreetMap &copy; CARTO',
            }
          : {
              url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
              attribution: '&copy; OpenStreetMap contributors',
            };

    tileLayerRef.current = L.tileLayer(tileConfig.url, {
      attribution: tileConfig.attribution,
      maxZoom: 19,
    }).addTo(map);
  }, [basemap]);

  // Render projects & parcels layers
  useEffect(() => {
    const map = mapRef.current;
    const pGroup = projectLayerRef.current;
    const parcelGroup = parcelLayerRef.current;
    if (!map || !pGroup || !parcelGroup) return;

    pGroup.clearLayers();
    parcelGroup.clearLayers();

    if (showProjects) {
      for (const proj of projects) {
        const lat = Number(proj.centroidLat);
        const lng = Number(proj.centroidLng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

        const color = proj.status === 'delayed' ? '#DC2626' : proj.status === 'completed' ? '#059669' : '#123B65';

        if (proj.boundaryGeoJson?.type === 'Polygon') {
          const poly = L.geoJSON(proj.boundaryGeoJson, {
            style: {
              color,
              weight: selectedProjectId === proj.id ? 3 : 2,
              fillOpacity: 0.14,
              dashArray: proj.status === 'delayed' ? '6 4' : undefined,
            },
          });
          poly.bindPopup(
            `<div class="text-xs space-y-1">
              <div class="font-semibold text-[#071C35]">${proj.name}</div>
              <div class="text-slate-600">${proj.projectCode} · ${proj.districtName}, ${proj.stateName}</div>
              <div>Stage: <strong>${proj.currentStage.replace(/_/g, ' ')}</strong></div>
              <div>Acquired: <strong>${proj.acquiredAreaHa} / ${proj.proposedAreaHa} ha</strong></div>
            </div>`
          );
          poly.on('click', () => onSelectProject?.(proj));
          poly.addTo(pGroup);
        }

        const marker = L.circleMarker([lat, lng], {
          radius: selectedProjectId === proj.id ? 9 : 7,
          color: '#FFFFFF',
          weight: 2,
          fillColor: color,
          fillOpacity: 0.95,
        });
        marker.bindTooltip(`${proj.projectCode} (${proj.stateName})`, { direction: 'top' });
        marker.on('click', () => {
          onSelectProject?.(proj);
          map.flyTo([lat, lng], 11, { duration: 0.8 });
        });
        marker.addTo(pGroup);
      }
    }

    if (showParcels && parcels.length > 0) {
      const visibleParcels = onlyOverlaps
        ? parcels.filter((p) => p.hasOverlapFlag || p.duplicateFlag)
        : parcels;

      for (const pcl of visibleParcels) {
        const geom = pcl.geometryGeoJson;
        if (!geom || geom.type !== 'Polygon') continue;
        const isFlagged = pcl.hasOverlapFlag || pcl.duplicateFlag;
        const fillColor = isFlagged ? '#DC2626' : PARCEL_COLORS[pcl.acquisitionStatus] ?? '#123B65';

        const layer = L.geoJSON(geom, {
          style: {
            color: isFlagged ? '#991B1B' : '#071C35',
            weight: isFlagged ? 2.5 : 1.2,
            fillColor,
            fillOpacity: isFlagged ? 0.55 : 0.4,
          },
        });

        layer.bindPopup(
          `<div class="text-xs space-y-1">
            <div class="font-semibold text-[#071C35]">${pcl.parcelCode} · Survey ${pcl.surveyNumber}/${pcl.subdivisionNumber}</div>
            <div class="text-slate-600">${pcl.villageName}, ${pcl.districtName}</div>
            <div>Area: <strong>${pcl.verifiedAreaHa} ha</strong> (${pcl.landClassification})</div>
            <div>Status: <strong>${pcl.acquisitionStatus.replace(/_/g, ' ')}</strong></div>
            ${isFlagged ? '<div class="text-red-600 font-semibold">Spatial Flag: Overlap / Duplicate Verification Needed</div>' : ''}
          </div>`
        );
        layer.on('click', () => onSelectParcel?.(pcl));
        layer.addTo(parcelGroup);
      }
    }
  }, [projects, parcels, showProjects, showParcels, onlyOverlaps, selectedProjectId, onSelectParcel, onSelectProject]);

  // Focus selected project smoothly
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedProjectId) return;
    const found = projects.find((p) => p.id === selectedProjectId);
    if (found) {
      map.flyTo([Number(found.centroidLat), Number(found.centroidLng)], 12, { duration: 0.7 });
    }
  }, [selectedProjectId, projects]);

  // Handle interactive draw / measure clicks
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      if (toolMode === 'pan') return;
      setDrawPoints((prev) => [...prev, [e.latlng.lat, e.latlng.lng]]);
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [toolMode]);

  // Render active drawing or distance measurement via Turf.js
  useEffect(() => {
    const group = drawLayerRef.current;
    if (!group) return;
    group.clearLayers();

    if (drawPoints.length === 0) {
      setMeasurementText(null);
      return;
    }

    for (const pt of drawPoints) {
      L.circleMarker(pt, { radius: 5, color: '#071C35', fillColor: '#F59E0B', fillOpacity: 1, weight: 2 }).addTo(group);
    }

    if (toolMode === 'measure' && drawPoints.length >= 2) {
      L.polyline(drawPoints, { color: '#F59E0B', weight: 3, dashArray: '6 4' }).addTo(group);
      const line = turf.lineString(drawPoints.map(([lat, lng]) => [lng, lat]));
      const km = turf.length(line, { units: 'kilometers' });
      setMeasurementText(`Geodesic Distance: ${km.toFixed(3)} km (${(km * 1000).toFixed(0)} m)`);
    } else if (toolMode === 'draw' && drawPoints.length >= 3) {
      L.polygon(drawPoints, { color: '#059669', weight: 2.5, fillOpacity: 0.25 }).addTo(group);
      const ring = [...drawPoints.map(([lat, lng]) => [lng, lat]), [drawPoints[0][1], drawPoints[0][0]]];
      try {
        const poly = turf.polygon([ring]);
        const kinks = turf.kinks(poly);
        const areaHa = turf.area(poly) / 10000;
        const perimeterKm = turf.length(turf.polygonToLine(poly) as any, { units: 'kilometers' });
        let overlapCount = 0;
        for (const pcl of parcels) {
          if (pcl.geometryGeoJson?.type === 'Polygon') {
            try {
              if (turf.booleanIntersects(poly, turf.polygon(pcl.geometryGeoJson.coordinates))) {
                overlapCount += 1;
              }
            } catch {
              // ignore invalid comparison
            }
          }
        }
        const center = turf.centroid(poly).geometry.coordinates;
        const isValid = kinks.features.length === 0;
        setMeasurementText(
          `Polygon Area: ${areaHa.toFixed(3)} ha · Perimeter: ${perimeterKm.toFixed(2)} km · Overlaps: ${overlapCount}${!isValid ? ' (Self-intersecting!)' : ''}`
        );
        onPolygonDrawn?.({
          geometry: poly.geometry,
          areaHa: Number(areaHa.toFixed(4)),
          perimeterKm: Number(perimeterKm.toFixed(3)),
          overlapCount,
          isValid,
          centroid: [center[1], center[0]],
        });
      } catch {
        setMeasurementText('Unable to compute polygon geometry — adjust vertices.');
      }
    }
  }, [drawPoints, toolMode, parcels, onPolygonDrawn]);

  const handleLocateMe = () => {
    if (!navigator.geolocation || !mapRef.current) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        mapRef.current?.flyTo([pos.coords.latitude, pos.coords.longitude], 14, { duration: 0.9 });
      },
      () => {
        setMeasurementText('Location permission was declined or unavailable.');
      }
    );
  };

  const handleGeoJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (file.name.endsWith('.geojson') || file.name.endsWith('.json')) {
        const parsed = JSON.parse(text);
        const geom =
          parsed.type === 'FeatureCollection'
            ? parsed.features?.[0]?.geometry
            : parsed.type === 'Feature'
              ? parsed.geometry
              : parsed;
        if (geom?.type === 'Polygon' && Array.isArray(geom.coordinates?.[0])) {
          const pts: Array<[number, number]> = geom.coordinates[0]
            .slice(0, -1)
            .map(([lng, lat]: [number, number]) => [lat, lng]);
          setToolMode('draw');
          setDrawPoints(pts);
          mapRef.current?.flyTo(pts[0], 13);
        } else {
          setImportError('GeoJSON file must contain a valid Polygon geometry.');
        }
      } else if (file.name.endsWith('.csv')) {
        const lines = text
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter(Boolean);
        const pts: Array<[number, number]> = [];
        for (const line of lines) {
          const [latStr, lngStr] = line.split(',');
          const lat = Number(latStr);
          const lng = Number(lngStr);
          if (Number.isFinite(lat) && Number.isFinite(lng)) pts.push([lat, lng]);
        }
        if (pts.length >= 3) {
          setToolMode('draw');
          setDrawPoints(pts);
          mapRef.current?.flyTo(pts[0], 13);
        } else {
          setImportError('CSV must include at least 3 rows of lat,lng coordinates.');
        }
      } else {
        setImportError('Supported coordinate formats: .geojson, .json, or .csv (lat,lng).');
      }
    } catch {
      setImportError('Could not parse uploaded spatial file.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-2.5">
      {/* GIS Control Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2E] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 mr-1">
            <Layers className="h-3.5 w-3.5" /> Basemap:
          </span>
          {(['osm', 'satellite', 'topo'] as const).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setBasemap(b)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                basemap === b
                  ? 'bg-[#071C35] text-white dark:bg-[#123B65]'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {b === 'osm' ? 'OpenStreetMap' : b === 'satellite' ? 'Satellite' : 'Light Topo'}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="inline-flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={showProjects} onChange={(e) => setShowProjects(e.target.checked)} />
            <span>Corridors</span>
          </label>
          {parcels.length > 0 && (
            <>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={showParcels} onChange={(e) => setShowParcels(e.target.checked)} />
                <span>Parcels ({parcels.length})</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-red-700 dark:text-red-400">
                <input type="checkbox" checked={onlyOverlaps} onChange={(e) => setOnlyOverlaps(e.target.checked)} />
                <span>Overlaps Only</span>
              </label>
            </>
          )}

          {enableTools && (
            <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-700 pl-2">
              <button
                type="button"
                onClick={() => {
                  setToolMode(toolMode === 'draw' ? 'pan' : 'draw');
                  setDrawPoints([]);
                }}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium whitespace-nowrap ${
                  toolMode === 'draw' ? 'bg-emerald-600 text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Pencil className="h-3.5 w-3.5" /> Draw Parcel
              </button>
              <button
                type="button"
                onClick={() => {
                  setToolMode(toolMode === 'measure' ? 'pan' : 'measure');
                  setDrawPoints([]);
                }}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium whitespace-nowrap ${
                  toolMode === 'measure' ? 'bg-amber-600 text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Ruler className="h-3.5 w-3.5" /> Measure
              </button>
              <label className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap">
                <Upload className="h-3.5 w-3.5" /> Import GeoJSON/CSV
                <input type="file" accept=".geojson,.json,.csv" onChange={handleGeoJsonUpload} className="hidden" />
              </label>
              {drawPoints.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDrawPoints([])}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleLocateMe}
            title="Center on my location"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2 py-1 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Crosshair className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {measurementText && (
        <div className="rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 px-3 py-2 text-xs font-mono text-emerald-900 dark:text-emerald-200">
          {measurementText}
        </div>
      )}
      {importError && (
        <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
          {importError}
        </div>
      )}

      {/* Map Canvas */}
      <div className={`relative w-full ${heightClass} overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800`}>
        <div ref={mapContainerRef} className="h-full w-full" />
      </div>

      {/* Quiet Map Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-medium text-[#071C35] dark:text-slate-200">Parcel Status Legend:</span>
          {Object.entries(PARCEL_COLORS).map(([k, hex]) => (
            <span key={k} className="inline-flex items-center gap-1.5 capitalize">
              <span className="h-2.5 w-2.5 rounded-xs" style={{ backgroundColor: hex }} />
              {k.replace(/_/g, ' ')}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400">
            <span className="h-2.5 w-2.5 rounded-xs bg-red-600" />
            Overlap / Flagged
          </span>
        </div>
        <span>WGS84 Geodesic Validation (Turf.js) · Synthetic Cadastral Demonstration Boundaries</span>
      </div>
    </div>
  );
};
