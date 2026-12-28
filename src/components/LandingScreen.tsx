import React, { useEffect, useState } from 'react';
import {
  Play,
  FolderOpen,
  Settings,
  BookOpen,
  Cloud,
  LogOut,
  WifiOff,
  UserCircle2,
} from 'lucide-react';
import { useSygma } from '../context/SygmaContext';
import { PWAInstallButton } from './PWAInstallButton';
import { SygmaFooter } from './SygmaFooter';
import { Incident, ROLE_LABELS, UserRole } from '../types/sygma';

const HERO_BG = '/assets/aistudio/SYGMA__Comando_e_Resgate_Contra_Inc_ndios_28409f37.png';

interface Props {
  onStartNew: () => void;
  onOpenExisting: (incident: Incident) => void;
  onOpenSettings: () => void;
  onOpenLibrary: () => void;
}

export const LandingScreen: React.FC<Props> = ({
  onStartNew,
  onOpenExisting,
  onOpenSettings,
  onOpenLibrary,
}) => {
  const {
    user,
    profile,
    isCloudMode,
    signInWithGoogle,
    signOut,
    setQuickOperator,
    incidents,
    isOnline,
  } = useSygma();
  const [clock, setClock] = useState(() => new Date());
  const [showIncidentPicker, setShowIncidentPicker] = useState(false);
  const [showQuickId, setShowQuickId] = useState(false);
  const [opName, setOpName] = useState(profile?.displayName || 'Bombeiro / Operador');
  const [opRole, setOpRole] = useState<UserRole>(profile?.role || 'COMANDANTE');

  useEffect(() => {
    const id = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const formattedClock = clock.toLocaleTimeString('pt-BR', { hour12: false });

  const handleOpenExistingClick = () => {
    if (incidents.length === 1) {
      onOpenExisting(incidents[0]);
    } else {
      setShowIncidentPicker(true);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#120404] text-red-50 flex flex-col justify-between overflow-x-hidden">
      {/* Subtle compact utility bar (keeps the attached artwork unobstructed!) */}
      <header className="w-full z-20 flex items-center justify-between gap-3 px-4 py-2 md:px-6 bg-[#180505]/95 border-b border-red-900/60">
        <div className="flex items-center gap-2 text-xs text-red-100/90 min-w-0">
          <span className="font-display text-base font-bold italic tracking-wide whitespace-nowrap">
            <span className="text-white">SYGMA </span>
            <span className="text-amber-400">FIRE COMMAND</span>
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-red-700">·</span>
          <span className="hidden sm:inline text-[11px] text-amber-200/80 truncate">
            {isCloudMode ? 'Sincronização em nuvem ativa' : 'Acesso imediato · Dados salvos localmente'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isOnline && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 whitespace-nowrap">
              <WifiOff className="w-3.5 h-3.5" />
              Offline
            </span>
          )}
          <PWAInstallButton compact />

          {!isCloudMode && (
            <button
              onClick={() => setShowQuickId(true)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-red-800/80 bg-[#2A0B0B] hover:bg-[#3B1010] text-red-50 whitespace-nowrap transition-colors"
              title="Definir nome e função rapidamente"
            >
              <UserCircle2 className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline max-w-[120px] truncate">{profile?.displayName}</span>
            </button>
          )}

          {user ? (
            <button
              onClick={() => signOut()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-red-800/80 bg-[#2A0B0B] hover:bg-[#3B1010] text-red-50 whitespace-nowrap transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sair
            </button>
          ) : (
            <button
              onClick={() => signInWithGoogle().catch(() => {})}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-red-800/80 bg-[#2A0B0B] hover:bg-[#3B1010] text-amber-200 whitespace-nowrap transition-colors"
              title="Opcional: conectar conta Google para sincronizar entre dispositivos"
            >
              <Cloud className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Nuvem</span>
            </button>
          )}
        </div>
      </header>

      {/* Main Opening Screen matching the attached image */}
      <main className="flex-1 flex flex-col items-center justify-center px-2 py-3 sm:px-4 md:px-6 bg-gradient-to-b from-[#1A0505] via-[#220707] to-[#120404]">
        {/* Desktop, Notebook & Tablet (>= md): Exact 16:9 image with aligned clickable hotspots over the drawn buttons! */}
        <div className="relative w-full max-w-[1440px] aspect-[16/9] rounded-lg overflow-hidden shadow-2xl border border-red-900/70 bg-black">
          <img
            src={HERO_BG}
            alt="SYGMA Fire Command & Rescue — Tela de Abertura"
            referrerPolicy="no-referrer"
            className="w-full h-full object-fill select-none pointer-events-none"
          />

          {/* Live red digital clock neatly positioned over the image's tactical timer display on md+ */}
          <div
            className="hidden md:flex absolute items-center justify-center pointer-events-none bg-[#050505]/92 rounded-[3px]"
            style={{
              left: '51.4%',
              top: '72.0%',
              width: '16.8%',
              height: '8.2%',
            }}
          >
            <span className="font-mono-tabular font-bold text-[#FF2020] tracking-wider leading-none text-[clamp(11px,2.3vw,34px)] drop-shadow-[0_0_8px_rgba(255,32,32,0.85)]">
              {formattedClock}
            </span>
          </div>

          {/* Clickable Interactive Hotspots aligned pixel-accurately with the 4 buttons on the attached image (md+) */}
          <button
            onClick={onStartNew}
            aria-label="Iniciar Nova Operação"
            title="Iniciar Nova Operação"
            className="hidden md:block fire-hotspot absolute rounded-xl cursor-pointer transition-all"
            style={{ left: '76.1%', top: '54.2%', width: '22.8%', height: '10.6%' }}
          />
          <button
            onClick={handleOpenExistingClick}
            aria-label="Acessar Ocorrência Existente"
            title={`Acessar Ocorrência Existente (${incidents.length})`}
            className="hidden md:block fire-hotspot absolute rounded-xl cursor-pointer transition-all"
            style={{ left: '76.1%', top: '65.7%', width: '22.8%', height: '9.0%' }}
          />
          <button
            onClick={onOpenSettings}
            aria-label="Configurações"
            title="Configurações"
            className="hidden md:block fire-hotspot absolute rounded-xl cursor-pointer transition-all"
            style={{ left: '76.1%', top: '75.5%', width: '22.8%', height: '7.4%' }}
          />
          <button
            onClick={onOpenLibrary}
            aria-label="Biblioteca Técnica"
            title="Biblioteca Técnica"
            className="hidden md:block fire-hotspot absolute rounded-xl cursor-pointer transition-all"
            style={{ left: '76.1%', top: '83.7%', width: '22.8%', height: '7.4%' }}
          />
        </div>

        {/* Mobile (< md): Large glove-friendly buttons right beneath the full visible image */}
        <div className="md:hidden w-full max-w-md mt-4 px-2 space-y-3">
          <div className="rounded-lg border border-red-900/70 bg-[#1B0606] px-4 py-2.5 flex items-center justify-between">
            <span className="text-[11px] text-amber-200/80">Hora Operacional</span>
            <span className="font-mono-tabular text-2xl font-bold text-[#FF2B2B] tracking-wider">
              {formattedClock}
            </span>
          </div>

          <button
            onClick={onStartNew}
            className="w-full min-h-[56px] flex items-center gap-3.5 px-4 py-3 rounded-lg bg-gradient-to-b from-emerald-500 to-emerald-700 hover:from-emerald-400 hover:to-emerald-600 border border-emerald-400/60 text-white shadow-lg text-left"
          >
            <Play className="w-6 h-6 fill-white shrink-0" />
            <span className="leading-tight">
              <span className="block font-display text-xl font-bold tracking-wide">
                INICIAR NOVA OPERAÇÃO
              </span>
              <span className="block text-[11px] text-emerald-100">Abertura rápida em 1 toque</span>
            </span>
          </button>

          <button
            onClick={handleOpenExistingClick}
            className="w-full min-h-[54px] flex items-center gap-3.5 px-4 py-3 rounded-lg bg-gradient-to-b from-blue-500 to-blue-700 hover:from-blue-400 hover:to-blue-600 border border-blue-400/60 text-white shadow-lg text-left"
          >
            <FolderOpen className="w-6 h-6 shrink-0" />
            <span className="leading-tight">
              <span className="block font-display text-lg font-bold tracking-wide">
                ACESSAR OCORRÊNCIA EXISTENTE
              </span>
              <span className="block text-[11px] text-blue-100">
                {incidents.length} ocorrência(s) disponível(is)
              </span>
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={onOpenSettings}
              className="min-h-[50px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#351111] hover:bg-[#471616] border border-red-800 text-white font-display text-base font-bold tracking-wide"
            >
              <Settings className="w-4 h-4 shrink-0" />
              CONFIGURAÇÕES
            </button>
            <button
              onClick={onOpenLibrary}
              className="min-h-[50px] flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg bg-[#351111] hover:bg-[#471616] border border-red-800 text-white font-display text-base font-bold tracking-wide"
            >
              <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
              BIBLIOTECA
            </button>
          </div>
        </div>
      </main>

      {/* Requested Contact Footer */}
      <SygmaFooter />

      {/* Quick Operator ID Modal */}
      {showQuickId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-sm rounded-lg bg-[#260A0A] border border-red-800 p-6 space-y-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Identificação Rápida</h2>
              <p className="text-xs text-red-200/75 mt-0.5">
                Opcional — identifica seus registros na linha do tempo sem exigir senha.
              </p>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-red-100 block mb-1">Posto / Nome</label>
                <input
                  value={opName}
                  onChange={(e) => setOpName(e.target.value)}
                  className="w-full rounded bg-[#140505] border border-red-800 px-3 py-2 text-sm text-white"
                  placeholder="Ex: Sgt. João Silva"
                />
              </div>
              <div>
                <label className="text-xs text-red-100 block mb-1">Função Operacional</label>
                <select
                  value={opRole}
                  onChange={(e) => setOpRole(e.target.value as UserRole)}
                  className="w-full rounded bg-[#140505] border border-red-800 px-3 py-2 text-sm text-white"
                >
                  {(Object.entries(ROLE_LABELS) as Array<[UserRole, (typeof ROLE_LABELS)[UserRole]]>).map(
                    ([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowQuickId(false)}
                className="px-4 py-2 text-xs rounded-md border border-red-800 bg-[#3B1111] text-red-100"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  setQuickOperator(opName, opRole);
                  setShowQuickId(false);
                }}
                className="px-5 py-2 text-xs font-semibold rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Existing Incidents Picker Modal */}
      {showIncidentPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
          <div className="w-full max-w-2xl rounded-lg bg-[#260A0A] border border-red-800 overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-red-900/70">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Ocorrências Registradas
                </h2>
                <p className="text-xs text-red-200/75">
                  Selecione uma operação para abrir o painel de comando integrado
                </p>
              </div>
              <button
                onClick={() => setShowIncidentPicker(false)}
                className="px-3 py-1.5 text-xs rounded-md bg-[#3B1111] hover:bg-[#521717] text-red-100"
              >
                Fechar
              </button>
            </div>
            <div className="max-h-[60vh] overflow-y-auto divide-y divide-red-900/60">
              {incidents.length === 0 ? (
                <div className="p-8 text-center space-y-3">
                  <p className="text-sm text-red-100">
                    Nenhuma ocorrência cadastrada ainda neste dispositivo.
                  </p>
                  <button
                    onClick={() => {
                      setShowIncidentPicker(false);
                      onStartNew();
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-md bg-emerald-600 hover:bg-emerald-500 text-white"
                  >
                    <Play className="w-3.5 h-3.5" />
                    Abrir Primeira Ocorrência
                  </button>
                </div>
              ) : (
                incidents.map((inc) => (
                  <button
                    key={inc.id}
                    onClick={() => {
                      setShowIncidentPicker(false);
                      onOpenExisting(inc);
                    }}
                    className="w-full text-left px-6 py-4 hover:bg-[#3B1111] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {inc.number} — {inc.title}
                      </div>
                      <div className="text-xs text-red-200/75 mt-0.5">
                        {inc.category} · {inc.city} · {inc.date} {inc.openTime} · Cmdt: {inc.commander}
                      </div>
                    </div>
                    <div className="text-xs font-medium text-amber-300 whitespace-nowrap shrink-0">
                      {inc.severity} · {inc.status.replace('_', ' ')}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
