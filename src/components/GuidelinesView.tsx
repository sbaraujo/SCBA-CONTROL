import React, { useState } from 'react';
import { Anchor, Plus, Trash2 } from 'lucide-react';
import { useSygma } from '../context/SygmaContext';
import { GuidelineSignal } from '../types/sygma';

const DEFAULT_SIGNALS: GuidelineSignal[] = [
  { pulls: 1, meaning: 'Pare ou confirmação', action: 'Aguardar ordem / confirmar recebimento' },
  { pulls: 2, meaning: 'Avançar / siga', action: 'Prosseguir progressão pela linha' },
  { pulls: 3, meaning: 'Retirar / abandone', action: 'Iniciar retirada imediata pelo percurso' },
  { pulls: 4, meaning: 'Emergência', action: 'Acionar RIT/FAST e informar comando' },
];

export const GuidelinesView: React.FC = () => {
  const { activeIncident, guidelines, teams, saveGuideline, deleteGuideline, logEvent } = useSygma();
  const [lineCode, setLineCode] = useState('LG-01');
  const [lengthMeters, setLengthMeters] = useState(50);
  const [material, setMaterial] = useState('Poliéster / Aramida 8mm');
  const [anchorPoint, setAnchorPoint] = useState('Acesso principal / Coluna A');
  const [responsibleTeam, setResponsibleTeam] = useState(teams[0]?.name || 'ALFA');
  const [routeDescription, setRouteDescription] = useState('');
  const [connectors, setConnectors] = useState('Mosquetões trava dupla');
  const [signals, setSignals] = useState<GuidelineSignal[]>(DEFAULT_SIGNALS);

  if (!activeIncident) {
    return (
      <div className="p-8 text-center text-slate-400">
        Selecione uma ocorrência para gerenciar cordas-guia e códigos de sinais.
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveGuideline({
      lineCode: lineCode.trim(),
      lengthMeters: Number(lengthMeters) || 50,
      material: material.trim(),
      condition: 'CONFORME',
      anchorPoint: anchorPoint.trim(),
      responsibleTeam: responsibleTeam.trim(),
      routeDescription: routeDescription.trim(),
      connectors: connectors.trim(),
      inspectedAt: new Date().toLocaleTimeString('pt-BR', { hour12: false }),
      signals,
    });
    await logEvent('CHECKLIST', `Corda-guia ${lineCode} (${lengthMeters}m) instalada pela equipe ${responsibleTeam}.`);
    setLineCode(`LG-0${guidelines.length + 2}`);
    setRouteDescription('');
  };

  const inputClass =
    'w-full rounded-md bg-[#070B12] border border-slate-700 px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500';

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">
          Controle de Cordas-Guia &amp; Sinais
        </h1>
        <p className="text-xs text-slate-400">
          Gestão de linhas-guia, ancoragens e tabela configurável de puxões (não considerar sinais universais).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSave}
          className="lg:col-span-5 rounded-lg bg-[#0F172A] border border-slate-800 p-5 space-y-3"
        >
          <div className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <Anchor className="w-5 h-5 text-amber-400" />
            Registrar Linha-Guia
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Identificação</label>
              <input value={lineCode} onChange={(e) => setLineCode(e.target.value)} className={`${inputClass} font-mono-tabular`} required />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Comprimento (m)</label>
              <input type="number" value={lengthMeters} onChange={(e) => setLengthMeters(Number(e.target.value))} className={`${inputClass} font-mono-tabular`} required />
            </div>
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Material</label>
            <input value={material} onChange={(e) => setMaterial(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Ponto de Ancoragem</label>
            <input value={anchorPoint} onChange={(e) => setAnchorPoint(e.target.value)} className={inputClass} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Equipe Responsável</label>
              <input value={responsibleTeam} onChange={(e) => setResponsibleTeam(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Conectores</label>
              <input value={connectors} onChange={(e) => setConnectors(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Percurso</label>
            <input value={routeDescription} onChange={(e) => setRouteDescription(e.target.value)} className={inputClass} placeholder="Ex: Entrada norte → corredor B → setor caldeira" />
          </div>

          <div className="pt-2 border-t border-slate-800 space-y-2">
            <div className="text-[11px] font-semibold text-amber-300">
              Tabela Configurável de Sinais (Protocolo da Operação)
            </div>
            {signals.map((sig, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-center text-xs">
                <span className="col-span-3 font-mono-tabular text-white font-semibold">
                  {sig.pulls} {sig.pulls === 1 ? 'puxão' : 'puxões'}
                </span>
                <input
                  value={sig.meaning}
                  onChange={(e) => {
                    const next = [...signals];
                    next[i] = { ...sig, meaning: e.target.value };
                    setSignals(next);
                  }}
                  className="col-span-9 rounded bg-[#070B12] border border-slate-700 px-2 py-1 text-xs text-white"
                />
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
          >
            <Plus className="w-4 h-4" />
            Salvar Corda-Guia
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {guidelines.length === 0 ? (
            <div className="rounded-lg border border-slate-800 bg-[#0F172A] p-10 text-center text-xs text-slate-400">
              Nenhuma corda-guia registrada nesta ocorrência.
            </div>
          ) : (
            guidelines.map((g) => (
              <div
                key={g.id}
                className="rounded-lg border border-slate-800 bg-[#0F172A] p-5 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-2xl font-bold text-white leading-none">
                      {g.lineCode} — {g.lengthMeters} m
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      {g.material} · Ancoragem: {g.anchorPoint} · Equipe: {g.responsibleTeam}
                    </div>
                  </div>
                  <button
                    onClick={() => deleteGuideline(g.id)}
                    className="p-1.5 text-slate-500 hover:text-red-400"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                {g.routeDescription && (
                  <p className="text-xs text-slate-300">Percurso: {g.routeDescription}</p>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800 text-[11px]">
                  {g.signals.map((s) => (
                    <div key={s.pulls} className="rounded bg-[#070B12] border border-slate-800 p-2">
                      <div className="font-bold text-amber-400 font-mono-tabular">
                        {s.pulls} {s.pulls === 1 ? 'puxão' : 'puxões'}
                      </div>
                      <div className="text-slate-200">{s.meaning}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
