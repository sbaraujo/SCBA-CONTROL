import React from 'react';
import {
  Map,
  Layers,
  Users,
  ShieldAlert,
  Wind,
  AlertTriangle,
  FileDown,
  Clock,
  Anchor,
  ArrowRight,
} from 'lucide-react';
import { useSygma } from '../context/SygmaContext';
import { ActiveModule, TEAM_STATUS_META } from '../types/sygma';

export const CommanderDashboard: React.FC<{ onNavigate: (m: ActiveModule) => void }> = ({
  onNavigate,
}) => {
  const {
    activeCorp,
    activeIncident,
    teams,
    floors,
    gasReadings,
    alerts,
    events,
    guidelines,
  } = useSygma();

  if (!activeIncident) {
    return (
      <div className="p-8 text-center text-slate-400">
        Nenhuma ocorrência selecionada. Abra ou crie uma operação.
      </div>
    );
  }

  const totalMembers = teams.reduce((sum, t) => sum + t.members.length, 0);
  const insideCount = teams.filter(
    (t) => t.status === 'NO_INTERIOR' || t.status === 'EM_ATIVIDADE' || t.status === 'EM_RESGATE'
  ).length;
  const activeAlerts = alerts.filter((a) => !a.acknowledged);
  const latestGas = gasReadings[0];

  return (
    <div className="p-4 sm:p-6 space-y-6">
      {/* Header summary */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <div className="text-xs text-amber-400 font-medium">
            {activeCorp?.name || 'Corporação'} · {activeIncident.category}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
            {activeIncident.number} — {activeIncident.title}
          </h1>
          <div className="text-xs text-slate-400 mt-1 font-mono-tabular">
            {activeIncident.address || 'Endereço não informado'}, {activeIncident.city} · WGS84{' '}
            {activeIncident.lat.toFixed(5)}, {activeIncident.lng.toFixed(5)} · Cmdt:{' '}
            {activeIncident.commander}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => onNavigate('map')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold"
          >
            <Map className="w-4 h-4" /> Abrir Mapa Tático
          </button>
          <button
            onClick={() => onNavigate('floors')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium"
          >
            <Layers className="w-4 h-4" /> Plantas PDF
          </button>
        </div>
      </div>

      {/* Active Emergency Banner (real state only) */}
      {activeAlerts.length > 0 && (
        <button
          onClick={() => onNavigate('alerts')}
          className="w-full text-left rounded-lg border border-red-500 bg-red-950/70 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 pass-emergency-glow"
        >
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-300 shrink-0" />
            <div>
              <div className="text-sm font-bold text-white">
                {activeAlerts.length} Alerta(s) Ativo(s) — {activeAlerts[0].title}
              </div>
              <div className="text-xs text-red-200">{activeAlerts[0].message}</div>
            </div>
          </div>
          <span className="text-xs font-semibold text-white inline-flex items-center gap-1">
            Gerenciar agora <ArrowRight className="w-3.5 h-3.5" />
          </span>
        </button>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          onClick={() => onNavigate('teams')}
          className="text-left rounded-lg bg-[#0F172A] border border-slate-800 hover:border-slate-600 p-4 transition-colors"
        >
          <div className="text-xs text-slate-400">Equipes no Interior / Total</div>
          <div className="font-mono-tabular text-3xl font-bold text-white mt-1">
            {insideCount}
            <span className="text-slate-500 text-xl"> / {teams.length}</span>
          </div>
          <div className="text-[11px] text-emerald-400 mt-1">{totalMembers} bombeiro(s) alocado(s)</div>
        </button>

        <button
          onClick={() => onNavigate('floors')}
          className="text-left rounded-lg bg-[#0F172A] border border-slate-800 hover:border-slate-600 p-4 transition-colors"
        >
          <div className="text-xs text-slate-400">Plantas &amp; Pavimentos</div>
          <div className="font-mono-tabular text-3xl font-bold text-white mt-1">
            {floors.length}
          </div>
          <div className="text-[11px] text-sky-400 mt-1">
            {floors.filter((f) => f.scaleCalibrated).length} calibrado(s)
          </div>
        </button>

        <button
          onClick={() => onNavigate('atmosphere')}
          className="text-left rounded-lg bg-[#0F172A] border border-slate-800 hover:border-slate-600 p-4 transition-colors"
        >
          <div className="text-xs text-slate-400">Atmosfera (Última leitura)</div>
          <div className="font-mono-tabular text-2xl font-bold text-white mt-1">
            {latestGas ? `O₂ ${latestGas.o2}%` : 'Sem leitura'}
          </div>
          <div
            className={`text-[11px] mt-1 ${
              latestGas?.status === 'CRITICO'
                ? 'text-red-400'
                : latestGas?.status === 'ATENCAO'
                ? 'text-amber-400'
                : 'text-slate-400'
            }`}
          >
            {latestGas ? `LEL ${latestGas.lel}% · CO ${latestGas.co} ppm` : 'Clique para registrar'}
          </div>
        </button>

        <button
          onClick={() => onNavigate('alerts')}
          className="text-left rounded-lg bg-[#0F172A] border border-slate-800 hover:border-slate-600 p-4 transition-colors"
        >
          <div className="text-xs text-slate-400">Alertas / Gravidade</div>
          <div
            className={`font-mono-tabular text-3xl font-bold mt-1 ${
              activeAlerts.length > 0 ? 'text-red-400' : 'text-white'
            }`}
          >
            {activeAlerts.length}
          </div>
          <div className="text-[11px] text-amber-300 mt-1">
            Gravidade: {activeIncident.severity} · {activeIncident.status.replace('_', ' ')}
          </div>
        </button>
      </div>

      {/* Main 2-column command view */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Teams accountability board */}
        <section className="lg:col-span-7 rounded-lg bg-[#0F172A] border border-slate-800 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between bg-[#0B1120]">
            <h2 className="text-sm font-semibold text-white inline-flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-400" />
              Quadro de Controle de Entrada
            </h2>
            <button
              onClick={() => onNavigate('teams')}
              className="text-xs text-amber-400 hover:text-amber-300 font-medium"
            >
              Gerenciar equipes →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2.5 px-4">Equipe</th>
                  <th className="py-2.5 px-3 text-right">Membros</th>
                  <th className="py-2.5 px-3">Piso</th>
                  <th className="py-2.5 px-3">Entrada</th>
                  <th className="py-2.5 px-4">Situação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {teams.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      Nenhuma equipe mobilizada. Acesse <strong>Equipes</strong> para adicionar Alfa, Bravo, Charlie ou RIT.
                    </td>
                  </tr>
                ) : (
                  teams.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-semibold text-white flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: t.color }}
                        />
                        {t.name}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono-tabular text-slate-200">
                        {t.members.length}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">
                        {floors.find((f) => f.id === t.floorId)?.name || 'Externo'}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-slate-300">
                        {t.entryAt || '—'}
                      </td>
                      <td className="py-2.5 px-4 font-medium" style={{ color: TEAM_STATUS_META[t.status].color }}>
                        {TEAM_STATUS_META[t.status].label}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Recent operational timeline */}
        <section className="lg:col-span-5 rounded-lg bg-[#0F172A] border border-slate-800 flex flex-col">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between bg-[#0B1120]">
            <h2 className="text-sm font-semibold text-white inline-flex items-center gap-2">
              <Clock className="w-4 h-4 text-sky-400" />
              Eventos Recentes
            </h2>
            <span className="text-[11px] font-mono-tabular text-slate-400">
              {events.length} reg.
            </span>
          </div>
          <div className="p-4 space-y-2.5 max-h-72 overflow-y-auto text-xs flex-1">
            {events.length === 0 ? (
              <p className="text-slate-500 py-4 text-center">Aguardando eventos operacionais.</p>
            ) : (
              events.slice(0, 12).map((ev) => (
                <div key={ev.id} className="border-b border-slate-800/70 pb-2 last:border-0">
                  <div className="flex justify-between gap-2 text-[10px] font-mono-tabular text-slate-400">
                    <span className="text-amber-400 font-semibold">{ev.category}</span>
                    <span>{ev.createdAt.slice(11, 19)}</span>
                  </div>
                  <div className="text-slate-200 mt-0.5">{ev.description}</div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      {/* Quick Operational Modules Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { id: 'scba' as ActiveModule, label: 'EPR / PASS', sub: 'Autonomia e homem morto', icon: ShieldAlert },
          { id: 'guidelines' as ActiveModule, label: 'Cordas-Guia', sub: `${guidelines.length} linha(s) ativa(s)`, icon: Anchor },
          { id: 'atmosphere' as ActiveModule, label: 'Gases', sub: 'O₂, LEL, CO, H₂S', icon: Wind },
          { id: 'reports' as ActiveModule, label: 'Relatório PDF', sub: 'Exportar ocorrência', icon: FileDown },
        ].map(({ id, label, sub, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onNavigate(id)}
            className="text-left rounded-lg bg-[#0F172A] border border-slate-800 hover:border-amber-500/70 p-4 flex items-center gap-3 transition-colors"
          >
            <Icon className="w-5 h-5 text-amber-400 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">{label}</div>
              <div className="text-[11px] text-slate-400 truncate">{sub}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};
