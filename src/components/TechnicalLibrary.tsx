import React, { useState } from 'react';
import { ArrowLeft, ShieldAlert, CheckSquare, Calculator } from 'lucide-react';

const SCBA_DIAGRAM = '/assets/aistudio/Gemini_Generated_Image_720a0e7f2097b405_178ae78d.jpeg';

const PRE_ENTRY_CHECKLIST = [
  'Inspeção visual do cilindro de alta pressão (validade hidrostática e integridade da fibra).',
  'Pressão inicial mínima verificada no manômetro (recomendado >= 90% da carga nominal).',
  'Teste de vedação positiva e negativa da peça facial (máscara).',
  'Teste de válvula de exalação, redutor de primeiro estágio e mangueira de baixa pressão.',
  'Teste funcional e sonoro do dispositivo PASS (pré-alarme e emergência manual).',
  'Teste de rádio e canal tático definido com o Controlador Externo.',
  'Cinta de segurança / alça de resgate e cinto abdominal ajustados.',
];

export const TechnicalLibrary: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const [capacityL, setCapacityL] = useState(6.8);
  const [pressureBar, setPressureBar] = useState(300);
  const [reserveBar, setReserveBar] = useState(50);
  const [consumptionLMin, setConsumptionLMin] = useState(50);

  const totalAirL = capacityL * pressureBar;
  const usableAirL = Math.max(0, capacityL * (pressureBar - reserveBar));
  const estMinutesTotal = Math.round(totalAirL / Math.max(10, consumptionLMin));
  const estMinutesWithdrawal = Math.round(usableAirL / Math.max(10, consumptionLMin));

  const toggle = (idx: number) => setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }));

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white">
            Biblioteca Técnica &amp; Referência EPR/SCBA
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Anatomia do equipamento respiratório autônomo, calculadora de autonomia e protocolo de linhas-guia.
          </p>
        </div>
        {onBack && (
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-100"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Voltar
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Annotated SCBA diagram from user attachment */}
        <div className="lg:col-span-7 rounded-lg bg-[#05070B] border border-slate-800 p-4 flex flex-col">
          <div className="text-xs font-semibold text-amber-400 mb-3">
            Diagrama Técnico — Componentes do Conjunto EPR/SCBA
          </div>
          <div className="flex-1 flex items-center justify-center overflow-hidden rounded-md bg-black">
            <img
              src={SCBA_DIAGRAM}
              alt="Diagrama anatômico do EPR SCBA com peça facial, cilindro, manômetro e dispositivo PASS"
              referrerPolicy="no-referrer"
              className="w-full h-auto max-h-[640px] object-contain"
            />
          </div>
        </div>

        {/* Right column: Autonomy calculator + Pre-entry checklist + Rope signals */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <section className="rounded-lg bg-[#0F172A] border border-slate-800 p-5 space-y-4">
            <div className="flex items-center gap-2 text-white font-display text-xl font-bold">
              <Calculator className="w-5 h-5 text-amber-400" />
              Calculadora de Autonomia de Ar
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Volume cilindro (L)</label>
                <input
                  type="number"
                  step="0.1"
                  value={capacityL}
                  onChange={(e) => setCapacityL(Number(e.target.value))}
                  className="w-full rounded bg-[#070B12] border border-slate-700 px-2.5 py-2 text-white font-mono-tabular"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Pressão inicial (bar)</label>
                <input
                  type="number"
                  value={pressureBar}
                  onChange={(e) => setPressureBar(Number(e.target.value))}
                  className="w-full rounded bg-[#070B12] border border-slate-700 px-2.5 py-2 text-white font-mono-tabular"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Reserva retirada (bar)</label>
                <input
                  type="number"
                  value={reserveBar}
                  onChange={(e) => setReserveBar(Number(e.target.value))}
                  className="w-full rounded bg-[#070B12] border border-slate-700 px-2.5 py-2 text-white font-mono-tabular"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Consumo médio (L/min)</label>
                <input
                  type="number"
                  value={consumptionLMin}
                  onChange={(e) => setConsumptionLMin(Number(e.target.value))}
                  className="w-full rounded bg-[#070B12] border border-slate-700 px-2.5 py-2 text-white font-mono-tabular"
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3 pt-2 border-t border-slate-800 text-center">
              <div>
                <div className="text-[11px] text-slate-400">Volume total</div>
                <div className="font-mono-tabular text-lg font-bold text-white">{Math.round(totalAirL)} L</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Tempo útil</div>
                <div className="font-mono-tabular text-lg font-bold text-emerald-400">{estMinutesWithdrawal} min</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Tempo total</div>
                <div className="font-mono-tabular text-lg font-bold text-amber-400">{estMinutesTotal} min</div>
              </div>
            </div>
            <p className="text-[11px] text-slate-400">
              Estimativa de referência. Nunca utilize apenas tempo fixo para determinar segurança de permanência — monitore sempre a pressão real e o consumo individual observado.
            </p>
          </section>

          <section className="rounded-lg bg-[#0F172A] border border-slate-800 p-5 space-y-3">
            <div className="flex items-center gap-2 text-white font-display text-xl font-bold">
              <CheckSquare className="w-5 h-5 text-emerald-400" />
              Checklist Pré-Entrada
            </div>
            <div className="space-y-2">
              {PRE_ENTRY_CHECKLIST.map((item, idx) => (
                <label
                  key={idx}
                  className="flex items-start gap-2.5 text-xs text-slate-300 cursor-pointer hover:text-white"
                >
                  <input
                    type="checkbox"
                    checked={!!checked[idx]}
                    onChange={() => toggle(idx)}
                    className="mt-0.5 accent-emerald-500"
                  />
                  <span className={checked[idx] ? 'line-through text-slate-500' : ''}>{item}</span>
                </label>
              ))}
            </div>
          </section>

          <section className="rounded-lg bg-[#0F172A] border border-slate-800 p-5 space-y-3">
            <div className="flex items-center gap-2 text-white font-display text-xl font-bold">
              <ShieldAlert className="w-5 h-5 text-red-400" />
              Código de Referência — Cordas-Guia
            </div>
            <div className="divide-y divide-slate-800 text-xs">
              <div className="py-1.5 flex justify-between"><span className="font-semibold text-white">1 puxão</span><span className="text-slate-300">Pare / confirmação</span></div>
              <div className="py-1.5 flex justify-between"><span className="font-semibold text-white">2 puxões</span><span className="text-slate-300">Avançar / siga</span></div>
              <div className="py-1.5 flex justify-between"><span className="font-semibold text-amber-300">3 puxões</span><span className="text-amber-200">Retirar / abandone</span></div>
              <div className="py-1.5 flex justify-between"><span className="font-semibold text-red-400">4+ puxões</span><span className="text-red-300">Emergência imediata</span></div>
            </div>
            <p className="text-[11px] text-slate-400">
              Os sinais não são universais; devem ser confirmados conforme o POP aprovado da corporação antes de cada entrada.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
};
