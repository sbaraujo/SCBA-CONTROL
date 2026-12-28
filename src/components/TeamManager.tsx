import React, { useEffect, useState } from 'react';
import {
  Users,
  Plus,
  Trash2,
  LogIn,
  LogOut,
  AlertTriangle,
  UserPlus,
  ArrowRightLeft,
  Clock,
  X,
} from 'lucide-react';
import { useSygma } from '../context/SygmaContext';
import {
  TEAM_STATUS_META,
  Team,
  TeamMemberAssignment,
  TeamOperationalStatus,
} from '../types/sygma';

const PRESET_TEAMS = [
  { name: 'ALFA', color: '#DC2626', mission: 'Combate' },
  { name: 'BRAVO', color: '#2563EB', mission: 'Busca e salvamento' },
  { name: 'CHARLIE', color: '#EAB308', mission: 'Segurança / Apoio' },
  { name: 'DELTA', color: '#16A34A', mission: 'Resgate técnico' },
  { name: 'RIT / FAST', color: '#F97316', mission: 'Equipe de reserva' },
  { name: 'ATMOSFERA', color: '#9333EA', mission: 'Monitorização atmosférica' },
];

function formatElapsed(entryTs?: number, nowMs?: number): string {
  if (!entryTs) return '00:00:00';
  const diff = Math.max(0, Math.floor(((nowMs || Date.now()) - entryTs) / 1000));
  const h = String(Math.floor(diff / 3600)).padStart(2, '0');
  const m = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  const s = String(diff % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

export const TeamManager: React.FC = () => {
  const {
    activeIncident,
    teams,
    firefighters,
    floors,
    saveTeam,
    deleteTeam,
    triggerAlert,
    logEvent,
  } = useSygma();

  const [nowMs, setNowMs] = useState(Date.now());
  const [showCreate, setShowCreate] = useState(false);
  const [teamName, setTeamName] = useState('ALFA');
  const [teamNumber, setTeamNumber] = useState('EQ-01');
  const [missionType, setMissionType] = useState('Combate');
  const [color, setColor] = useState('#DC2626');
  const [leaderName, setLeaderName] = useState('');
  const [unit, setUnit] = useState('');
  const [addMemberTeamId, setAddMemberTeamId] = useState<string | null>(null);
  const [selectedFfId, setSelectedFfId] = useState('');
  const [roleInTeam, setRoleInTeam] = useState('Combatente');

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!activeIncident) {
    return (
      <div className="p-8 text-center text-slate-400">
        Selecione ou abra uma ocorrência para gerenciar equipes.
      </div>
    );
  }

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamName.trim()) return;
    const offsetLat = (Math.random() - 0.5) * 0.0012;
    const offsetLng = (Math.random() - 0.5) * 0.0012;
    await saveTeam({
      name: teamName.trim().toUpperCase(),
      number: teamNumber.trim() || `EQ-0${teams.length + 1}`,
      missionType,
      color,
      leaderName: leaderName.trim() || 'A definir',
      unit: unit.trim() || 'Central',
      status: 'EM_PREPARACAO',
      mobilizedAt: new Date().toLocaleTimeString('pt-BR', { hour12: false }),
      locationSource: 'MANUAL',
      lastPositionAt: new Date().toLocaleTimeString('pt-BR', { hour12: false }),
      lat: activeIncident.lat + offsetLat,
      lng: activeIncident.lng + offsetLng,
      floorId: floors[0]?.id,
      floorX: 30 + (teams.length * 10) % 50,
      floorY: 40 + (teams.length * 8) % 40,
      pathHistory: [],
      floorPathHistory: [],
      members: [],
    });
    await logEvent('SISTEMA', `Equipe ${teamName.toUpperCase()} criada (${missionType}).`);
    setShowCreate(false);
  };

  const handleAddPreset = async (preset: (typeof PRESET_TEAMS)[number]) => {
    const offsetLat = (Math.random() - 0.5) * 0.0014;
    const offsetLng = (Math.random() - 0.5) * 0.0014;
    await saveTeam({
      name: preset.name,
      number: `EQ-0${teams.length + 1}`,
      missionType: preset.mission,
      color: preset.color,
      leaderName: 'A designar',
      unit: '1º Grupamento',
      status: 'EM_PREPARACAO',
      mobilizedAt: new Date().toLocaleTimeString('pt-BR', { hour12: false }),
      locationSource: 'MANUAL',
      lastPositionAt: new Date().toLocaleTimeString('pt-BR', { hour12: false }),
      lat: activeIncident.lat + offsetLat,
      lng: activeIncident.lng + offsetLng,
      floorId: floors[0]?.id,
      floorX: 25 + (teams.length * 12) % 55,
      floorY: 35 + (teams.length * 10) % 45,
      pathHistory: [],
      floorPathHistory: [],
      members: [],
    });
    await logEvent('SISTEMA', `Equipe padrão ${preset.name} (${preset.mission}) adicionada.`);
  };

  const handleStatusChange = async (team: Team, status: TeamOperationalStatus) => {
    const nowTime = new Date().toLocaleTimeString('pt-BR', { hour12: false });
    const updates: Partial<Team> = { status };
    if ((status === 'NO_INTERIOR' || status === 'EM_ATIVIDADE') && !team.entryTimestamp) {
      updates.entryTimestamp = Date.now();
      updates.entryAt = nowTime;
      await logEvent('ENTRADA', `Equipe ${team.name} entrou em operação (${nowTime}).`);
    } else if (status === 'FORA_OPERACAO' && team.entryTimestamp) {
      updates.exitAt = nowTime;
      await logEvent('SAIDA', `Equipe ${team.name} saiu da zona de risco (${nowTime}).`);
    } else if (status === 'EM_EMERGENCIA') {
      await triggerAlert({
        type: 'PASS_ACIONADO',
        severity: 'EMERGENCIA',
        title: `EMERGÊNCIA — Equipe ${team.name}`,
        message: `Status alterado para EMERGÊNCIA. Chefe: ${team.leaderName}.`,
        teamId: team.id,
        teamName: team.name,
        lastPosition: `${team.lat.toFixed(5)}, ${team.lng.toFixed(5)}`,
      });
    } else {
      await logEvent('SISTEMA', `Equipe ${team.name} → ${TEAM_STATUS_META[status].label}.`);
    }
    await saveTeam({ ...team, ...updates });
  };

  const handleUpdatePressure = async (team: Team, memberIdx: number, pressure: number) => {
    const nextMembers = team.members.map((m, idx) =>
      idx === memberIdx ? { ...m, currentPressure: pressure, lastCommTime: Date.now() } : m
    );
    await saveTeam({ ...team, members: nextMembers });
    const mem = nextMembers[memberIdx];
    await logEvent('PRESSAO', `${team.name} · ${mem.fullName}: ${pressure} bar informados.`);
    if (pressure <= 60) {
      await triggerAlert({
        type: 'PRESSAO_CRITICA',
        severity: pressure <= 40 ? 'EMERGENCIA' : 'CRITICO',
        title: `Pressão crítica — ${mem.fullName}`,
        message: `Equipe ${team.name} registrou ${pressure} bar (EPR ${mem.scbaId}).`,
        teamId: team.id,
        teamName: team.name,
        firefighterName: mem.fullName,
        equipmentInfo: `EPR ${mem.scbaId} · Cilindro ${mem.cylinderNumber}`,
      });
    }
  };

  const handleAssignMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const team = teams.find((t) => t.id === addMemberTeamId);
    const ff = firefighters.find((f) => f.id === selectedFfId);
    if (!team || !ff) return;
    if (team.members.some((m) => m.firefighterId === ff.id)) {
      setAddMemberTeamId(null);
      return;
    }
    const assignment: TeamMemberAssignment = {
      firefighterId: ff.id,
      fullName: ff.fullName,
      functionalId: ff.functionalId,
      documentId: ff.documentId,
      rank: ff.rank,
      unit: ff.unit,
      roleInTeam,
      scbaId: ff.scbaId || 'EPR-ND',
      cylinderNumber: ff.scbaSerial || ff.scbaId || 'CL-01',
      initialPressure: ff.initialPressure || 300,
      currentPressure: ff.currentPressure || 300,
      passId: ff.passId || 'PASS-ND',
      passStatus: ff.passStatus || 'NORMAL',
      radioId: ff.radioId || 'RAD-ND',
    };
    const nextMembers = [...team.members, assignment];
    await saveTeam({
      ...team,
      leaderName: roleInTeam === 'Chefe de Equipe' ? `${ff.rank} ${ff.fullName}` : team.leaderName,
      members: nextMembers,
    });
    await logEvent('SISTEMA', `${ff.rank} ${ff.fullName} integrado à equipe ${team.name}.`);
    setAddMemberTeamId(null);
    setSelectedFfId('');
  };

  const handleTransferMember = async (fromTeam: Team, memberIdx: number, toTeamId: string) => {
    const toTeam = teams.find((t) => t.id === toTeamId);
    if (!toTeam) return;
    const member = fromTeam.members[memberIdx];
    await saveTeam({
      ...fromTeam,
      members: fromTeam.members.filter((_, idx) => idx !== memberIdx),
    });
    await saveTeam({
      ...toTeam,
      members: [...toTeam.members, member],
    });
    await logEvent(
      'SISTEMA',
      `Transferência: ${member.fullName} de ${fromTeam.name} para ${toTeam.name}.`
    );
  };

  const inputClass =
    'w-full rounded-md bg-[#070B12] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500';

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Equipes &amp; Controle de Entrada
          </h1>
          <p className="text-xs text-slate-400">
            Ocorrência {activeIncident.number} · {teams.length} equipe(s) ativa(s) · Controle de pressões, tempos e PASS.
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
        >
          <Plus className="w-4 h-4" />
          Nova Equipe
        </button>
      </div>

      {/* Quick preset creation strip */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-slate-400 mr-1">Criar rápida:</span>
        {PRESET_TEAMS.map((p) => (
          <button
            key={p.name}
            onClick={() => handleAddPreset(p)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-700 bg-[#0F172A] hover:bg-slate-800 text-xs text-slate-200 whitespace-nowrap transition-colors"
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
            {p.name}
          </button>
        ))}
      </div>

      {teams.length === 0 ? (
        <div className="rounded-lg border border-slate-800 bg-[#0F172A] p-10 text-center space-y-2">
          <Users className="w-8 h-8 text-slate-500 mx-auto" />
          <p className="text-sm text-slate-300">
            Nenhuma equipe mobilizada para esta ocorrência.
          </p>
          <p className="text-xs text-slate-400">
            Use os atalhos acima (ALFA, BRAVO, CHARLIE, DELTA, RIT/FAST) ou clique em <strong>Nova Equipe</strong>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {teams.map((team) => {
            const meta = TEAM_STATUS_META[team.status];
            const isEmergency = team.status === 'EM_EMERGENCIA';
            const floorName = floors.find((f) => f.id === team.floorId)?.name;

            return (
              <div
                key={team.id}
                className={`rounded-lg bg-[#0F172A] border p-5 space-y-4 ${
                  isEmergency ? 'border-red-500 pass-emergency-glow' : 'border-slate-800'
                }`}
              >
                {/* Header */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-10 h-10 rounded-md flex items-center justify-center font-display text-lg font-bold text-white shrink-0"
                      style={{ backgroundColor: team.color }}
                    >
                      {team.name.slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-display text-2xl font-bold text-white leading-none">
                          {team.name}
                        </h3>
                        <span className="text-xs font-mono-tabular text-slate-400">
                          {team.number}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        {team.missionType} · Chefe: {team.leaderName}
                        {floorName ? ` · Piso: ${floorName}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="text-right">
                      <div className="text-[11px] text-slate-400 flex items-center justify-end gap-1">
                        <Clock className="w-3 h-3" /> Tempo missão
                      </div>
                      <div className="font-mono-tabular text-base font-bold text-amber-300">
                        {formatElapsed(team.entryTimestamp, nowMs)}
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        if (window.confirm(`Remover equipe ${team.name}?`)) deleteTeam(team.id);
                      }}
                      className="p-2 rounded hover:bg-red-950 text-slate-500 hover:text-red-400"
                      aria-label="Excluir equipe"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Operational status & quick actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 py-2 border-y border-slate-800">
                  <select
                    value={team.status}
                    onChange={(e) =>
                      handleStatusChange(team, e.target.value as TeamOperationalStatus)
                    }
                    className="rounded-md bg-[#070B12] border border-slate-700 px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none"
                    style={{ borderColor: meta.color }}
                  >
                    {Object.entries(TEAM_STATUS_META).map(([key, val]) => (
                      <option key={key} value={key}>
                        {val.label}
                      </option>
                    ))}
                  </select>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => handleStatusChange(team, 'NO_INTERIOR')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium bg-emerald-950/70 hover:bg-emerald-900 border border-emerald-700/60 text-emerald-200"
                    >
                      <LogIn className="w-3 h-3" /> Entrada
                    </button>
                    <button
                      onClick={() => handleStatusChange(team, 'FORA_OPERACAO')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-medium bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200"
                    >
                      <LogOut className="w-3 h-3" /> Saída
                    </button>
                    <button
                      onClick={() => handleStatusChange(team, 'EM_EMERGENCIA')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded text-xs font-semibold bg-red-950/80 hover:bg-red-800 border border-red-600 text-red-200"
                    >
                      <AlertTriangle className="w-3 h-3" /> PASS
                    </button>
                  </div>
                </div>

                {/* Members */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-300">
                      Integrantes ({team.members.length})
                    </span>
                    <button
                      onClick={() => setAddMemberTeamId(team.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Adicionar
                    </button>
                  </div>

                  {team.members.length === 0 ? (
                    <p className="text-xs text-slate-500 py-2">
                      Sem integrantes alocados. Clique em Adicionar para vincular bombeiros do banco.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-800/80">
                      {team.members.map((m, idx) => (
                        <div
                          key={`${m.firefighterId}-${idx}`}
                          className="py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-white">
                              {m.rank} {m.fullName}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono-tabular">
                              {m.roleInTeam} · EPR {m.scbaId} · PASS {m.passId} · Rádio {m.radioId}
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <label className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                              Bar:
                              <input
                                type="number"
                                defaultValue={m.currentPressure}
                                onBlur={(e) => {
                                  const v = Number(e.target.value);
                                  if (!Number.isNaN(v) && v !== m.currentPressure) {
                                    handleUpdatePressure(team, idx, v);
                                  }
                                }}
                                className={`w-16 rounded bg-[#070B12] border px-1.5 py-1 text-xs font-mono-tabular text-right ${
                                  m.currentPressure <= 60
                                    ? 'border-red-500 text-red-400'
                                    : m.currentPressure <= 120
                                    ? 'border-amber-500 text-amber-300'
                                    : 'border-slate-700 text-emerald-300'
                                }`}
                              />
                            </label>
                            {teams.length > 1 && (
                              <select
                                defaultValue=""
                                onChange={(e) => {
                                  if (e.target.value) handleTransferMember(team, idx, e.target.value);
                                }}
                                className="rounded bg-[#070B12] border border-slate-700 px-1.5 py-1 text-[11px] text-slate-300 max-w-[92px]"
                                title="Transferir para outra equipe"
                              >
                                <option value="">Mover...</option>
                                {teams
                                  .filter((other) => other.id !== team.id)
                                  .map((other) => (
                                    <option key={other.id} value={other.id}>
                                      {other.name}
                                    </option>
                                  ))}
                              </select>
                            )}
                            <button
                              onClick={() =>
                                saveTeam({
                                  ...team,
                                  members: team.members.filter((_, i) => i !== idx),
                                })
                              }
                              className="text-slate-500 hover:text-red-400 p-1"
                              title="Remover da equipe"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Timestamps & coordinates footer */}
                <div className="pt-2 border-t border-slate-800/80 flex flex-wrap justify-between gap-2 text-[11px] text-slate-400 font-mono-tabular">
                  <span>
                    Ent: {team.entryAt || '—'} · Saí: {team.exitAt || '—'}
                  </span>
                  <span>
                    {team.lat.toFixed(5)}, {team.lng.toFixed(5)} ({team.locationSource})
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Team Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-lg bg-[#0F172A] border border-slate-700 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-white">Nova Equipe</h2>
              <button onClick={() => setShowCreate(false)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateTeam} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Nome da Equipe *</label>
                  <input value={teamName} onChange={(e) => setTeamName(e.target.value)} className={inputClass} required />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Identificação</label>
                  <input value={teamNumber} onChange={(e) => setTeamNumber(e.target.value)} className={`${inputClass} font-mono-tabular`} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Missão / Função</label>
                  <input value={missionType} onChange={(e) => setMissionType(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Cor do PIN</label>
                  <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-full h-10 rounded bg-[#070B12] border border-slate-700 cursor-pointer" />
                </div>
              </div>
              <div>
                <label className="text-xs text-slate-300 block mb-1">Chefe da Equipe</label>
                <input value={leaderName} onChange={(e) => setLeaderName(e.target.value)} className={inputClass} />
              </div>
              <div>
                <label className="text-xs text-slate-300 block mb-1">Unidade de Origem</label>
                <input value={unit} onChange={(e) => setUnit(e.target.value)} className={inputClass} />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-xs rounded-md border border-slate-700 bg-slate-800 text-slate-200">
                  Cancelar
                </button>
                <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-md bg-emerald-600 hover:bg-emerald-500 text-white">
                  Criar Equipe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign Firefighter Modal */}
      {addMemberTeamId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-lg bg-[#0F172A] border border-slate-700 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold text-white inline-flex items-center gap-2">
                <ArrowRightLeft className="w-5 h-5 text-amber-400" />
                Alocar Bombeiro
              </h2>
              <button onClick={() => setAddMemberTeamId(null)} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            {firefighters.length === 0 ? (
              <p className="text-xs text-slate-300">
                Cadastre profissionais primeiro na aba <strong>Bombeiros</strong> para alocá-los em equipes.
              </p>
            ) : (
              <form onSubmit={handleAssignMember} className="space-y-3">
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Selecione o Bombeiro</label>
                  <select
                    required
                    value={selectedFfId}
                    onChange={(e) => setSelectedFfId(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">Escolher profissional...</option>
                    {firefighters.map((ff) => (
                      <option key={ff.id} value={ff.id}>
                        {ff.rank} {ff.fullName} ({ff.functionalId}) — EPR {ff.scbaId || 'ND'}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Função na Equipe</label>
                  <input
                    value={roleInTeam}
                    onChange={(e) => setRoleInTeam(e.target.value)}
                    className={inputClass}
                    placeholder="Ex: Chefe de Equipe, Combatente, Guia, Resgate"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setAddMemberTeamId(null)} className="px-4 py-2 text-xs rounded-md border border-slate-700 bg-slate-800 text-slate-200">
                    Cancelar
                  </button>
                  <button type="submit" className="px-5 py-2 text-xs font-semibold rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950">
                    Vincular à Equipe
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
