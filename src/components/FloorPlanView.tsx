import React, { useEffect, useRef, useState } from 'react';
import {
  Upload,
  Ruler,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Plus,
  Trash2,
  Layers,
  MapPin,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { useSygma } from '../context/SygmaContext';
import { deleteFloorMedia, getFloorMedia, saveFloorMedia } from '../lib/localDb';
import { makeSafeId } from '../lib/firebase';
import { FloorPlan, TEAM_STATUS_META, Team } from '../types/sygma';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const DEFAULT_FLOOR_PRESETS = [
  { name: 'Subsolo 2', order: -2 },
  { name: 'Subsolo 1', order: -1 },
  { name: 'Térreo', order: 0 },
  { name: '1º Pavimento', order: 1 },
  { name: '2º Pavimento', order: 2 },
  { name: '3º Pavimento', order: 3 },
  { name: 'Cobertura', order: 4 },
];

export const FloorPlanView: React.FC = () => {
  const { activeIncident, floors, teams, saveFloor, deleteFloor, saveTeam, logEvent } = useSygma();

  const [selectedFloorId, setSelectedFloorId] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [opacity, setOpacity] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [calibrating, setCalibrating] = useState(false);
  const [calPtA, setCalPtA] = useState<{ x: number; y: number } | null>(null);
  const [calPtB, setCalPtB] = useState<{ x: number; y: number } | null>(null);
  const [realDistanceM, setRealDistanceM] = useState('20');
  const [placingTeamId, setPlacingTeamId] = useState<string | null>(null);
  const [draggingTeamId, setDraggingTeamId] = useState<string | null>(null);
  const [newFloorName, setNewFloorName] = useState('Térreo');
  const [newFloorOrder, setNewFloorOrder] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);

  const activeFloor = floors.find((f) => f.id === selectedFloorId) || floors[0] || null;

  useEffect(() => {
    if (!activeFloor) {
      setImageUrl(null);
      return;
    }
    setRotation(activeFloor.rotation || 0);
    setOpacity(activeFloor.opacity ?? 1);
    if (activeFloor.localImageKey) {
      getFloorMedia(activeFloor.localImageKey)
        .then((url) => setImageUrl(url))
        .catch(() => setImageUrl(null));
    } else {
      setImageUrl(null);
    }
  }, [activeFloor?.id, activeFloor?.localImageKey]);

  const flash = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 4000);
  };

  if (!activeIncident) {
    return (
      <div className="p-8 text-center text-slate-400">
        Selecione ou abra uma ocorrência para importar plantas técnicas e navegar entre pavimentos.
      </div>
    );
  }

  const handleCreateFloor = async (name: string, order: number) => {
    const flr = await saveFloor({
      name,
      levelOrder: order,
      areaSqm: 0,
      heightMeters: 3.2,
      notes: '',
      fileName: '',
      fileType: 'image',
      pageNumber: 1,
      totalPages: 1,
      rotation: 0,
      opacity: 1,
      scaleCalibrated: false,
      localImageKey: '',
      features: ['Escadas', 'Saída de emergência'],
    });
    setSelectedFloorId(flr.id);
    flash(`Pavimento "${name}" criado.`);
  };

  const renderPdfPageToDataUrl = async (file: File, pageNumber = 1) => {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const clamped = Math.min(Math.max(1, pageNumber), pdf.numPages);
    const page = await pdf.getPage(clamped);
    const viewport = page.getViewport({ scale: 1.6 });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext('2d')!;
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    return { dataUrl: canvas.toDataURL('image/png'), totalPages: pdf.numPages, page: clamped };
  };

  const handleImportBlueprint = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      let targetFloor = activeFloor;
      if (!targetFloor) {
        targetFloor = await saveFloor({
          name: 'Térreo',
          levelOrder: 0,
          areaSqm: 0,
          heightMeters: 3.2,
          notes: '',
          fileName: file.name,
          fileType: file.name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'image',
          pageNumber: 1,
          totalPages: 1,
          rotation: 0,
          opacity: 1,
          scaleCalibrated: false,
          localImageKey: '',
          features: ['Escadas', 'Saída de emergência'],
        });
        setSelectedFloorId(targetFloor.id);
      }

      const mediaKey = makeSafeId('media');
      let dataUrl = '';
      let totalPages = 1;
      let fileType: 'pdf' | 'image' = 'image';

      if (file.name.toLowerCase().endsWith('.pdf')) {
        fileType = 'pdf';
        const res = await renderPdfPageToDataUrl(file, 1);
        dataUrl = res.dataUrl;
        totalPages = res.totalPages;
      } else {
        dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        });
      }

      await saveFloorMedia(mediaKey, dataUrl);
      await saveFloor({
        ...targetFloor,
        fileName: file.name,
        fileType,
        pageNumber: 1,
        totalPages,
        localImageKey: mediaKey,
      });
      setImageUrl(dataUrl);
      await logEvent(
        'SISTEMA',
        `Planta "${file.name}" importada no pavimento ${targetFloor.name} (${totalPages} pág.).`
      );
      flash(`Planta "${file.name}" carregada e armazenada para uso offline.`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'Erro ao processar arquivo.');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleStageClick = async (e: React.MouseEvent<HTMLDivElement>) => {
    if (!stageRef.current || !activeFloor) return;
    const rect = stageRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;

    if (calibrating) {
      if (!calPtA) {
        setCalPtA({ x: xPct, y: yPct });
        flash('Ponto A marcado. Agora clique no Ponto B.');
      } else {
        setCalPtB({ x: xPct, y: yPct });
        const dx = ((xPct - calPtA.x) / 100) * rect.width;
        const dy = ((yPct - calPtA.y) / 100) * rect.height;
        const distPx = Math.sqrt(dx * dx + dy * dy);
        const meters = Math.max(0.1, Number(realDistanceM) || 20);
        const pxPerM = distPx / meters;
        await saveFloor({
          ...activeFloor,
          scaleCalibrated: true,
          pixelsPerMeter: Number(pxPerM.toFixed(2)),
          refDistanceMeters: meters,
          calPointA: calPtA,
          calPointB: { x: xPct, y: yPct },
        });
        setCalibrating(false);
        flash(`Escala calibrada: ${pxPerM.toFixed(2)} px/m (ref. ${meters} m).`);
      }
      return;
    }

    if (placingTeamId) {
      const team = teams.find((t) => t.id === placingTeamId);
      if (!team) return;
      const nowStr = new Date().toLocaleTimeString('pt-BR', { hour12: false });
      await saveTeam({
        ...team,
        floorId: activeFloor.id,
        floorX: xPct,
        floorY: yPct,
        lastPositionAt: nowStr,
        floorPathHistory: [
          ...(team.floorPathHistory || []).slice(-18),
          { x: team.floorX ?? xPct, y: team.floorY ?? yPct, at: nowStr },
        ],
      });
      await logEvent('POSICAO', `Equipe ${team.name} posicionada no pavimento ${activeFloor.name}.`);
      setPlacingTeamId(null);
      flash(`PIN ${team.name} fixado em ${activeFloor.name}.`);
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingTeamId || !stageRef.current) return;
    // Pointer move visual feedback handled smoothly on drop
    e.preventDefault();
  };

  const handleStageDrop = async (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingTeamId || !stageRef.current || !activeFloor) return;
    const rect = stageRef.current.getBoundingClientRect();
    const xPct = Math.min(97, Math.max(3, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.min(97, Math.max(3, ((e.clientY - rect.top) / rect.height) * 100));
    const team = teams.find((t) => t.id === draggingTeamId);
    setDraggingTeamId(null);
    if (!team) return;
    const nowStr = new Date().toLocaleTimeString('pt-BR', { hour12: false });
    await saveTeam({
      ...team,
      floorId: activeFloor.id,
      floorX: xPct,
      floorY: yPct,
      lastPositionAt: nowStr,
      floorPathHistory: [
        ...(team.floorPathHistory || []).slice(-18),
        { x: team.floorX ?? xPct, y: team.floorY ?? yPct, at: nowStr },
      ],
    });
    await logEvent('POSICAO', `Equipe ${team.name} movida no pavimento ${activeFloor.name}.`);
  };

  const teamsOnFloor: Team[] = activeFloor
    ? teams.filter((t) => t.floorId === activeFloor.id)
    : [];

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-[#070B12]">
      {/* Toolbar */}
      <div className="border-b border-slate-800 bg-[#0B1120] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            {uploading ? 'Processando...' : 'Importar PDF / Planta'}
            <input
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={handleImportBlueprint}
              className="hidden"
            />
          </label>

          <button
            onClick={() => {
              setCalibrating((v) => !v);
              setCalPtA(null);
              setCalPtB(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap ${
              calibrating
                ? 'bg-amber-500 border-amber-400 text-slate-950'
                : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            {calibrating ? 'Marcar 2 pontos...' : 'Calibrar Escala'}
          </button>

          {calibrating && (
            <label className="inline-flex items-center gap-1 text-xs text-slate-300">
              Dist. real:
              <input
                type="number"
                value={realDistanceM}
                onChange={(e) => setRealDistanceM(e.target.value)}
                className="w-16 rounded bg-[#070B12] border border-slate-700 px-2 py-1 text-xs font-mono-tabular text-white"
              />
              m
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setZoom((z) => Math.max(0.5, z - 0.15))}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
            title="Reduzir zoom"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <span className="text-xs font-mono-tabular text-slate-300 w-10 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            onClick={() => setZoom((z) => Math.min(2.5, z + 0.15))}
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200"
            title="Aumentar zoom"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              const next = (rotation + 90) % 360;
              setRotation(next);
              if (activeFloor) saveFloor({ ...activeFloor, rotation: next });
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200"
          >
            <RotateCw className="w-3.5 h-3.5" /> {rotation}°
          </button>
          <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
            Opac:
            <input
              type="range"
              min="0.2"
              max="1"
              step="0.05"
              value={opacity}
              onChange={(e) => setOpacity(Number(e.target.value))}
              className="w-20 accent-amber-500"
            />
          </label>
        </div>
      </div>

      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {/* Left: Floor Selector */}
        <aside className="w-full lg:w-64 border-b lg:border-b-0 lg:border-r border-slate-800 bg-[#0B1120] p-4 space-y-4 overflow-y-auto">
          <div>
            <h3 className="text-xs font-semibold text-white flex items-center gap-1.5 mb-2">
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              Pavimentos ({floors.length})
            </h3>
            <div className="space-y-1.5">
              {floors.map((flr) => {
                const count = teams.filter((t) => t.floorId === flr.id).length;
                const isActive = activeFloor?.id === flr.id;
                return (
                  <div
                    key={flr.id}
                    className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-2 cursor-pointer text-xs ${
                      isActive
                        ? 'bg-amber-500/15 border-amber-500 text-white'
                        : 'bg-[#0F172A] border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                    onClick={() => setSelectedFloorId(flr.id)}
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{flr.name}</div>
                      <div className="text-[10px] text-slate-400">
                        {count} eq. · {flr.scaleCalibrated ? `${flr.pixelsPerMeter} px/m` : 'Sem escala'}
                      </div>
                    </div>
                    <button
                      onClick={(ev) => {
                        ev.stopPropagation();
                        if (window.confirm(`Excluir pavimento ${flr.name}?`)) {
                          if (flr.localImageKey) deleteFloorMedia(flr.localImageKey).catch(() => {});
                          deleteFloor(flr.id);
                        }
                      }}
                      className="text-slate-500 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-800 pt-3 space-y-2">
            <div className="text-[11px] font-medium text-slate-400">Adicionar pavimento</div>
            <div className="flex flex-wrap gap-1">
              {DEFAULT_FLOOR_PRESETS.slice(0, 5).map((p) => (
                <button
                  key={p.name}
                  onClick={() => handleCreateFloor(p.name, p.order)}
                  className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] text-slate-200"
                >
                  + {p.name}
                </button>
              ))}
            </div>
            <div className="flex gap-1.5 pt-1">
              <input
                value={newFloorName}
                onChange={(e) => setNewFloorName(e.target.value)}
                placeholder="Nome do piso"
                className="flex-1 rounded bg-[#070B12] border border-slate-700 px-2 py-1 text-xs text-white"
              />
              <button
                onClick={() => {
                  if (newFloorName.trim()) {
                    handleCreateFloor(newFloorName.trim(), newFloorOrder);
                    setNewFloorOrder((o) => o + 1);
                  }
                }}
                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Teams to place on this floor */}
          <div className="border-t border-slate-800 pt-3 space-y-2">
            <div className="text-[11px] font-medium text-slate-400">
              Posicionar equipe neste piso
            </div>
            <div className="space-y-1">
              {teams.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setPlacingTeamId(t.id);
                    flash(`Clique na planta para posicionar ${t.name}.`);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded border text-xs ${
                    placingTeamId === t.id
                      ? 'bg-sky-600 border-sky-400 text-white'
                      : 'bg-[#0F172A] border-slate-800 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 truncate">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                    {t.name}
                  </span>
                  <MapPin className="w-3 h-3 shrink-0" />
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Center Blueprint Stage */}
        <div className="flex-1 overflow-auto bg-[#05080F] relative flex items-center justify-center p-4">
          {notice && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 bg-[#0F172A]/95 border border-amber-500 text-amber-200 px-4 py-2 rounded-md text-xs font-medium shadow-xl">
              {notice}
            </div>
          )}

          <div
            ref={stageRef}
            onClick={handleStageClick}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStageDrop}
            style={{
              transform: `scale(${zoom}) rotate(${rotation}deg)`,
              transformOrigin: 'center center',
            }}
            className="relative w-full max-w-4xl aspect-[16/10] bg-[#0B1120] border border-slate-700 rounded-md overflow-hidden shadow-2xl transition-transform"
          >
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={activeFloor?.name || 'Planta técnica'}
                style={{ opacity }}
                className="w-full h-full object-contain pointer-events-none select-none"
                referrerPolicy="no-referrer"
              />
            ) : (
              /* Clean architectural blueprint reference grid when no PDF uploaded yet */
              <div
                className="absolute inset-0 flex flex-col items-center justify-center text-center p-6"
                style={{
                  backgroundImage:
                    'linear-gradient(to right, rgba(51,65,85,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(51,65,85,0.28) 1px, transparent 1px)',
                  backgroundSize: '32px 32px',
                }}
              >
                <p className="text-sm font-semibold text-slate-300">
                  {activeFloor ? `Planta: ${activeFloor.name}` : 'Nenhum pavimento criado'}
                </p>
                <p className="text-xs text-slate-400 mt-1 max-w-md">
                  Clique em <strong>Importar PDF / Planta</strong> acima para carregar a planta real do edifício, galpão, hospital ou espaço confinado. Você também já pode posicionar PINs das equipes nesta grade técnica.
                </p>
              </div>
            )}

            {/* SVG Trajectory Paths & Calibration Line */}
            <svg className="absolute inset-0 w-full h-full pointer-events-none">
              {teamsOnFloor.map((t) => {
                if (!t.floorPathHistory || t.floorPathHistory.length === 0) return null;
                const pts = [
                  ...t.floorPathHistory.map((p) => `${p.x}%,${p.y}%`),
                  `${t.floorX ?? 50}%,${t.floorY ?? 50}%`,
                ];
                return pts.slice(0, -1).map((_, idx) => {
                  const p1 = t.floorPathHistory![idx];
                  const p2 = idx === t.floorPathHistory!.length - 1 ? { x: t.floorX ?? 50, y: t.floorY ?? 50 } : t.floorPathHistory![idx + 1];
                  return (
                    <line
                      key={`${t.id}-${idx}`}
                      x1={`${p1.x}%`}
                      y1={`${p1.y}%`}
                      x2={`${p2.x}%`}
                      y2={`${p2.y}%`}
                      stroke={t.color}
                      strokeWidth="2.5"
                      strokeDasharray="6 4"
                    />
                  );
                });
              })}
              {calPtA && calPtB && (
                <line
                  x1={`${calPtA.x}%`}
                  y1={`${calPtA.y}%`}
                  x2={`${calPtB.x}%`}
                  y2={`${calPtB.y}%`}
                  stroke="#F59E0B"
                  strokeWidth="3"
                />
              )}
            </svg>

            {/* Draggable Team Pins */}
            {teamsOnFloor.map((t) => (
              <div
                key={t.id}
                onPointerDown={(ev) => {
                  ev.stopPropagation();
                  setDraggingTeamId(t.id);
                }}
                style={{
                  left: `${t.floorX ?? 50}%`,
                  top: `${t.floorY ?? 50}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="absolute z-20 flex flex-col items-center cursor-grab select-none"
                title={`${t.name} — ${TEAM_STATUS_META[t.status].label}`}
              >
                <div
                  className={`w-9 h-9 rounded-full border-2 border-white flex items-center justify-center font-display text-sm font-bold text-white shadow-lg ${
                    t.status === 'EM_EMERGENCIA' ? 'pass-emergency-glow' : ''
                  }`}
                  style={{ backgroundColor: t.color }}
                >
                  {t.name.slice(0, 2)}
                </div>
                <div className="mt-0.5 px-1.5 py-0.5 rounded bg-[#070B12]/90 border border-slate-600 text-[9px] font-semibold text-white whitespace-nowrap">
                  {t.name} · {t.members.length}m
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
