import { jsPDF } from 'jspdf';
import {
  Corporation,
  Firefighter,
  GasReading,
  GuidelineRecord,
  Incident,
  OperationalAlert,
  OperationalEvent,
  ROLE_LABELS,
  TEAM_STATUS_META,
  Team,
} from '../types/sygma';

export function generateOperationalPdfReport(params: {
  corporation: Corporation | null;
  incident: Incident;
  teams: Team[];
  firefighters: Firefighter[];
  gasReadings: GasReading[];
  alerts: OperationalAlert[];
  events: OperationalEvent[];
  guidelines: GuidelineRecord[];
  generatedBy: string;
  generatedRole: string;
}) {
  const {
    corporation,
    incident,
    teams,
    gasReadings,
    alerts,
    events,
    guidelines,
    generatedBy,
    generatedRole,
  } = params;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  let y = 16;

  const checkPage = (needed = 16) => {
    if (y + needed > 282) {
      doc.addPage();
      y = 16;
    }
  };

  // Header band
  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, pageW, 28, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 28, pageW, 1.5, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.text('SYGMA FIRE COMMAND & RESCUE', 14, 12);
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.text(
    'RELATÓRIO OPERACIONAL INTEGRADO • COMANDO, CONTROLE, GEORREFERENCIAMENTO & RESGATE',
    14,
    18
  );
  doc.text(`Emitido em: ${new Date().toLocaleString('pt-BR')}  |  Por: ${generatedBy} (${generatedRole})`, 14, 24);

  y = 37;
  doc.setTextColor(15, 23, 42);

  // 1. Corporation
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('1. Identificação da Corporação', 14, y);
  y += 6;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Corporação: ${corporation?.name || 'Não informada'}`, 14, y);
  y += 5;
  doc.text(
    `Unidade: ${corporation?.unit || '-'}  |  Município: ${corporation?.city || '-'} / ${corporation?.state || '-'} (${corporation?.country || '-'})`,
    14,
    y
  );
  y += 5;
  doc.text(`Endereço: ${corporation?.address || '-'}  |  Telefone: ${corporation?.phone || '-'}`, 14, y);
  y += 8;

  // 2. Incident
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('2. Dados da Ocorrência', 14, y);
  y += 6;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Nº ${incident.number} — ${incident.title}`, 14, y);
  y += 5;
  doc.text(
    `Categoria: ${incident.category}  |  Gravidade: ${incident.severity}  |  Estado: ${incident.status}`,
    14,
    y
  );
  y += 5;
  doc.text(`Data/Hora abertura: ${incident.date} ${incident.openTime}  |  Comandante: ${incident.commander}`, 14, y);
  y += 5;
  doc.text(
    `Endereço: ${incident.address}, ${incident.city}  |  WGS84: ${incident.lat.toFixed(6)}, ${incident.lng.toFixed(6)}`,
    14,
    y
  );
  y += 5;
  if (incident.description) {
    const lines = doc.splitTextToSize(`Descrição inicial: ${incident.description}`, 182);
    doc.text(lines, 14, y);
    y += lines.length * 4.5 + 3;
  }
  y += 3;

  // 3. Teams & Accountability
  checkPage(24);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(`3. Equipes e Controle de Entrada (${teams.length})`, 14, y);
  y += 6;
  doc.setFontSize(8.5);
  for (const t of teams) {
    checkPage(18);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `${t.name} [${t.number}] — ${t.missionType} | Status: ${TEAM_STATUS_META[t.status]?.label || t.status}`,
      14,
      y
    );
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.text(
      `Chefe: ${t.leaderName} | Entrada: ${t.entryAt || '-'} | Saída: ${t.exitAt || '-'} | Pos: ${t.lat.toFixed(5)}, ${t.lng.toFixed(5)} (${t.locationSource})`,
      16,
      y
    );
    y += 4.5;
    for (const m of t.members) {
      checkPage(6);
      doc.text(
        `• ${m.rank} ${m.fullName} (${m.roleInTeam}) | EPR: ${m.scbaId} (${m.currentPressure}/${m.initialPressure} bar) | PASS: ${m.passId} [${m.passStatus}] | Rádio: ${m.radioId}`,
        18,
        y
      );
      y += 4;
    }
    y += 2;
  }

  // 4. Atmosphere readings
  checkPage(20);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(`4. Monitorização Atmosférica (${gasReadings.length})`, 14, y);
  y += 6;
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  if (gasReadings.length === 0) {
    doc.text('Nenhuma medição atmosférica registrada.', 14, y);
    y += 6;
  } else {
    for (const r of gasReadings.slice(0, 15)) {
      checkPage(6);
      doc.text(
        `${r.timestamp} | ${r.location} | O2: ${r.o2}% | LEL: ${r.lel}% | CO: ${r.co} ppm | H2S: ${r.h2s} ppm | ${r.temperatureC}°C [${r.status}]`,
        14,
        y
      );
      y += 4.5;
    }
    y += 3;
  }

  // 5. Guide lines
  checkPage(20);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(`5. Cordas-Guia (${guidelines.length})`, 14, y);
  y += 6;
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  if (guidelines.length === 0) {
    doc.text('Nenhuma linha-guia cadastrada.', 14, y);
    y += 6;
  } else {
    for (const g of guidelines) {
      checkPage(8);
      doc.text(
        `${g.lineCode} (${g.lengthMeters}m ${g.material}) | Ancoragem: ${g.anchorPoint} | Equipe: ${g.responsibleTeam} | Estado: ${g.condition}`,
        14,
        y
      );
      y += 4.5;
    }
    y += 3;
  }

  // 6. Alerts & Emergencies
  checkPage(20);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(`6. Alertas e Emergências (${alerts.length})`, 14, y);
  y += 6;
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  if (alerts.length === 0) {
    doc.text('Nenhum alerta registrado na operação.', 14, y);
    y += 6;
  } else {
    for (const a of alerts.slice(0, 20)) {
      checkPage(10);
      doc.text(
        `[${a.severity}] ${a.title} — ${a.message} | ${a.acknowledged ? 'Reconhecido' : 'Ativo'} | ${a.createdAt}`,
        14,
        y
      );
      y += 4.5;
      if (a.actionsTaken) {
        doc.text(`Providências: ${a.actionsTaken}`, 18, y);
        y += 4.5;
      }
    }
    y += 3;
  }

  // 7. Timeline events
  checkPage(20);
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text(`7. Linha do Tempo Operacional (${events.length})`, 14, y);
  y += 6;
  doc.setFontSize(8);
  doc.setFont('helvetica', 'normal');
  for (const ev of events.slice(0, 30)) {
    checkPage(6);
    const lines = doc.splitTextToSize(
      `[${ev.createdAt.slice(0, 19).replace('T', ' ')}] ${ev.category} • ${ev.description} (${ev.userName})`,
      182
    );
    doc.text(lines, 14, y);
    y += lines.length * 3.8 + 1;
  }

  // Footer note
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `SYGMA AIS — Fire Command & Rescue • Documento operacional auditável • Página ${i} de ${totalPages}`,
      14,
      291
    );
  }

  const safeName = incident.number.replace(/[^a-zA-Z0-9_-]/g, '_');
  doc.save(`SYGMA_Relatorio_${safeName}.pdf`);
}

export function formatRoleName(role?: string): string {
  if (!role) return 'Operador';
  return ROLE_LABELS[role as keyof typeof ROLE_LABELS]?.label || role;
}
