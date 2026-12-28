import React, { useState } from 'react';
import { Building2, Flame, MapPin, Plus, Crosshair, Save, ArrowLeft } from 'lucide-react';
import { useSygma } from '../context/SygmaContext';
import {
  DEFAULT_INCIDENT_CATEGORIES,
  IncidentSeverity,
  IncidentStatus,
} from '../types/sygma';

interface Props {
  onComplete: () => void;
  onCancel?: () => void;
  editExisting?: boolean;
}

const CUSTOM_CATS_KEY = 'sygma_custom_incident_categories';

export const IncidentWizard: React.FC<Props> = ({
  onComplete,
  onCancel,
  editExisting = false,
}) => {
  const { activeCorp, activeIncident, saveCorporation, saveIncident, logEvent } = useSygma();

  const [categories, setCategories] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CUSTOM_CATS_KEY) || '[]');
      return Array.from(new Set([...DEFAULT_INCIDENT_CATEGORIES, ...saved]));
    } catch {
      return DEFAULT_INCIDENT_CATEGORIES;
    }
  });
  const [newCategory, setNewCategory] = useState('');
  const [saving, setSaving] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Corporation fields
  const [corpName, setCorpName] = useState(activeCorp?.name || 'Corpo de Bombeiros');
  const [corpCountry, setCorpCountry] = useState(activeCorp?.country || 'Brasil');
  const [corpState, setCorpState] = useState(activeCorp?.state || '');
  const [corpCity, setCorpCity] = useState(activeCorp?.city || '');
  const [corpUnit, setCorpUnit] = useState(activeCorp?.unit || '1º Grupamento');
  const [corpAddress, setCorpAddress] = useState(activeCorp?.address || '');
  const [corpPhone, setCorpPhone] = useState(activeCorp?.phone || '');
  const [corpCommander, setCorpCommander] = useState(activeCorp?.commander || '');
  const [corpLogo, setCorpLogo] = useState(activeCorp?.logoData || '');

  // Incident fields
  const now = new Date();
  const [number, setNumber] = useState(
    editExisting && activeIncident
      ? activeIncident.number
      : `OC-${now.getFullYear()}-${String(Math.floor(1000 + Math.random() * 9000))}`
  );
  const [title, setTitle] = useState(editExisting && activeIncident ? activeIncident.title : '');
  const [category, setCategory] = useState(
    editExisting && activeIncident ? activeIncident.category : 'Incêndio estrutural'
  );
  const [date, setDate] = useState(
    editExisting && activeIncident ? activeIncident.date : now.toISOString().slice(0, 10)
  );
  const [openTime, setOpenTime] = useState(
    editExisting && activeIncident
      ? activeIncident.openTime
      : now.toTimeString().slice(0, 5)
  );
  const [address, setAddress] = useState(editExisting && activeIncident ? activeIncident.address : '');
  const [city, setCity] = useState(editExisting && activeIncident ? activeIncident.city : corpCity);
  const [lat, setLat] = useState<string>(
    editExisting && activeIncident ? String(activeIncident.lat) : '-23.550520'
  );
  const [lng, setLng] = useState<string>(
    editExisting && activeIncident ? String(activeIncident.lng) : '-46.633308'
  );
  const [commander, setCommander] = useState(
    editExisting && activeIncident ? activeIncident.commander : corpCommander
  );
  const [description, setDescription] = useState(
    editExisting && activeIncident ? activeIncident.description : ''
  );
  const [severity, setSeverity] = useState<IncidentSeverity>(
    editExisting && activeIncident ? activeIncident.severity : 'ALTA'
  );
  const [status, setStatus] = useState<IncidentStatus>(
    editExisting && activeIncident ? activeIncident.status : 'ABERTA'
  );

  const handleAddCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (!categories.includes(trimmed)) {
      const next = [...categories, trimmed];
      setCategories(next);
      try {
        const custom = next.filter((c) => !DEFAULT_INCIDENT_CATEGORIES.includes(c));
        localStorage.setItem(CUSTOM_CATS_KEY, JSON.stringify(custom));
      } catch {
        // Ignore storage error
      }
    }
    setCategory(trimmed);
    setNewCategory('');
  };

  const handleGetGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('Geolocalização não suportada neste dispositivo.');
      return;
    }
    setGpsStatus('Obtendo coordenadas GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        setGpsStatus(`GPS obtido (precisão ±${Math.round(pos.coords.accuracy)} m).`);
      },
      () => {
        setGpsStatus('Não foi possível obter GPS. Informe latitude e longitude manualmente.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 28000) {
      setErrorMsg('Logotipo deve ter até 28 KB para sincronização rápida.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setCorpLogo(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!corpName.trim() || !title.trim() || !number.trim()) {
      setErrorMsg('Preencha nome da corporação, número e título da ocorrência.');
      return;
    }

    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    if (Number.isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      setErrorMsg('Latitude inválida (use intervalo -90 a 90 em WGS84).');
      return;
    }
    if (Number.isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      setErrorMsg('Longitude inválida (use intervalo -180 a 180 em WGS84).');
      return;
    }

    setSaving(true);
    try {
      const corp = await saveCorporation({
        id: activeCorp?.id,
        name: corpName.trim(),
        country: corpCountry.trim() || 'Brasil',
        state: corpState.trim(),
        city: corpCity.trim() || city.trim() || 'Não informado',
        unit: corpUnit.trim(),
        address: corpAddress.trim(),
        phone: corpPhone.trim(),
        commander: corpCommander.trim() || commander.trim(),
        logoData: corpLogo,
      });

      await saveIncident({
        id: editExisting && activeIncident ? activeIncident.id : undefined,
        corpId: corp.id,
        number: number.trim(),
        title: title.trim(),
        category,
        date,
        openTime,
        address: address.trim(),
        city: city.trim() || corpCity.trim(),
        lat: parsedLat,
        lng: parsedLng,
        commander: commander.trim() || corpCommander.trim() || 'Comandante de Operação',
        description: description.trim(),
        severity,
        status,
        closedAt: status === 'ENCERRADA' ? new Date().toISOString() : undefined,
      });

      await logEvent(
        'SISTEMA',
        editExisting
          ? `Dados da ocorrência ${number} atualizados (${status}).`
          : `Ocorrência ${number} (${title}) aberta sob comando de ${commander || corpCommander}.`
      );

      onComplete();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao salvar operação.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-md bg-[#070B12] border border-slate-700 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500';
  const labelClass = 'block text-xs font-medium text-slate-300 mb-1.5';

  return (
    <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            {editExisting ? 'Identificação da Ocorrência' : 'Nova Operação de Comando'}
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Cada ocorrência possui identificador único, coordenadas WGS84 e registros independentes.
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar
          </button>
        )}
      </div>

      {errorMsg && (
        <div className="rounded-md border border-red-700 bg-red-950/70 px-4 py-3 text-xs text-red-200">
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Corporation Identification */}
        <section className="rounded-lg bg-[#0F172A] border border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
            <Building2 className="w-5 h-5 text-amber-400" />
            <h2 className="font-display text-xl font-bold text-white">
              Identificação da Corporação
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className={labelClass}>Nome da Corporação *</label>
              <input
                value={corpName}
                onChange={(e) => setCorpName(e.target.value)}
                className={inputClass}
                placeholder="Ex: Corpo de Bombeiros Militar"
                required
              />
            </div>
            <div>
              <label className={labelClass}>Logotipo (PNG/SVG até 28KB)</label>
              <div className="flex items-center gap-2">
                {corpLogo && (
                  <img
                    src={corpLogo}
                    alt="Logo corporação"
                    className="w-10 h-10 rounded object-contain bg-slate-900 border border-slate-700 shrink-0"
                    referrerPolicy="no-referrer"
                  />
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="text-xs text-slate-300 file:mr-2 file:py-1.5 file:px-3 file:rounded file:border-0 file:bg-slate-800 file:text-slate-100 hover:file:bg-slate-700 w-full"
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>País *</label>
              <input
                value={corpCountry}
                onChange={(e) => setCorpCountry(e.target.value)}
                className={inputClass}
                placeholder="Brasil / Portugal"
              />
            </div>
            <div>
              <label className={labelClass}>Estado ou Distrito</label>
              <input
                value={corpState}
                onChange={(e) => setCorpState(e.target.value)}
                className={inputClass}
                placeholder="Ex: São Paulo / Lisboa"
              />
            </div>
            <div>
              <label className={labelClass}>Município *</label>
              <input
                value={corpCity}
                onChange={(e) => setCorpCity(e.target.value)}
                className={inputClass}
                placeholder="Ex: São Paulo"
              />
            </div>
            <div>
              <label className={labelClass}>Unidade Operacional</label>
              <input
                value={corpUnit}
                onChange={(e) => setCorpUnit(e.target.value)}
                className={inputClass}
                placeholder="Ex: 1º GB / Pelotão Alfa"
              />
            </div>
            <div>
              <label className={labelClass}>Endereço Institucional</label>
              <input
                value={corpAddress}
                onChange={(e) => setCorpAddress(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Telefone Operacional</label>
              <input
                value={corpPhone}
                onChange={(e) => setCorpPhone(e.target.value)}
                className={inputClass}
                placeholder="+55 ..."
              />
            </div>
            <div className="md:col-span-3">
              <label className={labelClass}>Responsável pela Operação</label>
              <input
                value={corpCommander}
                onChange={(e) => setCorpCommander(e.target.value)}
                className={inputClass}
                placeholder="Posto / Nome completo"
              />
            </div>
          </div>
        </section>

        {/* Incident Identification */}
        <section className="rounded-lg bg-[#0F172A] border border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-slate-800 pb-3">
            <Flame className="w-5 h-5 text-red-500" />
            <h2 className="font-display text-xl font-bold text-white">
              Identificação da Ocorrência
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className={labelClass}>Número da Ocorrência *</label>
              <input
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className={`${inputClass} font-mono-tabular`}
                required
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Nome ou Título da Ocorrência *</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className={inputClass}
                placeholder="Ex: Incêndio em Galpão Industrial — Setor Norte"
                required
              />
            </div>

            <div>
              <label className={labelClass}>Tipo de Ocorrência</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className={inputClass}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className={labelClass}>Criar Nova Categoria Personalizada</label>
              <div className="flex gap-2">
                <input
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className={inputClass}
                  placeholder="Ex: Resgate em altura eólica"
                />
                <button
                  type="button"
                  onClick={handleAddCategory}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-medium text-white whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar
                </button>
              </div>
            </div>

            <div>
              <label className={labelClass}>Data</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={`${inputClass} font-mono-tabular`}
              />
            </div>
            <div>
              <label className={labelClass}>Hora de Abertura</label>
              <input
                type="time"
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
                className={`${inputClass} font-mono-tabular`}
              />
            </div>
            <div>
              <label className={labelClass}>Responsável pelo Comando</label>
              <input
                value={commander}
                onChange={(e) => setCommander(e.target.value)}
                className={inputClass}
                placeholder="Ex: Maj. Carlos Silva"
              />
            </div>

            <div className="md:col-span-2">
              <label className={labelClass}>Endereço da Ocorrência</label>
              <input
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className={inputClass}
                placeholder="Rua, avenida, número ou referência"
              />
            </div>
            <div>
              <label className={labelClass}>Município</label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Latitude (WGS84)</label>
              <input
                value={lat}
                onChange={(e) => setLat(e.target.value)}
                className={`${inputClass} font-mono-tabular`}
                placeholder="-23.550520"
              />
            </div>
            <div>
              <label className={labelClass}>Longitude (WGS84)</label>
              <input
                value={lng}
                onChange={(e) => setLng(e.target.value)}
                className={`${inputClass} font-mono-tabular`}
                placeholder="-46.633308"
              />
            </div>
            <div className="flex flex-col justify-end">
              <button
                type="button"
                onClick={handleGetGps}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-sky-600/70 bg-sky-950/60 hover:bg-sky-900/70 text-sky-200 text-xs font-semibold transition-colors"
              >
                <Crosshair className="w-4 h-4" />
                Capturar GPS do Dispositivo
              </button>
              {gpsStatus && (
                <p className="text-[11px] text-sky-300 mt-1 flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {gpsStatus}
                </p>
              )}
            </div>

            <div>
              <label className={labelClass}>Nível de Gravidade</label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
                className={inputClass}
              >
                <option value="BAIXA">Baixa</option>
                <option value="MEDIA">Média</option>
                <option value="ALTA">Alta</option>
                <option value="CRITICA">Crítica</option>
                <option value="CATASTROFICA">Catastrófica</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>Estado da Ocorrência</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as IncidentStatus)}
                className={inputClass}
              >
                <option value="ABERTA">Aberta</option>
                <option value="EM_ANDAMENTO">Em andamento</option>
                <option value="CONTROLADA">Controlada</option>
                <option value="ENCERRADA">Encerrada</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className={labelClass}>Descrição Inicial</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={inputClass}
                placeholder="Cenário inicial, vítimas suspeitas, riscos conhecidos, produtos perigosos, acessos disponíveis..."
              />
            </div>
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="px-5 py-2.5 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-sm font-medium text-slate-200"
            >
              Cancelar
            </button>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving
              ? 'Salvando...'
              : editExisting
              ? 'Atualizar Ocorrência'
              : 'Abrir Ocorrência e Ir ao Comando'}
          </button>
        </div>
      </form>
    </div>
  );
};
