import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Crosshair,
  Download,
  Upload,
  ExternalLink,
  Layers,
  MapPin,
  Search,
  Trash2,
  X,
  Circle,
  Navigation,
} from 'lucide-react';
import { useSygma } from '../context/SygmaContext';
import {
  downloadKml,
  downloadKmz,
  getGoogleEarthUrl,
  getGoogleMapsDirectionsUrl,
  getGoogleMapsUrl,
  parseKmlOrKmz,
} from '../lib/kmlUtils';
import {
  TEAM_STATUS_META,
  TacticalMarkerType,
  Team,
  TeamOperationalStatus,
  ZoneType,
} from '../types/sygma';

const MARKER_META: Record<TacticalMarkerType, { label: string; color: string; code: string }> = {
  COMANDO: { label: 'Posto de Comando', color: '#F59E0B', code: 'PC' },
  ACESSO: { label: 'Acesso / Entrada', color: '#22C55E', code: 'IN' },
  SAIDA: { label: 'Saída de Emergência', color: '#10B981', code: 'EX' },
  CONCENTRACAO: { label: 'Concentração', color: '#38BDF8', code: 'CO' },
  VIATURA: { label: 'Viatura', color: '#EF4444', code: 'VT' },
  HIDRANTE: { label: 'Hidrante', color: '#0EA5E9', code: 'HD' },
  ABASTECIMENTO: { label: 'Abastecimento', color: '#0284C7', code: 'AB' },
  TRIAGEM: { label: 'Área de Triagem', color: '#A855F7', code: 'TR' },
  RESGATE: { label: 'Ponto de Resgate', color: '#14B8A6', code: 'RG' },
  RISCO: { label: 'Zona de Risco', color: '#F97316', code: 'RS' },
  VITIMA: { label: 'Vítima', color: '#EC4899', code: 'VM' },
  FOCO_INCENDIO: { label: 'Foco de Incêndio', color: '#DC2626', code: 'FI' },
  EQUIPAMENTO: { label: 'Equipamento', color: '#64748B', code: 'EQ' },
  ANCORAGEM: { label: 'Ancoragem', color: '#EAB308', code: 'AN' },
  ESCADA: { label: 'Escada', color: '#94A3B8', code: 'ES' },
  INTERDITADA: { label: 'Área Interditada', color: '#B91C1C', code: 'XX' },
};

const ZONE_META: Record<ZoneType, { label: string; color: string; defaultRadius: number }> = {
  QUENTE: { label: 'Zona Quente', color: '#DC2626', defaultRadius: 35 },
  MORNA: { label: 'Zona Morna', color: '#F59E0B', defaultRadius: 75 },
  FRIA: { label: 'Zona Fria', color: '#16A34A', defaultRadius: 130 },
  PERIMETRO: { label: 'Perímetro Segurança', color: '#38BDF8', defaultRadius: 200 },
};

type MapLayerMode = 'street' | 'satellite' | 'hybrid';

export const TacticalMapView: React.FC = () => {
  const {
    activeIncident,
    teams,
    markers,
    zones,
    saveTeam,
    saveMarker,
    deleteMarker,
    saveZone,
    deleteZone,
    logEvent,
  } = useSygma();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const baseLayerRef = useRef<L.Layer | null>(null);
  const labelLayerRef = useRef<L.Layer | null>(null);
  const overlaysRef = useRef<L.LayerGroup | null>(null);

  const [layerMode, setLayerMode] = useState<MapLayerMode>('satellite');
  const [toolMode, setToolMode] = useState<'select' | 'marker' | 'zone'>('select');
  const [newMarkerType, setNewMarkerType] = useState<TacticalMarkerType>('VIATURA');
  const [newZoneType, setNewZoneType] = useState<ZoneType>('QUENTE');
  const [newZoneRadius, setNewZoneRadius] = useState(35);
  const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [manualLat, setManualLat] = useState(activeIncident ? String(activeIncident.lat) : '-23.550520');
  const [manualLng, setManualLng] = useState(activeIncident ? String(activeIncident.lng) : '-46.633308');
  const [notice, setNotice] = useState<string | null>(null);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 4000);
  };

  // Init Leaflet map
  useEffect(() => {
    if (!containerRef.current || !activeIncident || mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [activeIncident.lat, activeIncident.lng],
      zoom: 17,
      zoomControl: true,
    });
    overlaysRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [activeIncident?.id]);

  // Swap base tiles (street / satellite / hybrid)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (baseLayerRef.current) map.removeLayer(baseLayerRef.current);
    if (labelLayerRef.current) map.removeLayer(labelLayerRef.current);

    if (layerMode === 'street') {
      baseLayerRef.current = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 20,
        attribution: '© OpenStreetMap',
      }).addTo(map);
      labelLayerRef.current = null;
    } else if (layerMode === 'satellite') {
      baseLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 20, attribution: '© Esri World Imagery' }
      ).addTo(map);
      labelLayerRef.current = null;
    } else {
      baseLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 20, attribution: '© Esri World Imagery' }
      ).addTo(map);
      labelLayerRef.current = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}',
        { maxZoom: 20, opacity: 0.85 }
      ).addTo(map);
    }
  }, [layerMode]);

  // Click handler for adding markers or zones
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !activeIncident) return;
    const onClick = async (e: L.LeafletMouseEvent) => {
      if (toolMode === 'marker') {
        const meta = MARKER_META[newMarkerType];
        await saveMarker({
          type: newMarkerType,
          label: `${meta.label}`,
          notes: `Marcado em ${new Date().toLocaleTimeString('pt-BR', { hour12: false })}`,
          lat: e.latlng.lat,
          lng: e.latlng.lng,
          color: meta.color,
          source: 'MANUAL',
          createdAt: new Date().toISOString(),
        });
        await logEvent(
          'POSICAO',
          `Marcador [${meta.label}] posicionado em ${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}.`
        );
        setToolMode('select');
        flashNotice(`Marcador "${meta.label}" adicionado ao mapa.`);
      } else if (toolMode === 'zone') {
        const zmeta = ZONE_META[newZoneType];
        await saveZone({
          type: newZoneType,
          label: zmeta.label,
          lat: e.latlng.lat,
          lng: e.latlng.lng,
          radiusMeters: Number(newZoneRadius) || zmeta.defaultRadius,
          color: zmeta.color,
        });
        await logEvent(
          'POSICAO',
          `${zmeta.label} (${newZoneRadius}m) delimitada no mapa.`
        );
        setToolMode('select');
        flashNotice(`${zmeta.label} criada (${newZoneRadius} m).`);
      }
    };
    map.on('click', onClick);
    return () => {
      map.off('click', onClick);
    };
  }, [toolMode, newMarkerType, newZoneType, newZoneRadius, activeIncident, saveMarker, saveZone, logEvent]);

  // Render overlays: central incident, zones, markers, draggable team PINs, paths
  useEffect(() => {
    const group = overlaysRef.current;
    if (!group || !activeIncident) return;
    group.clearLayers();

    // Central incident beacon
    const pcIcon = L.divIcon({
      className: 'sygma-pin-wrapper',
      html: `<div style="display:flex;flex-direction:column;align-items:center;">
        <div style="background:#F59E0B;color:#0F172A;font-weight:800;font-size:10px;padding:3px 6px;border-radius:4px;border:2px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.6);white-space:nowrap;">PC · ${activeIncident.number}</div>
        <div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:7px solid #F59E0B;"></div>
      </div>`,
      iconSize: [100, 32],
      iconAnchor: [50, 32],
    });
    L.marker([activeIncident.lat, activeIncident.lng], { icon: pcIcon }).addTo(group);

    // Safety Zones
    for (const z of zones) {
      const circle = L.circle([z.lat, z.lng], {
        radius: z.radiusMeters,
        color: z.color,
        fillColor: z.color,
        fillOpacity: z.type === 'QUENTE' ? 0.25 : 0.14,
        weight: 2,
        dashArray: z.type === 'PERIMETRO' ? '6 6' : undefined,
      }).addTo(group);
      circle.bindTooltip(`${z.label} (${z.radiusMeters} m)`);
    }

    // Tactical Markers
    for (const m of markers) {
      const meta = MARKER_META[m.type] || { code: 'PT', label: m.type, color: m.color };
      const icon = L.divIcon({
        className: 'sygma-pin-wrapper',
        html: `<div style="width:26px;height:26px;border-radius:6px;background:${m.color};border:2px solid #fff;color:#fff;font-weight:700;font-size:9px;display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(0,0,0,0.6);">${meta.code}</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });
      const mk = L.marker([m.lat, m.lng], { icon }).addTo(group);
      mk.bindPopup(
        `<div style="min-width:160px;">
          <div style="font-weight:700;font-size:12px;">${m.label}</div>
          <div style="font-size:11px;color:#94A3B8;margin-top:2px;">${m.lat.toFixed(6)}, ${m.lng.toFixed(6)}</div>
          <div style="font-size:10px;color:#CBD5E1;margin-top:4px;">${m.notes || ''} (${m.source})</div>
        </div>`
      );
    }

    // Team path histories & Draggable Team PINs
    for (const t of teams) {
      if (t.pathHistory && t.pathHistory.length > 0) {
        const pts: L.LatLngExpression[] = [
          ...t.pathHistory.map((p) => [p.lat, p.lng] as L.LatLngExpression),
          [t.lat, t.lng],
        ];
        L.polyline(pts, { color: t.color, weight: 2.5, dashArray: '4 4', opacity: 0.85 }).addTo(group);
      }

      const isEmergency = t.status === 'EM_EMERGENCIA';
      const icon = L.divIcon({
        className: 'sygma-pin-wrapper',
        html: `<div style="display:flex;flex-direction:column;align-items:center;cursor:grab;">
          <div style="width:36px;height:36px;border-radius:9999px;background:${t.color};border:3px solid ${isEmergency ? '#FCA5A5' : '#FFFFFF'};color:#FFFFFF;font-weight:800;font-size:11px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 14px rgba(0,0,0,0.75);${isEmergency ? 'animation:pass-flash 1s infinite;' : ''}">${t.name.slice(0, 2)}</div>
          <div style="background:#0F172A;color:#F8FAFC;font-size:10px;font-weight:700;padding:1px 5px;border-radius:3px;border:1px solid #334155;margin-top:2px;white-space:nowrap;">${t.name} (${t.members.length})</div>
        </div>`,
        iconSize: [64, 54],
        iconAnchor: [32, 22],
      });

      const pin = L.marker([t.lat, t.lng], { icon, draggable: true }).addTo(group);
      pin.on('click', () => setSelectedTeam(t));
      pin.on('dragend', async (ev) => {
        const pos = (ev.target as L.Marker).getLatLng();
        const nowStr = new Date().toLocaleTimeString('pt-BR', { hour12: false });
        const nextHistory = [
          ...(t.pathHistory || []).slice(-18),
          { lat: t.lat, lng: t.lng, at: t.lastPositionAt || nowStr },
        ];
        await saveTeam({
          ...t,
          lat: pos.lat,
          lng: pos.lng,
          locationSource: 'MANUAL',
          lastPositionAt: nowStr,
          pathHistory: nextHistory,
        });
        await logEvent(
          'POSICAO',
          `Equipe ${t.name} reposicionada manualmente para ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)}.`
        );
        flashNotice(`PIN ${t.name} movido e posição anterior arquivada.`);
      });
    }
  }, [activeIncident, teams, markers, zones, saveTeam, logEvent]);

  if (!activeIncident) {
    return (
      <div className="p-8 text-center text-slate-400">
        Selecione ou abra uma ocorrência para visualizar o mapa georreferenciado.
      </div>
    );
  }

  const handleCenterGps = () => {
    if (!navigator.geolocation) {
      flashNotice('GPS não suportado neste dispositivo.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setManualLat(latitude.toFixed(6));
        setManualLng(longitude.toFixed(6));
        mapRef.current?.setView([latitude, longitude], 18);
        flashNotice(`GPS centralizado (±${Math.round(pos.coords.accuracy)} m).`);
      },
      () => flashNotice('Permissão de GPS negada ou indisponível.')
    );
  };

  const handleGoCoords = () => {
    const la = Number(manualLat);
    const ln = Number(manualLng);
    if (Number.isNaN(la) || Number.isNaN(ln)) {
      flashNotice('Coordenadas WGS84 inválidas.');
      return;
    }
    mapRef.current?.setView([la, ln], 18);
    flashNotice(`Mapa centralizado em ${la.toFixed(5)}, ${ln.toFixed(5)}.`);
  };

  const handleSearchAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
          searchQuery
        )}`
      );
      const data = await res.json();
      if (data?.[0]) {
        const la = Number(data[0].lat);
        const ln = Number(data[0].lon);
        setManualLat(la.toFixed(6));
        setManualLng(ln.toFixed(6));
        mapRef.current?.setView([la, ln], 17);
        flashNotice(`Encontrado: ${data[0].display_name.slice(0, 60)}`);
      } else {
        flashNotice('Endereço não encontrado.');
      }
    } catch {
      flashNotice('Pesquisa indisponível sem conexão com internet.');
    }
  };

  const handleImportKml = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const points = await parseKmlOrKmz(file);
      for (const p of points.slice(0, 25)) {
        await saveMarker({
          type: 'EQUIPAMENTO',
          label: p.name.slice(0, 60),
          notes: p.description.slice(0, 200),
          lat: p.lat,
          lng: p.lng,
          color: '#38BDF8',
          source: 'KML',
          createdAt: new Date().toISOString(),
        });
      }
      if (points[0]) {
        mapRef.current?.setView([points[0].lat, points[0].lng], 16);
      }
      flashNotice(`${points.length} ponto(s) importado(s) de ${file.name}.`);
    } catch (err) {
      flashNotice(err instanceof Error ? err.message : 'Erro ao ler KML/KMZ.');
    }
    e.target.value = '';
  };

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-[#070B12]">
      {/* Compact Tactical Toolbar */}
      <div className="border-b border-slate-800 bg-[#0B1120] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {/* Layer selector */}
          <div className="inline-flex rounded-md border border-slate-700 bg-[#070B12] p-0.5 text-xs">
            {(
              [
                ['street', 'Ruas'],
                ['satellite', 'Satélite'],
                ['hybrid', 'Híbrido'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setLayerMode(k)}
                className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap ${
                  layerMode === k ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Add marker / zone modes */}
          <button
            onClick={() => setToolMode(toolMode === 'marker' ? 'select' : 'marker')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border whitespace-nowrap ${
              toolMode === 'marker'
                ? 'bg-sky-600 border-sky-400 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            {toolMode === 'marker' ? 'Clique no mapa...' : 'Marcar Ponto'}
          </button>
          {toolMode === 'marker' && (
            <select
              value={newMarkerType}
              onChange={(e) => setNewMarkerType(e.target.value as TacticalMarkerType)}
              className="rounded bg-[#070B12] border border-slate-700 px-2 py-1 text-xs text-white"
            >
              {Object.entries(MARKER_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={() => setToolMode(toolMode === 'zone' ? 'select' : 'zone')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium border whitespace-nowrap ${
              toolMode === 'zone'
                ? 'bg-red-600 border-red-400 text-white'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Circle className="w-3.5 h-3.5" />
            {toolMode === 'zone' ? 'Clique centro...' : 'Delimitar Zona'}
          </button>
          {toolMode === 'zone' && (
            <>
              <select
                value={newZoneType}
                onChange={(e) => {
                  const z = e.target.value as ZoneType;
                  setNewZoneType(z);
                  setNewZoneRadius(ZONE_META[z].defaultRadius);
                }}
                className="rounded bg-[#070B12] border border-slate-700 px-2 py-1 text-xs text-white"
              >
                {Object.entries(ZONE_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={newZoneRadius}
                onChange={(e) => setNewZoneRadius(Number(e.target.value))}
                className="w-16 rounded bg-[#070B12] border border-slate-700 px-2 py-1 text-xs font-mono-tabular text-white"
                title="Raio em metros"
              />
              <span className="text-[11px] text-slate-400">m</span>
            </>
          )}
        </div>

        {/* Right tools: GPS, KML/KMZ, Google Maps & Earth external */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={handleCenterGps}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-sky-300 whitespace-nowrap"
          >
            <Crosshair className="w-3.5 h-3.5" /> GPS
          </button>
          <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" /> KML/KMZ
            <input type="file" accept=".kml,.kmz" onChange={handleImportKml} className="hidden" />
          </label>
          <button
            onClick={() => downloadKml(activeIncident, teams, markers, zones)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> KML
          </button>
          <button
            onClick={() => downloadKmz(activeIncident, teams, markers, zones)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> KMZ
          </button>
          <a
            href={getGoogleMapsUrl(activeIncident.lat, activeIncident.lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-emerald-300 whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" /> Maps
          </a>
          <a
            href={getGoogleMapsDirectionsUrl(activeIncident.lat, activeIncident.lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-amber-300 whitespace-nowrap"
          >
            <Navigation className="w-3.5 h-3.5" /> Rota
          </a>
          <a
            href={getGoogleEarthUrl(activeIncident.lat, activeIncident.lng)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-sky-300 whitespace-nowrap"
          >
            <Layers className="w-3.5 h-3.5" /> Earth 3D
          </a>
        </div>
      </div>

      {/* Main Map + Side Rail */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 relative">
        <div className="flex-1 relative min-h-[380px]">
          <div ref={containerRef} className="absolute inset-0 w-full h-full" />
          {notice && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[500] bg-[#0F172A]/95 border border-amber-500/70 text-amber-200 px-4 py-2 rounded-md text-xs font-medium shadow-lg">
              {notice}
            </div>
          )}
          <div className="absolute bottom-3 left-3 z-[500] bg-[#0B1120]/90 border border-slate-700 rounded px-3 py-1.5 text-[11px] font-mono-tabular text-slate-300">
            WGS84 · {activeIncident.lat.toFixed(6)}, {activeIncident.lng.toFixed(6)} · Arraste os PINs para reposicionar
          </div>
        </div>

        {/* Right Side Control Panel */}
        <aside className="w-full lg:w-80 border-t lg:border-t-0 lg:border-l border-slate-800 bg-[#0B1120] overflow-y-auto p-4 space-y-4">
          <form onSubmit={handleSearchAddress} className="space-y-1.5">
            <label className="text-[11px] font-medium text-slate-400">Pesquisar endereço</label>
            <div className="flex gap-1.5">
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ex: Av. Paulista, 1000"
                className="flex-1 rounded bg-[#070B12] border border-slate-700 px-2.5 py-1.5 text-xs text-white"
              />
              <button
                type="submit"
                className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200"
              >
                <Search className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>

          <div className="space-y-1.5">
            <label className="text-[11px] font-medium text-slate-400">Ir para coordenadas (WGS84)</label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                value={manualLat}
                onChange={(e) => setManualLat(e.target.value)}
                className="rounded bg-[#070B12] border border-slate-700 px-2 py-1.5 text-xs font-mono-tabular text-white"
              />
              <input
                value={manualLng}
                onChange={(e) => setManualLng(e.target.value)}
                className="rounded bg-[#070B12] border border-slate-700 px-2 py-1.5 text-xs font-mono-tabular text-white"
              />
            </div>
            <button
              onClick={handleGoCoords}
              className="w-full py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-medium text-white"
            >
              Centralizar Coordenadas
            </button>
          </div>

          <div className="border-t border-slate-800 pt-3 space-y-2">
            <h3 className="text-xs font-semibold text-white">
              Equipes no Mapa ({teams.length})
            </h3>
            {teams.length === 0 ? (
              <p className="text-[11px] text-slate-400">Nenhuma equipe criada ainda.</p>
            ) : (
              <div className="space-y-1.5">
                {teams.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      setSelectedTeam(t);
                      mapRef.current?.setView([t.lat, t.lng], 18);
                    }}
                    className="w-full flex items-center justify-between gap-2 p-2 rounded-md bg-[#0F172A] hover:bg-slate-800 border border-slate-800 text-left"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: t.color }}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          {t.name} ({t.members.length})
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {TEAM_STATUS_META[t.status].label} · {t.lastPositionAt || '—'}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {(zones.length > 0 || markers.length > 0) && (
            <div className="border-t border-slate-800 pt-3 space-y-2">
              <h3 className="text-xs font-semibold text-white">
                Zonas ({zones.length}) &amp; Pontos ({markers.length})
              </h3>
              <div className="space-y-1 max-h-40 overflow-y-auto text-[11px]">
                {zones.map((z) => (
                  <div key={z.id} className="flex items-center justify-between gap-2 text-slate-300">
                    <span className="truncate">
                      ● {z.label} ({z.radiusMeters}m)
                    </span>
                    <button
                      onClick={() => deleteZone(z.id)}
                      className="text-slate-500 hover:text-red-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {markers.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2 text-slate-300">
                    <span className="truncate">
                      ■ {m.label}
                    </span>
                    <button
                      onClick={() => deleteMarker(m.id)}
                      className="text-slate-500 hover:text-red-400"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="text-[10px] text-slate-500 leading-relaxed pt-2 border-t border-slate-800">
            Nota offline: GPS pode operar sem internet; mapas e imagens de satélite exigem cache prévio ou conexão ativa.
          </p>
        </aside>
      </div>

      {/* Team PIN Detail Modal */}
      {selectedTeam && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-lg rounded-lg bg-[#0F172A] border border-slate-700 p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center font-display text-xl font-bold text-white border-2 border-white"
                  style={{ backgroundColor: selectedTeam.color }}
                >
                  {selectedTeam.name.slice(0, 2)}
                </div>
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">
                    Equipe {selectedTeam.name} ({selectedTeam.number})
                  </h2>
                  <p className="text-xs text-slate-400">
                    {selectedTeam.missionType} · Chefe: {selectedTeam.leaderName} · Unidade: {selectedTeam.unit}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedTeam(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs border-y border-slate-800 py-3">
              <div>
                <div className="text-slate-400 mb-1">Situação Operacional</div>
                <select
                  value={selectedTeam.status}
                  onChange={async (e) => {
                    const next = e.target.value as TeamOperationalStatus;
                    await saveTeam({ ...selectedTeam, status: next });
                    setSelectedTeam({ ...selectedTeam, status: next });
                  }}
                  className="w-full rounded bg-[#070B12] border border-slate-700 px-2 py-1.5 text-white"
                >
                  {Object.entries(TEAM_STATUS_META).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <div className="text-slate-400 mb-1">Última posição conhecida</div>
                <div className="font-mono-tabular text-slate-200">
                  {selectedTeam.lat.toFixed(6)}, {selectedTeam.lng.toFixed(6)}
                </div>
                <div className="text-[11px] text-amber-300">
                  {selectedTeam.locationSource} · {selectedTeam.lastPositionAt || '—'}
                </div>
              </div>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              <div className="text-xs font-semibold text-white">
                Integrantes ({selectedTeam.members.length})
              </div>
              {selectedTeam.members.length === 0 ? (
                <p className="text-xs text-slate-400">Nenhum integrante atribuído.</p>
              ) : (
                selectedTeam.members.map((m, i) => (
                  <div
                    key={i}
                    className="rounded border border-slate-800 bg-[#070B12] p-2.5 text-xs flex justify-between items-center gap-2"
                  >
                    <div>
                      <div className="font-semibold text-white">
                        {m.rank} {m.fullName}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-tabular">
                        {m.roleInTeam} · EPR {m.scbaId} · PASS {m.passId} · Rádio {m.radioId}
                      </div>
                    </div>
                    <div className="text-right font-mono-tabular shrink-0">
                      <div className="text-amber-300 font-bold">{m.currentPressure} bar</div>
                      <div className="text-[10px] text-slate-400">{m.passStatus}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
