import React from 'react';
import { FileDown, Printer, Shield, Users, ClipboardList, Lock } from 'lucide-react';
import { useSygma } from '../context/SygmaContext';
import { generateOperationalPdfReport, formatRoleName } from '../lib/pdfReport';
import { ROLE_LABELS, UserRole } from '../types/sygma';

export const ReportsView: React.FC = () => {
  const {
    activeCorp,
    activeIncident,
    teams,
    firefighters,
    gasReadings,
    alerts,
    events,
    guidelines,
    profile,
    user,
  } = useSygma();

  if (!activeIncident) {
    return (
      <div className="p-8 text-center text-slate-400">
        Selecione uma ocorrência para emitir relatórios operacionais em PDF.
      </div>
    );
  }

  const handleExportPdf = () => {
    generateOperationalPdfReport({
      corporation: activeCorp,
      incident: activeIncident,
      teams,
      firefighters,
      gasReadings,
      alerts,
      events,
      guidelines,
      generatedBy: profile?.displayName || user?.displayName || 'Comandante',
      generatedRole: formatRoleName(profile?.role),
    });
  };

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Relatórios Operacionais &amp; Exportação PDF
          </h1>
          <p className="text-xs text-slate-400">
            Documento completo com corporação, ocorrência, equipes, pressões, PASS, gases, cordas-guia e linha do tempo.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-white"
          >
            <Printer className="w-4 h-4" /> Imprimir
          </button>
          <button
            onClick={handleExportPdf}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-md bg-amber-500 hover:bg-amber-400 text-xs font-semibold text-slate-950"
          >
            <FileDown className="w-4 h-4" /> Exportar PDF Oficial
          </button>
        </div>
      </div>

      {/* Printable Preview Card */}
      <div className="rounded-lg bg-[#0F172A] border border-slate-800 p-6 space-y-5">
        <div className="flex flex-wrap justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <div className="font-display text-2xl font-bold text-amber-400">
              {activeCorp?.name || 'Corporação não configurada'}
            </div>
            <div className="text-xs text-slate-400">
              {activeCorp?.unit} · {activeCorp?.city}/{activeCorp?.state} ({activeCorp?.country})
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono-tabular text-sm font-bold text-white">
              Ocorrência {activeIncident.number}
            </div>
            <div className="text-xs text-slate-400">
              {activeIncident.date} {activeIncident.openTime} · {activeIncident.status}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="text-slate-400">Equipes Mobilizadas</div>
            <div className="font-mono-tabular text-2xl font-bold text-white">{teams.length}</div>
          </div>
          <div>
            <div className="text-slate-400">Bombeiros Alocados</div>
            <div className="font-mono-tabular text-2xl font-bold text-white">
              {teams.reduce((s, t) => s + t.members.length, 0)}
            </div>
          </div>
          <div>
            <div className="text-slate-400">Leituras Atmosféricas</div>
            <div className="font-mono-tabular text-2xl font-bold text-white">{gasReadings.length}</div>
          </div>
          <div>
            <div className="text-slate-400">Alertas Registrados</div>
            <div className="font-mono-tabular text-2xl font-bold text-amber-400">{alerts.length}</div>
          </div>
        </div>

        <div className="border-t border-slate-800 pt-4 space-y-2">
          <h3 className="text-xs font-semibold text-white">
            Linha do Tempo Consolidada ({events.length} eventos)
          </h3>
          <div className="max-h-72 overflow-y-auto divide-y divide-slate-800/80 text-xs">
            {events.length === 0 ? (
              <p className="text-slate-500 py-3">Nenhum evento registrado ainda.</p>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="py-2 flex flex-wrap justify-between gap-2">
                  <span className="text-slate-200">
                    <strong className="text-amber-300">[{ev.category}]</strong> {ev.description}
                  </span>
                  <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                    {ev.createdAt.slice(11, 19)} · {ev.userName} · {ev.syncState}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export const SettingsRbacView: React.FC = () => {
  const { profile, allUsers, auditLogs, updateUserRole, isOnline } = useSygma();
  const isAdmin = profile?.role === 'ADMIN_GERAL';

  return (
    <div className="p-4 sm:p-6 space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">
          Configurações, Segurança &amp; Controle de Acesso (RBAC)
        </h1>
        <p className="text-xs text-slate-400">
          Hierarquia em 7 níveis, isolamento de dados entre corporações, privacidade RGPD/LGPD e trilha de auditoria.
        </p>
      </div>

      {/* RBAC Matrix */}
      <section className="rounded-lg bg-[#0F172A] border border-slate-800 p-5 space-y-3">
        <div className="flex items-center gap-2 font-display text-xl font-bold text-white">
          <Shield className="w-5 h-5 text-amber-400" />
          Níveis Hierárquicos de Autorização
        </div>
        <div className="divide-y divide-slate-800 text-xs">
          {(Object.entries(ROLE_LABELS) as Array<[UserRole, (typeof ROLE_LABELS)[UserRole]]>).map(
            ([key, info]) => (
              <div key={key} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <span className="font-mono-tabular text-amber-400 font-semibold mr-2">
                    Nível {info.level}
                  </span>
                  <span className="font-semibold text-white">{info.label}</span>
                  {profile?.role === key && (
                    <span className="ml-2 text-emerald-400 font-medium">(Seu perfil atual)</span>
                  )}
                </div>
                <div className="text-slate-400 sm:text-right max-w-lg">{info.permissions}</div>
              </div>
            )
          )}
        </div>
      </section>

      {/* Admin Users Management */}
      {isAdmin && (
        <section className="rounded-lg bg-[#0F172A] border border-slate-800 p-5 space-y-3">
          <div className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <Users className="w-5 h-5 text-sky-400" />
            Gestão de Usuários e Permissões ({allUsers.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-2 px-3">Nome</th>
                  <th className="py-2 px-3">Unidade</th>
                  <th className="py-2 px-3">Corporação</th>
                  <th className="py-2 px-3">Nível / Papel</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {allUsers.map((u) => (
                  <tr key={u.uid}>
                    <td className="py-2 px-3 font-medium text-white">{u.displayName}</td>
                    <td className="py-2 px-3 text-slate-300">{u.unit || '—'}</td>
                    <td className="py-2 px-3 font-mono-tabular text-slate-400">{u.corpId}</td>
                    <td className="py-2 px-3">
                      <select
                        value={u.role}
                        onChange={(e) => updateUserRole(u.uid, e.target.value as UserRole)}
                        className="rounded bg-[#070B12] border border-slate-700 px-2 py-1 text-xs text-white"
                      >
                        {(Object.entries(ROLE_LABELS) as Array<[UserRole, (typeof ROLE_LABELS)[UserRole]]>).map(
                          ([k, v]) => (
                            <option key={k} value={k}>
                              N{v.level} — {v.label}
                            </option>
                          )
                        )}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Privacy & Offline status */}
      <section className="rounded-lg bg-[#0F172A] border border-slate-800 p-5 space-y-2 text-xs text-slate-300">
        <div className="flex items-center gap-2 font-display text-xl font-bold text-white mb-1">
          <Lock className="w-5 h-5 text-emerald-400" />
          Privacidade (RGPD / LGPD) &amp; Continuidade Offline
        </div>
        <p>
          • Dados pessoais (e-mail, telefone e documentos) são isolados em subcoleção privada acessível exclusivamente ao titular e ao Administrador Geral.
        </p>
        <p>
          • Cache local offline do Firestore e IndexedDB para plantas PDF ativos. Estado de conexão atual:{' '}
          <strong className={isOnline ? 'text-emerald-400' : 'text-amber-400'}>
            {isOnline ? 'Online e sincronizando' : 'Offline (dados salvos localmente)'}
          </strong>.
        </p>
        <p>
          • Autenticação segura via Google OAuth com verificação obrigatória de e-mail nas regras de segurança do banco de dados.
        </p>
      </section>

      {/* Immutable Audit Trail */}
      <section className="rounded-lg bg-[#0F172A] border border-slate-800 p-5 space-y-3">
        <div className="flex items-center gap-2 font-display text-xl font-bold text-white">
          <ClipboardList className="w-5 h-5 text-slate-300" />
          Registro Imutável de Auditoria ({auditLogs.length})
        </div>
        <div className="max-h-64 overflow-y-auto divide-y divide-slate-800/80 text-xs">
          {auditLogs.length === 0 ? (
            <p className="text-slate-500 py-3">Nenhuma entrada de auditoria registrada.</p>
          ) : (
            auditLogs.map((log) => (
              <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-mono-tabular text-amber-400 font-semibold mr-2">
                    {log.action}
                  </span>
                  <span className="text-slate-200">{log.detail}</span>
                </div>
                <span className="text-[11px] font-mono-tabular text-slate-400">
                  {log.createdAt.slice(0, 19).replace('T', ' ')} · {log.userName}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};
