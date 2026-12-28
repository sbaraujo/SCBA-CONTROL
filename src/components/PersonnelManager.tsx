import React, { useState } from 'react';
import {
  UserPlus,
  Upload,
  Download,
  Search,
  Eye,
  EyeOff,
  Trash2,
  Edit3,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useSygma } from '../context/SygmaContext';
import { Firefighter } from '../types/sygma';

const EMPTY_FF: Omit<Firefighter, 'id' | 'ownerId' | 'corpId'> = {
  fullName: '',
  functionalId: '',
  documentId: '',
  professionalNumber: '',
  issuingCountry: 'Brasil',
  unit: '',
  rank: 'Soldado',
  role: 'Combate',
  specialties: ['Incêndio estrutural'],
  certifications: '',
  trainingValidUntil: '',
  fitForDuty: true,
  scbaId: '',
  scbaBrand: 'Scott',
  scbaModel: '4.5',
  scbaSerial: '',
  cylinderCapacity: 6.8,
  initialPressure: 300,
  currentPressure: 300,
  withdrawalPressure: 60,
  regulatorStatus: 'OK',
  maskTestOk: true,
  scbaExpiry: '',
  passId: '',
  passStatus: 'NORMAL',
  passPreTestOk: true,
  radioId: '',
};

export const PersonnelManager: React.FC = () => {
  const { firefighters, saveFirefighter, deleteFirefighter, activeCorp, logAudit } = useSygma();
  const [search, setSearch] = useState('');
  const [showSensitive, setShowSensitive] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Firefighter, 'id' | 'ownerId' | 'corpId'>>(EMPTY_FF);
  const [specInput, setSpecInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const filtered = firefighters.filter((f) => {
    const q = search.toLowerCase();
    return (
      !q ||
      f.fullName.toLowerCase().includes(q) ||
      f.functionalId.toLowerCase().includes(q) ||
      (f.unit || '').toLowerCase().includes(q) ||
      (f.scbaId || '').toLowerCase().includes(q)
    );
  });

  const openNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FF, unit: activeCorp?.unit || '' });
    setSpecInput('Incêndio estrutural');
    setModalOpen(true);
  };

  const openEdit = (f: Firefighter) => {
    setEditingId(f.id);
    setForm({
      fullName: f.fullName,
      functionalId: f.functionalId,
      documentId: f.documentId || '',
      professionalNumber: f.professionalNumber || '',
      issuingCountry: f.issuingCountry || 'Brasil',
      unit: f.unit || '',
      rank: f.rank || '',
      role: f.role || '',
      specialties: f.specialties || [],
      certifications: f.certifications || '',
      trainingValidUntil: f.trainingValidUntil || '',
      fitForDuty: f.fitForDuty ?? true,
      scbaId: f.scbaId || '',
      scbaBrand: f.scbaBrand || '',
      scbaModel: f.scbaModel || '',
      scbaSerial: f.scbaSerial || '',
      cylinderCapacity: f.cylinderCapacity || 6.8,
      initialPressure: f.initialPressure || 300,
      currentPressure: f.currentPressure || 300,
      withdrawalPressure: f.withdrawalPressure || 60,
      regulatorStatus: f.regulatorStatus || 'OK',
      maskTestOk: f.maskTestOk ?? true,
      scbaExpiry: f.scbaExpiry || '',
      passId: f.passId || '',
      passStatus: f.passStatus || 'NORMAL',
      passPreTestOk: f.passPreTestOk ?? true,
      radioId: f.radioId || '',
    });
    setSpecInput((f.specialties || []).join(', '));
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.functionalId.trim()) return;
    const specialties = specInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 15);
    await saveFirefighter({
      ...form,
      id: editingId || undefined,
      specialties,
    });
    await logAudit(
      editingId ? 'EDITAR_BOMBEIRO' : 'CADASTRAR_BOMBEIRO',
      `${form.rank} ${form.fullName} (ID: ${form.functionalId})`
    );
    setModalOpen(false);
    setFeedback(`Profissional ${form.fullName} salvo no banco reutilizável.`);
    window.setTimeout(() => setFeedback(null), 4000);
  };

  const handleDownloadTemplate = () => {
    const csv =
      'nome_completo,id_funcional,rg_opcional,unidade,posto,funcao,especialidades,epr_id,pass_id,radio_id\n' +
      'Carlos Eduardo Mendes,BM-1042,,1º GB,Sargento,Chefe de Equipe,Combate|Resgate,EPR-01,PASS-01,RAD-01\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'SYGMA_modelo_bombeiros.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    let count = 0;
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      if (cols.length < 2 || !cols[0] || !cols[1]) continue;
      await saveFirefighter({
        ...EMPTY_FF,
        fullName: cols[0],
        functionalId: cols[1],
        documentId: cols[2] || '',
        unit: cols[3] || activeCorp?.unit || '',
        rank: cols[4] || 'Bombeiro',
        role: cols[5] || 'Combate',
        specialties: cols[6] ? cols[6].split('|').map((s) => s.trim()) : [],
        scbaId: cols[7] || `EPR-${100 + i}`,
        passId: cols[8] || `PASS-${100 + i}`,
        radioId: cols[9] || `RAD-${100 + i}`,
      });
      count++;
    }
    setFeedback(`${count} profissional(is) importado(s) do CSV.`);
    e.target.value = '';
    window.setTimeout(() => setFeedback(null), 5000);
  };

  const maskDoc = (val?: string) => {
    if (!val) return '—';
    if (showSensitive) return val;
    return `•••${val.slice(-3)}`;
  };

  const inputClass =
    'w-full rounded-md bg-[#070B12] border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500';

  return (
    <div className="p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Banco de Bombeiros &amp; Profissionais
          </h1>
          <p className="text-xs text-slate-400">
            Cadastro reutilizável entre ocorrências · Documentos pessoais protegidos (LGPD / RGPD).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowSensitive((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 whitespace-nowrap"
          >
            {showSensitive ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            {showSensitive ? 'Ocultar Docs' : 'Exibir Docs'}
          </button>
          <button
            onClick={handleDownloadTemplate}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Modelo CSV
          </button>
          <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-sky-700/70 bg-sky-950/60 hover:bg-sky-900/60 text-xs font-medium text-sky-200 cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            Importar CSV
            <input type="file" accept=".csv" onChange={handleImportCsv} className="hidden" />
          </label>
          <button
            onClick={openNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white whitespace-nowrap"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Novo Bombeiro
          </button>
        </div>
      </div>

      {feedback && (
        <div className="rounded-md border border-emerald-700 bg-emerald-950/60 px-4 py-2.5 text-xs text-emerald-200">
          {feedback}
        </div>
      )}

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome, matrícula, unidade ou EPR..."
          className="w-full pl-9 pr-3 py-2 rounded-md bg-[#0F172A] border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
        />
      </div>

      {/* Responsive Table */}
      <div className="rounded-lg bg-[#0F172A] border border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 bg-[#0B1120]">
                <th className="py-3 px-4 font-medium">Profissional</th>
                <th className="py-3 px-3 font-medium">ID Funcional</th>
                <th className="py-3 px-3 font-medium">RG / Doc.</th>
                <th className="py-3 px-3 font-medium">Unidade / Função</th>
                <th className="py-3 px-3 font-medium">EPR / SCBA</th>
                <th className="py-3 px-3 font-medium">PASS / Rádio</th>
                <th className="py-3 px-3 font-medium">Aptidão</th>
                <th className="py-3 px-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-400">
                    Nenhum bombeiro cadastrado ainda. Use <strong>Novo Bombeiro</strong> ou <strong>Importar CSV</strong> para começar.
                  </td>
                </tr>
              ) : (
                filtered.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">
                        {f.rank} {f.fullName}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {(f.specialties || []).join(' · ') || 'Geral'}
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono-tabular text-slate-200">{f.functionalId}</td>
                    <td className="py-3 px-3 font-mono-tabular text-slate-400">
                      {maskDoc(f.documentId)}
                    </td>
                    <td className="py-3 px-3 text-slate-300">
                      <div>{f.unit || '—'}</div>
                      <div className="text-[11px] text-slate-400">{f.role || '—'}</div>
                    </td>
                    <td className="py-3 px-3 font-mono-tabular text-slate-200">
                      <div>{f.scbaId || '—'}</div>
                      <div className="text-[11px] text-slate-400">
                        {f.currentPressure}/{f.initialPressure} bar
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono-tabular text-slate-200">
                      <div>{f.passId || '—'}</div>
                      <div className="text-[11px] text-slate-400">{f.radioId || '—'}</div>
                    </td>
                    <td className="py-3 px-3">
                      <span className={f.fitForDuty ? 'text-emerald-400 font-medium' : 'text-red-400 font-medium'}>
                        {f.fitForDuty ? 'Apto' : 'Restrito'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        onClick={() => openEdit(f)}
                        className="p-1.5 rounded hover:bg-slate-700 text-slate-300 hover:text-white mr-1"
                        aria-label="Editar"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Remover ${f.fullName} do banco?`)) {
                            deleteFirefighter(f.id);
                          }
                        }}
                        className="p-1.5 rounded hover:bg-red-950 text-slate-400 hover:text-red-400"
                        aria-label="Excluir"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto">
          <div className="w-full max-w-3xl rounded-lg bg-[#0F172A] border border-slate-700 my-6">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-amber-400" />
                <h2 className="font-display text-2xl font-bold text-white">
                  {editingId ? 'Editar Profissional' : 'Cadastrar Bombeiro'}
                </h2>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="text-xs text-slate-300 block mb-1">Nome Completo *</label>
                  <input
                    required
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">ID Funcional / Matrícula *</label>
                  <input
                    required
                    value={form.functionalId}
                    onChange={(e) => setForm({ ...form, functionalId: e.target.value })}
                    className={`${inputClass} font-mono-tabular`}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">RG / Doc. (Opcional · Restrito)</label>
                  <input
                    value={form.documentId}
                    onChange={(e) => setForm({ ...form, documentId: e.target.value })}
                    className={`${inputClass} font-mono-tabular`}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Nº Profissional</label>
                  <input
                    value={form.professionalNumber}
                    onChange={(e) => setForm({ ...form, professionalNumber: e.target.value })}
                    className={`${inputClass} font-mono-tabular`}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">País Emissor</label>
                  <input
                    value={form.issuingCountry}
                    onChange={(e) => setForm({ ...form, issuingCountry: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Unidade / Corporação</label>
                  <input
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Posto ou Graduação</label>
                  <input
                    value={form.rank}
                    onChange={(e) => setForm({ ...form, rank: e.target.value })}
                    className={inputClass}
                    placeholder="Ex: Sargento, Cabo, Soldado"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Função Operacional</label>
                  <input
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className={inputClass}
                    placeholder="Ex: Combate, Busca, RIT"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs text-slate-300 block mb-1">Especialidades (separadas por vírgula)</label>
                  <input
                    value={specInput}
                    onChange={(e) => setSpecInput(e.target.value)}
                    className={inputClass}
                    placeholder="Resgate vertical, Espaço confinado, HazMat"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Validade do Treinamento</label>
                  <input
                    type="date"
                    value={form.trainingValidUntil}
                    onChange={(e) => setForm({ ...form, trainingValidUntil: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div className="sm:col-span-3 pt-2 border-t border-slate-800 text-xs font-semibold text-amber-400">
                  Equipamento Respiratório (EPR/SCBA), PASS &amp; Comunicação
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">ID / Nº Cilindro EPR</label>
                  <input
                    value={form.scbaId}
                    onChange={(e) => setForm({ ...form, scbaId: e.target.value })}
                    className={`${inputClass} font-mono-tabular`}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Fabricante / Modelo</label>
                  <input
                    value={`${form.scbaBrand} ${form.scbaModel}`.trim()}
                    onChange={(e) => {
                      const [brand, ...rest] = e.target.value.split(' ');
                      setForm({ ...form, scbaBrand: brand || '', scbaModel: rest.join(' ') });
                    }}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">Pressão Inicial (bar)</label>
                  <input
                    type="number"
                    value={form.initialPressure}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        initialPressure: Number(e.target.value),
                        currentPressure: Number(e.target.value),
                      })
                    }
                    className={`${inputClass} font-mono-tabular`}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">ID PASS (Homem Morto)</label>
                  <input
                    value={form.passId}
                    onChange={(e) => setForm({ ...form, passId: e.target.value })}
                    className={`${inputClass} font-mono-tabular`}
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-300 block mb-1">ID Rádio</label>
                  <input
                    value={form.radioId}
                    onChange={(e) => setForm({ ...form, radioId: e.target.value })}
                    className={`${inputClass} font-mono-tabular`}
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.fitForDuty}
                      onChange={(e) => setForm({ ...form, fitForDuty: e.target.checked })}
                      className="accent-emerald-500"
                    />
                    Apto operacionalmente
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-md border border-slate-700 bg-slate-800 text-xs text-slate-200"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
                >
                  Salvar Profissional
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
