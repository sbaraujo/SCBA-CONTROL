import React, { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { Wind, Plus } from 'lucide-react';
import { useSygma } from '../context/SygmaContext';

export const AtmosphereView: React.FC = () => {
  const { activeIncident, gasReadings, floors, saveGasReading, profile } = useSygma();
  const [location, setLocation] = useState('Acesso Principal');
  const [floorName, setFloorName] = useState(floors[0]?.name || 'Térreo');
  const [instrumentId, setInstrumentId] = useState('MULTIGAS-01');
  const [o2, setO2] = useState(20.9);
  const [lel, setLel] = useState(0);
  const [co, setCo] = useState(0);
  const [h2s, setH2s] = useState(0);
  const [temp, setTemp] = useState(26);

  if (!activeIncident) {
    return (
      <div className="p-8 text-center text-slate-400">
        Selecione uma ocorrência para monitorização atmosférica.
      </div>
    );
  }

  const classify = (): 'NORMAL' | 'ATENCAO' | 'CRITICO' => {
    if (o2 < 19.5 || o2 > 23.5 || lel >= 10 || co >= 50 || h2s >= 15 || temp >= 60) {
      return 'CRITICO';
    }
    if (o2 < 20.0 || lel >= 5 || co >= 25 || h2s >= 5 || temp >= 45) {
      return 'ATENCAO';
    }
    return 'NORMAL';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const status = classify();
    await saveGasReading({
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour12: false }),
      epochMs: Date.now(),
      location: location.trim(),
      floorName,
      instrumentId: instrumentId.trim(),
      operatorName: profile?.displayName || 'Operador',
      o2: Number(o2),
      lel: Number(lel),
      co: Number(co),
      h2s: Number(h2s),
      temperatureC: Number(temp),
      source: 'MANUAL',
      status,
    });
  };

  const chartData = [...gasReadings].reverse().slice(-20);
  const latest = gasReadings[0];
  const inputClass =
    'w-full rounded-md bg-[#070B12] border border-slate-700 px-3 py-2 text-sm font-mono-tabular text-white focus:outline-none focus:border-amber-500';

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-white">
          Monitorização Atmosférica
        </h1>
        <p className="text-xs text-slate-400">
          Leituras de O₂, LEL, CO, H₂S e temperatura com geração automática de alerta crítico.
        </p>
      </div>

      {/* Latest KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: 'Oxigênio (O₂)', val: latest ? `${latest.o2}%` : '—', warn: latest && (latest.o2 < 19.5 || latest.o2 > 23.5) },
          { label: 'Inflamáveis (LEL)', val: latest ? `${latest.lel}%` : '—', warn: latest && latest.lel >= 10 },
          { label: 'CO (ppm)', val: latest ? `${latest.co}` : '—', warn: latest && latest.co >= 25 },
          { label: 'H₂S (ppm)', val: latest ? `${latest.h2s}` : '—', warn: latest && latest.h2s >= 10 },
          { label: 'Temperatura', val: latest ? `${latest.temperatureC} °C` : '—', warn: latest && latest.temperatureC >= 50 },
        ].map((k) => (
          <div
            key={k.label}
            className={`rounded-lg border p-4 bg-[#0F172A] ${
              k.warn ? 'border-red-500' : 'border-slate-800'
            }`}
          >
            <div className="text-[11px] text-slate-400">{k.label}</div>
            <div className={`font-mono-tabular text-2xl font-bold mt-1 ${k.warn ? 'text-red-400' : 'text-white'}`}>
              {k.val}
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 rounded-lg bg-[#0F172A] border border-slate-800 p-5 space-y-3"
        >
          <div className="flex items-center gap-2 font-display text-xl font-bold text-white">
            <Wind className="w-5 h-5 text-sky-400" />
            Nova Medição
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Local da Medição</label>
            <input value={location} onChange={(e) => setLocation(e.target.value)} className="w-full rounded bg-[#070B12] border border-slate-700 px-3 py-2 text-xs text-white" required />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Pavimento</label>
              <input value={floorName} onChange={(e) => setFloorName(e.target.value)} className="w-full rounded bg-[#070B12] border border-slate-700 px-2.5 py-2 text-xs text-white" />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">Instrumento</label>
              <input value={instrumentId} onChange={(e) => setInstrumentId(e.target.value)} className="w-full rounded bg-[#070B12] border border-slate-700 px-2.5 py-2 text-xs font-mono-tabular text-white" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">O₂ (%)</label>
              <input type="number" step="0.1" value={o2} onChange={(e) => setO2(Number(e.target.value))} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">LEL (%)</label>
              <input type="number" step="0.5" value={lel} onChange={(e) => setLel(Number(e.target.value))} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">CO (ppm)</label>
              <input type="number" value={co} onChange={(e) => setCo(Number(e.target.value))} className={inputClass} />
            </div>
            <div>
              <label className="text-[11px] text-slate-400 block mb-1">H₂S (ppm)</label>
              <input type="number" value={h2s} onChange={(e) => setH2s(Number(e.target.value))} className={inputClass} />
            </div>
          </div>
          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Temperatura (°C)</label>
            <input type="number" value={temp} onChange={(e) => setTemp(Number(e.target.value))} className={inputClass} />
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
          >
            <Plus className="w-4 h-4" />
            Registrar Leitura
          </button>
        </form>

        {/* Chart */}
        <div className="lg:col-span-8 rounded-lg bg-[#0F172A] border border-slate-800 p-5 flex flex-col">
          <div className="text-sm font-semibold text-white mb-4">
            Evolução Temporal de Gases
          </div>
          {chartData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-400 min-h-[240px]">
              Registre medições à esquerda para exibir o gráfico de tendência.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid stroke="#1E293B" strokeDasharray="3 3" />
                  <XAxis dataKey="timestamp" stroke="#94A3B8" fontSize={11} />
                  <YAxis stroke="#94A3B8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#334155',
                      fontSize: '12px',
                    }}
                  />
                  <Legend />
                  <Line type="monotone" dataKey="o2" name="O₂ (%)" stroke="#38BDF8" strokeWidth={2} />
                  <Line type="monotone" dataKey="lel" name="LEL (%)" stroke="#F59E0B" strokeWidth={2} />
                  <Line type="monotone" dataKey="co" name="CO (ppm)" stroke="#EF4444" strokeWidth={2} />
                  <Line type="monotone" dataKey="h2s" name="H₂S (ppm)" stroke="#A855F7" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* History Table */}
      {gasReadings.length > 0 && (
        <div className="rounded-lg bg-[#0F172A] border border-slate-800 overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 bg-[#0B1120]">
                <th className="py-2.5 px-4">Hora</th>
                <th className="py-2.5 px-3">Local / Piso</th>
                <th className="py-2.5 px-3 text-right">O₂ %</th>
                <th className="py-2.5 px-3 text-right">LEL %</th>
                <th className="py-2.5 px-3 text-right">CO ppm</th>
                <th className="py-2.5 px-3 text-right">H₂S ppm</th>
                <th className="py-2.5 px-3 text-right">Temp °C</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 font-mono-tabular">
              {gasReadings.map((r) => (
                <tr key={r.id}>
                  <td className="py-2 px-4 text-slate-300">{r.timestamp}</td>
                  <td className="py-2 px-3 font-sans text-white">{r.location} ({r.floorName})</td>
                  <td className="py-2 px-3 text-right">{r.o2}</td>
                  <td className="py-2 px-3 text-right">{r.lel}</td>
                  <td className="py-2 px-3 text-right">{r.co}</td>
                  <td className="py-2 px-3 text-right">{r.h2s}</td>
                  <td className="py-2 px-3 text-right">{r.temperatureC}</td>
                  <td className={`py-2 px-4 font-sans font-semibold ${r.status === 'CRITICO' ? 'text-red-400' : r.status === 'ATENCAO' ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {r.status}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
