import React, { useEffect, useState } from 'react';
import { Shield, AlertTriangle, Volume2, VolumeX, Clock } from 'lucide-react';
import { useSygma } from '../context/SygmaContext';

function estimateMinutesRemaining(currentBar: number, reserveBar = 50, capacityL = 6.8, consumptionLMin = 50): number {
  const usable = Math.max(0, (currentBar - reserveBar) * capacityL);
  return Math.round(usable / Math.max(10, consumptionLMin));
}

export const ScbaPassView: React.FC = () => {
  const {
    teams,
    firefighters,
    soundEnabled,
    setSoundEnabled,
    activePassAlarm,
    silenceAlarm,
    saveTeam,
    triggerAlert,
    logEvent,
  } = useSygma();

  const [nowMs, setNowMs] = useState(Date.now());
  const [consumption, setConsumption] = useState(50);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const deployedRows = teams.flatMap((team) =>
    team.members.map((m, idx) => ({ team, member: m, idx }))
  );

  const handlePassAction = async (
    teamId: string,
    memberIdx: number,
    status: 'NORMAL' | 'PRE_ALARME' | 'EMERGENCIA'
  ) => {
    const team = teams.find((t) => t.id === teamId);
    if (!team) return;
    const nextMembers = team.members.map((m, i) =>
      i === memberIdx ? { ...m, passStatus: status } : m
    );
    await saveTeam({ ...team, members: nextMembers });
    const mem = nextMembers[memberIdx];
    await logEvent('PASS', `PASS ${mem.passId} (${mem.fullName}) → ${status}.`);
    if (status === 'EMERGENCIA') {
      await triggerAlert({
        type: 'PASS_ACIONADO',
        severity: 'EMERGENCIA',
        title: `PASS ACIONADO — ${mem.fullName}`,
        message: `Equipe ${team.name} · Dispositivo ${mem.passId} em alarme de homem morto.`,
        teamId: team.id,
        teamName: team.name,
        firefighterName: mem.fullName,
        lastPosition: `${team.lat.toFixed(5)}, ${team.lng.toFixed(5)}`,
        equipmentInfo: `EPR ${mem.scbaId} · ${mem.currentPressure} bar`,
      });
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Controle EPR/SCBA, PASS &amp; Autonomia
          </h1>
          <p className="text-xs text-slate-400">
            Monitorização de pressões registradas, margem de retirada e dispositivos de homem morto (PASS).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-2 rounded-md border border-slate-700 bg-[#0F172A] px-3 py-1.5 text-xs text-slate-300">
            Consumo ref.:
            <input
              type="number"
              value={consumption}
              onChange={(e) => setConsumption(Math.max(20, Number(e.target.value)))}
              className="w-14 bg-[#070B12] border border-slate-700 rounded px-1.5 py-0.5 font-mono-tabular text-white"
            />
            L/min
          </label>
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-400" />}
            Áudio {soundEnabled ? 'Ativo' : 'Mudo'}
          </button>
          {activePassAlarm && (
            <button
              onClick={silenceAlarm}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-red-600 hover:bg-red-500 text-xs font-semibold text-white pass-emergency-glow"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              Silenciar Sirene
            </button>
          )}
        </div>
      </div>

      {/* Deployed Firefighters SCBA/PASS Table */}
      <div className="rounded-lg bg-[#0F172A] border border-slate-800 overflow-hidden">
        <div className="px-5 py-3 border-b border-slate-800 bg-[#0B1120] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white inline-flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-400" />
            Bombeiros Alocados em Equipes ({deployedRows.length})
          </h2>
          <span className="text-[11px] text-slate-400">
            Registro manual / telemetria identificada
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="py-2.5 px-4 font-medium">Equipe / Bombeiro</th>
                <th className="py-2.5 px-3 font-medium">EPR / Cilindro</th>
                <th className="py-2.5 px-3 font-medium text-right">Pressão (bar)</th>
                <th className="py-2.5 px-3 font-medium text-right">Autonomia útil</th>
                <th className="py-2.5 px-3 font-medium">Tempo Entrada</th>
                <th className="py-2.5 px-3 font-medium">Estado PASS</th>
                <th className="py-2.5 px-4 font-medium text-right">Acionamento</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {deployedRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Nenhum bombeiro alocado em equipes nesta ocorrência ainda.
                  </td>
                </tr>
              ) : (
                deployedRows.map(({ team, member, idx }) => {
                  const estMin = estimateMinutesRemaining(member.currentPressure, 50, 6.8, consumption);
                  const elapsedSec = team.entryTimestamp
                    ? Math.max(0, Math.floor((nowMs - team.entryTimestamp) / 1000))
                    : 0;
                  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
                  const ss = String(elapsedSec % 60).padStart(2, '0');
                  const isPassCrit = member.passStatus === 'EMERGENCIA';

                  return (
                    <tr
                      key={`${team.id}-${idx}`}
                      className={isPassCrit ? 'bg-red-950/50' : 'hover:bg-slate-800/40'}
                    >
                      <td className="py-3 px-4">
                        <div className="font-semibold text-white">
                          {member.rank} {member.fullName}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Equipe {team.name} · {member.roleInTeam}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-tabular text-slate-300">
                        {member.scbaId} · {member.cylinderNumber}
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular">
                        <span
                          className={
                            member.currentPressure <= 60
                              ? 'text-red-400 font-bold'
                              : member.currentPressure <= 120
                              ? 'text-amber-300 font-bold'
                              : 'text-emerald-400 font-semibold'
                          }
                        >
                          {member.currentPressure}
                        </span>
                        <span className="text-slate-500"> / {member.initialPressure}</span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular">
                        <span className={estMin <= 8 ? 'text-red-400 font-bold' : 'text-slate-200'}>
                          ~{estMin} min
                        </span>
                      </td>
                      <td className="py-3 px-3 font-mono-tabular text-slate-200">
                        {team.entryTimestamp ? `${mm}:${ss}` : '—'}
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-semibold ${
                            member.passStatus === 'EMERGENCIA'
                              ? 'text-red-400'
                              : member.passStatus === 'PRE_ALARME'
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                          }`}
                        >
                          {member.passStatus}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                        <button
                          onClick={() => handlePassAction(team.id, idx, 'NORMAL')}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200"
                        >
                          Normal
                        </button>
                        <button
                          onClick={() => handlePassAction(team.id, idx, 'PRE_ALARME')}
                          className="px-2 py-1 rounded bg-amber-950 hover:bg-amber-800 border border-amber-700 text-[11px] text-amber-200"
                        >
                          Pré
                        </button>
                        <button
                          onClick={() => handlePassAction(team.id, idx, 'EMERGENCIA')}
                          className="px-2 py-1 rounded bg-red-950 hover:bg-red-700 border border-red-600 text-[11px] font-semibold text-red-100"
                        >
                          EMERG.
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Registry Equipment Inspection Summary */}
      <div className="rounded-lg bg-[#0F172A] border border-slate-800 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-white inline-flex items-center gap-2">
          <Shield className="w-4 h-4 text-sky-400" />
          Inspeção de Conjuntos EPR Cadastrados ({firefighters.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {firefighters.map((f) => (
            <div key={f.id} className="rounded-md bg-[#070B12] border border-slate-800 p-3 text-xs space-y-1">
              <div className="font-semibold text-white truncate">
                {f.scbaId || 'Sem ID'} — {f.scbaBrand} {f.scbaModel}
              </div>
              <div className="text-slate-400 truncate">
                Atribuído a: {f.rank} {f.fullName}
              </div>
              <div className="flex justify-between font-mono-tabular pt-1 text-[11px]">
                <span>Carga: {f.initialPressure} bar</span>
                <span className={f.maskTestOk ? 'text-emerald-400' : 'text-red-400'}>
                  Vedação: {f.maskTestOk ? 'OK' : 'PEND.'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
