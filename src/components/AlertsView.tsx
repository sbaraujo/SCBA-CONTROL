import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, VolumeX, BellRing } from 'lucide-react';
import { useSygma } from '../context/SygmaContext';
import { OperationalAlert } from '../types/sygma';

const ALERT_TYPES: Array<{ type: OperationalAlert['type']; label: string }> = [
  { type: 'PASS_ACIONADO', label: 'PASS acionado (Homem morto)' },
  { type: 'COMUNICACAO_PERDIDA', label: 'Comunicação interrompida' },
  { type: 'PRESSAO_CRITICA', label: 'Pressão crítica de ar' },
  { type: 'BOMBEIRO_DESAPARECIDO', label: 'Bombeiro desaparecido' },
  { type: 'EQUIPE_NAO_CONTABILIZADA', label: 'Equipe não contabilizada' },
  { type: 'ATMOSFERA_CRITICA', label: 'Alteração atmosférica crítica' },
  { type: 'PERDA_LOCALIZACAO', label: 'Perda de localização' },
  { type: 'FALHA_EQUIPAMENTO', label: 'Falha de equipamento' },
  { type: 'RETIRADA_IMEDIATA', label: 'Ordem de retirada imediata' },
  { type: 'EMERGENCIA_MEDICA', label: 'Emergência médica' },
];

export const AlertsView: React.FC = () => {
  const {
    activeIncident,
    alerts,
    teams,
    triggerAlert,
    acknowledgeAlert,
    activePassAlarm,
    silenceAlarm,
  } = useSygma();

  const [newType, setNewType] = useState<OperationalAlert['type']>('RETIRADA_IMEDIATA');
  const [teamId, setTeamId] = useState(teams[0]?.id || '');
  const [message, setMessage] = useState('');
  const [actionsMap, setActionsMap] = useState<Record<string, string>>({});

  if (!activeIncident) {
    return (
      <div className="p-8 text-center text-slate-400">
        Selecione uma ocorrência para gerenciar alertas e emergências.
      </div>
    );
  }

  const handleManualAlert = async (e: React.FormEvent) => {
    e.preventDefault();
    const team = teams.find((t) => t.id === teamId);
    const meta = ALERT_TYPES.find((a) => a.type === newType)!;
    await triggerAlert({
      type: newType,
      severity: 'EMERGENCIA',
      title: meta.label,
      message: message.trim() || `Acionado pelo painel de comando — Equipe ${team?.name || 'Geral'}.`,
      teamId: team?.id,
      teamName: team?.name,
      lastPosition: team ? `${team.lat.toFixed(5)}, ${team.lng.toFixed(5)}` : undefined,
    });
    setMessage('');
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Central de Emergências &amp; Alertas
          </h1>
          <p className="text-xs text-slate-400">
            Registro, destaque visual/sonoro e rastreabilidade de providências.
          </p>
        </div>
        {activePassAlarm && (
          <button
            onClick={silenceAlarm}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-red-600 hover:bg-red-500 text-xs font-semibold text-white pass-emergency-glow"
          >
            <VolumeX className="w-4 h-4" />
            Silenciar Alarme Sonoro
          </button>
        )}
      </div>

      <form
        onSubmit={handleManualAlert}
        className="rounded-lg bg-[#0F172A] border border-red-900/60 p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <div className="md:col-span-4">
          <label className="text-[11px] text-slate-300 block mb-1">Tipo de Emergência</label>
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as OperationalAlert['type'])}
            className="w-full rounded bg-[#070B12] border border-slate-700 px-3 py-2 text-xs text-white"
          >
            {ALERT_TYPES.map((a) => (
              <option key={a.type} value={a.type}>
                {a.label}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="text-[11px] text-slate-300 block mb-1">Equipe</label>
          <select
            value={teamId}
            onChange={(e) => setTeamId(e.target.value)}
            className="w-full rounded bg-[#070B12] border border-slate-700 px-3 py-2 text-xs text-white"
          >
            <option value="">Todas</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-4">
          <label className="text-[11px] text-slate-300 block mb-1">Detalhes / Mensagem</label>
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Descreva a condição ou ordem imediata..."
            className="w-full rounded bg-[#070B12] border border-slate-700 px-3 py-2 text-xs text-white"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-md bg-red-600 hover:bg-red-500 text-xs font-semibold text-white"
          >
            <BellRing className="w-3.5 h-3.5" />
            Disparar
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {alerts.length === 0 ? (
          <div className="rounded-lg border border-slate-800 bg-[#0F172A] p-10 text-center text-xs text-slate-400">
            Nenhum alerta ou emergência registrado nesta ocorrência.
          </div>
        ) : (
          alerts.map((a) => (
            <div
              key={a.id}
              className={`rounded-lg border p-5 space-y-3 ${
                !a.acknowledged && a.severity === 'EMERGENCIA'
                  ? 'bg-red-950/50 border-red-500 pass-emergency-glow'
                  : 'bg-[#0F172A] border-slate-800'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex items-start gap-3">
                  {a.acknowledged ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-semibold text-white text-sm">{a.title}</div>
                    <div className="text-xs text-slate-300 mt-0.5">{a.message}</div>
                    <div className="text-[11px] text-slate-400 font-mono-tabular mt-1">
                      {a.createdAt.slice(0, 19).replace('T', ' ')}
                      {a.teamName ? ` · Equipe ${a.teamName}` : ''}
                      {a.lastPosition ? ` · Pos: ${a.lastPosition}` : ''}
                      {a.equipmentInfo ? ` · ${a.equipmentInfo}` : ''}
                    </div>
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold ${
                    a.acknowledged ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {a.acknowledged ? 'Reconhecido' : a.severity}
                </span>
              </div>

              {a.acknowledged ? (
                <div className="text-xs text-emerald-200 border-t border-slate-800 pt-2">
                  Providências registradas: {a.actionsTaken || 'Confirmado pelo comando.'}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 border-t border-red-900/50 pt-3">
                  <input
                    value={actionsMap[a.id] || ''}
                    onChange={(e) => setActionsMap({ ...actionsMap, [a.id]: e.target.value })}
                    placeholder="Registrar providências adotadas (ex: Equipe RIT mobilizada)..."
                    className="flex-1 min-w-[200px] rounded bg-[#070B12] border border-slate-700 px-3 py-1.5 text-xs text-white"
                  />
                  <button
                    onClick={() =>
                      acknowledgeAlert(a.id, actionsMap[a.id] || 'Confirmado e em tratamento.')
                    }
                    className="px-4 py-1.5 rounded bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                  >
                    Reconhecer Alerta
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
