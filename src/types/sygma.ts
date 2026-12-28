export type UserRole =
  | 'ADMIN_GERAL'
  | 'COMANDANTE'
  | 'OFICIAL_SEGURANCA'
  | 'CONTROLADOR_EXTERNO'
  | 'CHEFE_EQUIPE'
  | 'BOMBEIRO'
  | 'OBSERVADOR';

export const ROLE_LABELS: Record<UserRole, { label: string; level: number; permissions: string }> = {
  ADMIN_GERAL: {
    label: 'Administrador Geral',
    level: 1,
    permissions: 'Configuração global, corporações, usuários, permissões, auditoria e bancos de dados.',
  },
  COMANDANTE: {
    label: 'Comandante da Ocorrência',
    level: 2,
    permissions: 'Abrir/encerrar ocorrências, autorizar operações, mapas, equipes e relatórios.',
  },
  OFICIAL_SEGURANCA: {
    label: 'Oficial de Segurança',
    level: 3,
    permissions: 'Checklists, EPR/SCBA, monitorização de riscos, controle de entrada e não conformidades.',
  },
  CONTROLADOR_EXTERNO: {
    label: 'Controlador Externo',
    level: 4,
    permissions: 'Entradas e saídas, tempos, pressões, comunicações, PASS e equipes no interior.',
  },
  CHEFE_EQUIPE: {
    label: 'Chefe de Equipe',
    level: 5,
    permissions: 'Componentes da equipe, pressões, tempos, posição operacional e comunicações.',
  },
  BOMBEIRO: {
    label: 'Bombeiro Operacional',
    level: 6,
    permissions: 'Consulta à missão, checklists individuais, equipamentos e confirmação de entrada/saída.',
  },
  OBSERVADOR: {
    label: 'Observador',
    level: 7,
    permissions: 'Acesso somente de leitura aos mapas e relatórios autorizados.',
  },
};

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  corpId: string;
  rank?: string;
  unit?: string;
  active: boolean;
  email?: string;
  phone?: string;
  documentId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Corporation {
  id: string;
  ownerId: string;
  name: string;
  country: string;
  state: string;
  city: string;
  unit: string;
  address: string;
  phone: string;
  commander: string;
  logoData?: string;
  createdAt?: string;
  updatedAt?: string;
}

export const DEFAULT_INCIDENT_CATEGORIES = [
  'Incêndio estrutural',
  'Incêndio industrial',
  'Incêndio florestal',
  'Espaço confinado',
  'Resgate técnico',
  'Resgate vertical',
  'Resgate subterrâneo',
  'Acidente industrial',
  'Produtos perigosos',
  'Desabamento',
  'Inundação',
  'Busca e salvamento',
  'Emergência aeroportuária',
  'Outros',
];

export type IncidentSeverity = 'BAIXA' | 'MEDIA' | 'ALTA' | 'CRITICA' | 'CATASTROFICA';
export type IncidentStatus = 'ABERTA' | 'EM_ANDAMENTO' | 'CONTROLADA' | 'ENCERRADA';

export interface Incident {
  id: string;
  corpId: string;
  ownerId: string;
  number: string;
  title: string;
  category: string;
  date: string;
  openTime: string;
  address: string;
  city: string;
  lat: number;
  lng: number;
  commander: string;
  description: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  closedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Firefighter {
  id: string;
  corpId: string;
  ownerId: string;
  fullName: string;
  photoUrl?: string;
  functionalId: string;
  documentId?: string;
  professionalNumber: string;
  issuingCountry: string;
  unit: string;
  rank: string;
  role: string;
  specialties: string[];
  certifications: string;
  trainingValidUntil: string;
  fitForDuty: boolean;
  // SCBA / EPR
  scbaId: string;
  scbaBrand: string;
  scbaModel: string;
  scbaSerial: string;
  cylinderCapacity: number; // Liters (e.g., 6.8 or 9)
  initialPressure: number; // Bar (e.g., 300)
  currentPressure: number; // Bar
  withdrawalPressure: number; // Bar (calculated safety reserve)
  regulatorStatus: 'OK' | 'ATENCAO' | 'INDISPONIVEL';
  maskTestOk: boolean;
  scbaExpiry: string;
  lastInspection?: string;
  // PASS & Radio
  passId: string;
  passStatus: 'NORMAL' | 'PRE_ALARME' | 'EMERGENCIA' | 'OFFLINE';
  passPreTestOk: boolean;
  radioId: string;
  // Mission timing
  entryTimestamp?: number; // epoch ms
  exitTimestamp?: number;
  lastCommTimestamp?: number;
  lastPressureTimestamp?: number;
  consumptionRateBarMin?: number;
  createdAt?: string;
  updatedAt?: string;
}

export type TeamOperationalStatus =
  | 'EM_PREPARACAO'
  | 'PRONTA_ENTRADA'
  | 'EM_DESLOCAMENTO'
  | 'NO_INTERIOR'
  | 'EM_ATIVIDADE'
  | 'EM_RETIRADA'
  | 'EM_RESGATE'
  | 'FORA_OPERACAO'
  | 'EM_EMERGENCIA';

export const TEAM_STATUS_META: Record<
  TeamOperationalStatus,
  { label: string; color: string; short: string }
> = {
  EM_PREPARACAO: { label: 'Em preparação', color: '#64748B', short: 'Preparação' },
  PRONTA_ENTRADA: { label: 'Pronta para entrada', color: '#0EA5E9', short: 'Pronta' },
  EM_DESLOCAMENTO: { label: 'Em deslocamento', color: '#3B82F6', short: 'Deslocamento' },
  NO_INTERIOR: { label: 'No interior', color: '#16A34A', short: 'Interior' },
  EM_ATIVIDADE: { label: 'Em atividade', color: '#22C55E', short: 'Atividade' },
  EM_RETIRADA: { label: 'Em retirada', color: '#F59E0B', short: 'Retirada' },
  EM_RESGATE: { label: 'Em resgate', color: '#A855F7', short: 'Resgate' },
  FORA_OPERACAO: { label: 'Fora da operação', color: '#475569', short: 'Fora' },
  EM_EMERGENCIA: { label: 'Em emergência', color: '#DC2626', short: 'EMERGÊNCIA' },
};

export interface TeamMemberAssignment {
  firefighterId: string;
  fullName: string;
  functionalId: string;
  documentId?: string;
  rank: string;
  unit: string;
  roleInTeam: string;
  scbaId: string;
  cylinderNumber: string;
  initialPressure: number;
  currentPressure: number;
  passId: string;
  passStatus: 'NORMAL' | 'PRE_ALARME' | 'EMERGENCIA' | 'OFFLINE';
  radioId: string;
  entryTime?: number;
  lastCommTime?: number;
  exitTime?: number;
}

export interface Team {
  id: string;
  incidentId: string;
  ownerId: string;
  name: string;
  number: string;
  missionType: string;
  color: string;
  leaderName: string;
  unit: string;
  status: TeamOperationalStatus;
  mobilizedAt?: string;
  entryAt?: string;
  exitAt?: string;
  entryTimestamp?: number;
  locationSource: 'MANUAL' | 'GPS' | 'ESTIMADA';
  lastPositionAt?: string;
  lat: number;
  lng: number;
  floorId?: string;
  floorX?: number; // percentage 0..100
  floorY?: number; // percentage 0..100
  pathHistory?: Array<{ lat: number; lng: number; at: string }>;
  floorPathHistory?: Array<{ x: number; y: number; at: string }>;
  members: TeamMemberAssignment[];
  updatedAt?: string;
}

export type TacticalMarkerType =
  | 'COMANDO'
  | 'ACESSO'
  | 'SAIDA'
  | 'CONCENTRACAO'
  | 'VIATURA'
  | 'HIDRANTE'
  | 'ABASTECIMENTO'
  | 'TRIAGEM'
  | 'RESGATE'
  | 'RISCO'
  | 'VITIMA'
  | 'FOCO_INCENDIO'
  | 'EQUIPAMENTO'
  | 'ANCORAGEM'
  | 'ESCADA'
  | 'INTERDITADA';

export interface TacticalMarker {
  id: string;
  incidentId: string;
  ownerId: string;
  type: TacticalMarkerType;
  label: string;
  notes?: string;
  lat: number;
  lng: number;
  floorId?: string;
  floorX?: number;
  floorY?: number;
  color: string;
  source: 'MANUAL' | 'GPS' | 'KML';
  createdAt: string;
  updatedAt?: string;
}

export type ZoneType = 'QUENTE' | 'MORNA' | 'FRIA' | 'PERIMETRO';

export interface SafetyZone {
  id: string;
  incidentId: string;
  ownerId: string;
  type: ZoneType;
  label: string;
  lat: number;
  lng: number;
  radiusMeters: number;
  color: string;
  updatedAt?: string;
}

export interface FloorPlan {
  id: string;
  incidentId: string;
  ownerId: string;
  name: string; // e.g., Subsolo 1, Térreo, 1º Pavimento
  levelOrder: number;
  areaSqm: number;
  heightMeters: number;
  notes: string;
  fileName: string;
  fileType: 'pdf' | 'image';
  pageNumber: number;
  totalPages: number;
  rotation: number;
  opacity: number;
  // Scale calibration
  scaleCalibrated: boolean;
  pixelsPerMeter?: number;
  refDistanceMeters?: number;
  calPointA?: { x: number; y: number };
  calPointB?: { x: number; y: number };
  // Geolocation overlay bounds
  overlayLat?: number;
  overlayLng?: number;
  overlayWidthM?: number;
  overlayHeightM?: number;
  // Reference to image stored in IndexedDB (avoids Firestore 1MB limit)
  localImageKey: string;
  features: string[]; // Escadas, Elevadores, Saídas, etc.
  updatedAt?: string;
}

export interface GasReading {
  id: string;
  incidentId: string;
  ownerId: string;
  timestamp: string;
  epochMs: number;
  location: string;
  floorName?: string;
  instrumentId: string;
  operatorName: string;
  o2: number; // % (normal 20.9)
  lel: number; // % (alarm >= 10)
  co: number; // ppm (alarm >= 25)
  h2s: number; // ppm (alarm >= 10)
  temperatureC: number;
  source: 'MANUAL' | 'DETECTOR';
  status: 'NORMAL' | 'ATENCAO' | 'CRITICO';
  updatedAt?: string;
}

export interface GuidelineSignal {
  pulls: number;
  meaning: string;
  action: string;
}

export interface GuidelineRecord {
  id: string;
  incidentId: string;
  ownerId: string;
  lineCode: string;
  lengthMeters: number;
  material: string;
  condition: 'CONFORME' | 'DESGASTE' | 'SUBSTITUIR';
  anchorPoint: string;
  responsibleTeam: string;
  routeDescription: string;
  connectors: string;
  inspectedAt: string;
  signals: GuidelineSignal[];
  updatedAt?: string;
}

export type AlertSeverity = 'INFO' | 'ATENCAO' | 'CRITICO' | 'EMERGENCIA';

export interface OperationalAlert {
  id: string;
  incidentId: string;
  ownerId: string;
  type:
    | 'PASS_ACIONADO'
    | 'COMUNICACAO_PERDIDA'
    | 'PRESSAO_CRITICA'
    | 'BOMBEIRO_DESAPARECIDO'
    | 'EQUIPE_NAO_CONTABILIZADA'
    | 'ATMOSFERA_CRITICA'
    | 'PERDA_LOCALIZACAO'
    | 'FALHA_EQUIPAMENTO'
    | 'RETIRADA_IMEDIATA'
    | 'EMERGENCIA_MEDICA';
  severity: AlertSeverity;
  title: string;
  message: string;
  teamId?: string;
  teamName?: string;
  firefighterName?: string;
  lastPosition?: string;
  equipmentInfo?: string;
  acknowledged: boolean;
  actionsTaken?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface OperationalEvent {
  id: string;
  incidentId: string;
  ownerId: string;
  userName: string;
  deviceOrigin: string;
  syncState: 'LOCAL' | 'SINCRONIZADO';
  category: 'ENTRADA' | 'SAIDA' | 'PRESSAO' | 'COMUNICACAO' | 'PASS' | 'POSICAO' | 'CHECKLIST' | 'SISTEMA' | 'RESGATE';
  description: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AuditLog {
  id: string;
  corpId: string;
  userId: string;
  userName: string;
  incidentId?: string;
  action: string;
  detail: string;
  createdAt: string;
}

export type ActiveModule =
  | 'dashboard'
  | 'incident'
  | 'map'
  | 'floors'
  | 'teams'
  | 'personnel'
  | 'scba'
  | 'guidelines'
  | 'atmosphere'
  | 'alerts'
  | 'reports'
  | 'library'
  | 'settings';
