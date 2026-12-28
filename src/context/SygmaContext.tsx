import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  makeSafeId,
  OperationType,
  testFirestoreConnection,
} from '../lib/firebase';
import {
  AuditLog,
  Corporation,
  Firefighter,
  FloorPlan,
  GasReading,
  GuidelineRecord,
  Incident,
  OperationalAlert,
  OperationalEvent,
  SafetyZone,
  TacticalMarker,
  Team,
  UserProfile,
  UserRole,
} from '../types/sygma';
import { useOnlineStatus } from '../lib/usePWAInstall';
import { startPassEmergencyAlarm, stopPassEmergencyAlarm } from '../lib/audioAlert';

interface LocalSnapshot {
  corporations: Corporation[];
  incidents: Incident[];
  firefighters: Firefighter[];
  teamsByIncident: Record<string, Team[]>;
  markersByIncident: Record<string, TacticalMarker[]>;
  zonesByIncident: Record<string, SafetyZone[]>;
  floorsByIncident: Record<string, FloorPlan[]>;
  readingsByIncident: Record<string, GasReading[]>;
  guidelinesByIncident: Record<string, GuidelineRecord[]>;
  alertsByIncident: Record<string, OperationalAlert[]>;
  eventsByIncident: Record<string, OperationalEvent[]>;
  auditLogs: AuditLog[];
}

const EMPTY_LOCAL: LocalSnapshot = {
  corporations: [],
  incidents: [],
  firefighters: [],
  teamsByIncident: {},
  markersByIncident: {},
  zonesByIncident: {},
  floorsByIncident: {},
  readingsByIncident: {},
  guidelinesByIncident: {},
  alertsByIncident: {},
  eventsByIncident: {},
  auditLogs: [],
};

const LOCAL_STORE_KEY = 'sygma_local_store_v1';
const OPERATOR_KEY = 'sygma_quick_operator_v1';
const STORAGE_INCIDENT_KEY = 'sygma_active_incident_id';
const STORAGE_CORP_KEY = 'sygma_active_corp_id';
const ADMIN_EMAIL = 'sygmasms@gmail.com';
const LOCAL_UID = 'operador-local';

function loadLocalStore(): LocalSnapshot {
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) return EMPTY_LOCAL;
    return { ...EMPTY_LOCAL, ...JSON.parse(raw) };
  } catch {
    return EMPTY_LOCAL;
  }
}

function saveLocalStore(snap: LocalSnapshot) {
  try {
    localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(snap));
  } catch {
    // Ignore quota overflow safely
  }
}

function loadQuickOperator(): { name: string; role: UserRole } {
  try {
    const raw = localStorage.getItem(OPERATOR_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore
  }
  return { name: 'Bombeiro / Operador', role: 'COMANDANTE' };
}

interface SygmaContextValue {
  // Auth & Quick Access
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  authError: string | null;
  isCloudMode: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  setQuickOperator: (name: string, role: UserRole) => void;
  isOnline: boolean;
  soundEnabled: boolean;
  setSoundEnabled: (v: boolean) => void;
  activePassAlarm: boolean;
  silenceAlarm: () => void;

  // Data
  corporations: Corporation[];
  activeCorp: Corporation | null;
  setActiveCorpId: (id: string) => void;
  incidents: Incident[];
  activeIncident: Incident | null;
  setActiveIncidentId: (id: string | null) => void;
  firefighters: Firefighter[];
  teams: Team[];
  markers: TacticalMarker[];
  zones: SafetyZone[];
  floors: FloorPlan[];
  gasReadings: GasReading[];
  guidelines: GuidelineRecord[];
  alerts: OperationalAlert[];
  events: OperationalEvent[];
  auditLogs: AuditLog[];
  allUsers: UserProfile[];

  // Actions
  saveCorporation: (data: Omit<Corporation, 'id' | 'ownerId'> & { id?: string }) => Promise<Corporation>;
  saveIncident: (data: Omit<Incident, 'id' | 'ownerId' | 'corpId'> & { id?: string; corpId?: string }) => Promise<Incident>;
  saveFirefighter: (data: Omit<Firefighter, 'id' | 'ownerId' | 'corpId'> & { id?: string }) => Promise<Firefighter>;
  deleteFirefighter: (id: string) => Promise<void>;
  saveTeam: (data: Omit<Team, 'id' | 'ownerId' | 'incidentId'> & { id?: string }) => Promise<void>;
  deleteTeam: (id: string) => Promise<void>;
  saveMarker: (data: Omit<TacticalMarker, 'id' | 'ownerId' | 'incidentId'> & { id?: string }) => Promise<void>;
  deleteMarker: (id: string) => Promise<void>;
  saveZone: (data: Omit<SafetyZone, 'id' | 'ownerId' | 'incidentId'> & { id?: string }) => Promise<void>;
  deleteZone: (id: string) => Promise<void>;
  saveFloor: (data: Omit<FloorPlan, 'id' | 'ownerId' | 'incidentId'> & { id?: string }) => Promise<FloorPlan>;
  deleteFloor: (id: string) => Promise<void>;
  saveGasReading: (data: Omit<GasReading, 'id' | 'ownerId' | 'incidentId'> & { id?: string }) => Promise<void>;
  saveGuideline: (data: Omit<GuidelineRecord, 'id' | 'ownerId' | 'incidentId'> & { id?: string }) => Promise<void>;
  deleteGuideline: (id: string) => Promise<void>;
  triggerAlert: (data: Omit<OperationalAlert, 'id' | 'ownerId' | 'incidentId' | 'createdAt' | 'acknowledged'>) => Promise<void>;
  acknowledgeAlert: (id: string, actionsTaken: string) => Promise<void>;
  logEvent: (category: OperationalEvent['category'], description: string) => Promise<void>;
  logAudit: (action: string, detail: string) => Promise<void>;
  updateUserRole: (uid: string, role: UserRole) => Promise<void>;
}

const SygmaContext = createContext<SygmaContextValue | null>(null);

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export const SygmaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const isOnline = useOnlineStatus();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [quickOp, setQuickOp] = useState(loadQuickOperator);
  const [authError, setAuthError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [alarmSilenced, setAlarmSilenced] = useState(false);

  const [localStore, setLocalStore] = useState<LocalSnapshot>(loadLocalStore);

  const [corporations, setCorporations] = useState<Corporation[]>([]);
  const [activeCorpId, setActiveCorpIdState] = useState<string>(
    () => localStorage.getItem(STORAGE_CORP_KEY) || ''
  );
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [activeIncidentId, setActiveIncidentIdState] = useState<string | null>(
    () => localStorage.getItem(STORAGE_INCIDENT_KEY) || null
  );

  const [firefighters, setFirefighters] = useState<Firefighter[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [markers, setMarkers] = useState<TacticalMarker[]>([]);
  const [zones, setZones] = useState<SafetyZone[]>([]);
  const [floors, setFloors] = useState<FloorPlan[]>([]);
  const [gasReadings, setGasReadings] = useState<GasReading[]>([]);
  const [guidelines, setGuidelines] = useState<GuidelineRecord[]>([]);
  const [alerts, setAlerts] = useState<OperationalAlert[]>([]);
  const [events, setEvents] = useState<OperationalEvent[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);

  const isCloudMode = !!user;
  const profile: UserProfile = cloudProfile || {
    uid: LOCAL_UID,
    displayName: quickOp.name,
    role: quickOp.role,
    corpId: activeCorpId || 'corp-local',
    rank: 'Acesso Direto',
    unit: 'Operacional',
    active: true,
  };
  const isAdmin = isCloudMode && (cloudProfile?.role === 'ADMIN_GERAL' || user?.email === ADMIN_EMAIL);

  const setQuickOperator = useCallback((name: string, role: UserRole) => {
    const clean = { name: name.trim() || 'Bombeiro / Operador', role };
    setQuickOp(clean);
    try {
      localStorage.setItem(OPERATOR_KEY, JSON.stringify(clean));
    } catch {
      // Ignore
    }
  }, []);

  const updateLocal = useCallback((updater: (prev: LocalSnapshot) => LocalSnapshot) => {
    setLocalStore((prev) => {
      const next = updater(prev);
      saveLocalStore(next);
      return next;
    });
  }, []);

  const setActiveCorpId = useCallback((id: string) => {
    setActiveCorpIdState(id);
    localStorage.setItem(STORAGE_CORP_KEY, id);
  }, []);

  const setActiveIncidentId = useCallback((id: string | null) => {
    setActiveIncidentIdState(id);
    if (id) localStorage.setItem(STORAGE_INCIDENT_KEY, id);
    else localStorage.removeItem(STORAGE_INCIDENT_KEY);
  }, []);

  // Connection test (non-blocking)
  useEffect(() => {
    testFirestoreConnection();
  }, []);

  // Auth listener (never blocks access when signed out!)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthError(null);
      if (!u) {
        setCloudProfile(null);
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', u.uid);
        const snap = await getDoc(userRef);
        const defaultRole: UserRole =
          u.email === ADMIN_EMAIL && u.emailVerified ? 'ADMIN_GERAL' : 'COMANDANTE';

        if (!snap.exists()) {
          const newProfile: Record<string, unknown> = {
            uid: u.uid,
            displayName: (u.displayName || u.email || 'Comandante').slice(0, 120),
            role: defaultRole,
            corpId: `corp-${u.uid.slice(0, 12)}`.replace(/[^a-zA-Z0-9_\-]/g, ''),
            rank: defaultRole === 'ADMIN_GERAL' ? 'Administrador Geral' : 'Comandante',
            unit: 'Central de Comando',
            active: true,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
          await setDoc(doc(db, 'users', u.uid, 'private', 'info'), {
            uid: u.uid,
            email: (u.email || '').slice(0, 200),
            phone: '',
            documentId: '',
            updatedAt: serverTimestamp(),
          });
          setCloudProfile({
            uid: u.uid,
            displayName: String(newProfile.displayName),
            role: defaultRole,
            corpId: String(newProfile.corpId),
            rank: String(newProfile.rank),
            unit: String(newProfile.unit),
            active: true,
            email: u.email || '',
          });
        } else {
          setCloudProfile({
            ...(snap.data() as UserProfile),
            email: u.email || '',
          });
        }
      } catch (err) {
        console.warn('Perfil em nuvem indisponível, seguindo localmente:', err);
      } finally {
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Falha na autenticação Google.';
      setAuthError(msg);
      throw err;
    }
  };

  const signOut = async () => {
    stopPassEmergencyAlarm();
    if (user) {
      await firebaseSignOut(auth);
    }
  };

  // Sync top-level collections: Cloud Firestore when signed in, Local Store when direct access!
  useEffect(() => {
    if (!authReady) return;

    if (!user) {
      setCorporations(localStore.corporations);
      setIncidents(localStore.incidents);
      setFirefighters(localStore.firefighters);
      setAuditLogs(localStore.auditLogs);
      setAllUsers([]);
      if (!activeCorpId && localStore.corporations[0]) {
        setActiveCorpId(localStore.corporations[0].id);
      }
      return;
    }

    const uid = user.uid;
    const unsubs: Array<() => void> = [];

    const corpQ = isAdmin
      ? query(collection(db, 'corporations'), limit(30))
      : query(collection(db, 'corporations'), where('ownerId', '==', uid), limit(30));
    unsubs.push(
      onSnapshot(
        corpQ,
        (snap) => {
          const rows = snap.docs.map((d) => {
            const raw = d.data();
            return {
              ...(raw as Corporation),
              id: d.id,
              createdAt: raw.createdAt?.toDate ? raw.createdAt.toDate().toISOString() : raw.createdAt,
            };
          });
          setCorporations(rows);
          if (!activeCorpId && rows.length > 0) setActiveCorpId(rows[0].id);
        },
        (err) => console.warn('Corporations listener:', err.message)
      )
    );

    const incQ = isAdmin
      ? query(collection(db, 'incidents'), limit(50))
      : query(collection(db, 'incidents'), where('ownerId', '==', uid), limit(50));
    unsubs.push(
      onSnapshot(
        incQ,
        (snap) => {
          const rows = snap.docs.map((d) => {
            const raw = d.data();
            return {
              ...(raw as Incident),
              id: d.id,
              createdAt: raw.createdAt?.toDate ? raw.createdAt.toDate().toISOString() : raw.createdAt,
            };
          });
          rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          setIncidents(rows);
        },
        (err) => console.warn('Incidents listener:', err.message)
      )
    );

    const ffQ = isAdmin
      ? query(collection(db, 'firefighters'), limit(150))
      : query(collection(db, 'firefighters'), where('ownerId', '==', uid), limit(150));
    unsubs.push(
      onSnapshot(
        ffQ,
        (snap) => {
          const rows = snap.docs.map((d) => {
            const raw = d.data();
            return {
              ...(raw as Firefighter),
              id: d.id,
              createdAt: raw.createdAt?.toDate ? raw.createdAt.toDate().toISOString() : raw.createdAt,
            };
          });
          setFirefighters(rows);
        },
        (err) => console.warn('Firefighters listener:', err.message)
      )
    );

    const auditQ = isAdmin
      ? query(collection(db, 'auditLogs'), limit(80))
      : query(collection(db, 'auditLogs'), where('userId', '==', uid), limit(80));
    unsubs.push(
      onSnapshot(
        auditQ,
        (snap) => {
          const rows = snap.docs.map((d) => {
            const raw = d.data();
            return {
              ...(raw as AuditLog),
              id: d.id,
              createdAt: raw.createdAt?.toDate ? raw.createdAt.toDate().toISOString() : String(raw.createdAt || ''),
            };
          });
          rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
          setAuditLogs(rows);
        },
        (err) => console.warn('Audit listener:', err.message)
      )
    );

    if (isAdmin) {
      unsubs.push(
        onSnapshot(
          query(collection(db, 'users'), limit(100)),
          (snap) => setAllUsers(snap.docs.map((d) => d.data() as UserProfile)),
          (err) => console.warn('Users listener:', err.message)
        )
      );
    }

    return () => unsubs.forEach((u) => u());
  }, [authReady, user, isAdmin, activeCorpId, setActiveCorpId, localStore]);

  // Sync active incident subcollections (Cloud or Local)
  useEffect(() => {
    if (!authReady) return;
    if (!activeIncidentId) {
      setTeams([]);
      setMarkers([]);
      setZones([]);
      setFloors([]);
      setGasReadings([]);
      setGuidelines([]);
      setAlerts([]);
      setEvents([]);
      return;
    }

    if (!user) {
      setTeams(localStore.teamsByIncident[activeIncidentId] || []);
      setMarkers(localStore.markersByIncident[activeIncidentId] || []);
      setZones(localStore.zonesByIncident[activeIncidentId] || []);
      setFloors(
        [...(localStore.floorsByIncident[activeIncidentId] || [])].sort(
          (a, b) => a.levelOrder - b.levelOrder
        )
      );
      setGasReadings(
        [...(localStore.readingsByIncident[activeIncidentId] || [])].sort(
          (a, b) => b.epochMs - a.epochMs
        )
      );
      setGuidelines(localStore.guidelinesByIncident[activeIncidentId] || []);
      setAlerts(
        [...(localStore.alertsByIncident[activeIncidentId] || [])].sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        )
      );
      setEvents(
        [...(localStore.eventsByIncident[activeIncidentId] || [])].sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        )
      );
      return;
    }

    const uid = user.uid;
    const base = (sub: string) =>
      isAdmin
        ? query(collection(db, 'incidents', activeIncidentId, sub), limit(100))
        : query(collection(db, 'incidents', activeIncidentId, sub), where('ownerId', '==', uid), limit(100));

    const toIso = (val: unknown): string => {
      if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
        return (val as { toDate: () => Date }).toDate().toISOString();
      }
      return typeof val === 'string' ? val : new Date().toISOString();
    };

    const unsubs = [
      onSnapshot(base('teams'), (s) =>
        setTeams(s.docs.map((d) => ({ ...(d.data() as Team), id: d.id, updatedAt: toIso(d.data().updatedAt) })))
      ),
      onSnapshot(base('markers'), (s) =>
        setMarkers(s.docs.map((d) => ({ ...(d.data() as TacticalMarker), id: d.id, updatedAt: toIso(d.data().updatedAt) })))
      ),
      onSnapshot(base('zones'), (s) =>
        setZones(s.docs.map((d) => ({ ...(d.data() as SafetyZone), id: d.id, updatedAt: toIso(d.data().updatedAt) })))
      ),
      onSnapshot(base('floors'), (s) => {
        const rows = s.docs.map((d) => ({ ...(d.data() as FloorPlan), id: d.id, updatedAt: toIso(d.data().updatedAt) }));
        rows.sort((a, b) => a.levelOrder - b.levelOrder);
        setFloors(rows);
      }),
      onSnapshot(base('readings'), (s) => {
        const rows = s.docs.map((d) => ({ ...(d.data() as GasReading), id: d.id, updatedAt: toIso(d.data().updatedAt) }));
        rows.sort((a, b) => b.epochMs - a.epochMs);
        setGasReadings(rows);
      }),
      onSnapshot(base('guidelineRecords'), (s) =>
        setGuidelines(s.docs.map((d) => ({ ...(d.data() as GuidelineRecord), id: d.id, updatedAt: toIso(d.data().updatedAt) })))
      ),
      onSnapshot(base('alerts'), (s) => {
        const rows = s.docs.map((d) => ({ ...(d.data() as OperationalAlert), id: d.id, updatedAt: toIso(d.data().updatedAt) }));
        rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setAlerts(rows);
      }),
      onSnapshot(base('events'), (s) => {
        const rows = s.docs.map((d) => ({ ...(d.data() as OperationalEvent), id: d.id, updatedAt: toIso(d.data().updatedAt) }));
        rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setEvents(rows);
      }),
    ];

    return () => unsubs.forEach((u) => u());
  }, [authReady, user, activeIncidentId, isAdmin, localStore]);

  // Audible PASS / Emergency alarm monitor
  const activePassAlarm = alerts.some(
    (a) => !a.acknowledged && (a.severity === 'EMERGENCIA' || a.type === 'PASS_ACIONADO')
  );

  useEffect(() => {
    if (activePassAlarm && soundEnabled && !alarmSilenced) startPassEmergencyAlarm();
    else stopPassEmergencyAlarm();
    return () => stopPassEmergencyAlarm();
  }, [activePassAlarm, soundEnabled, alarmSilenced]);

  const silenceAlarm = () => {
    setAlarmSilenced(true);
    stopPassEmergencyAlarm();
  };

  // --- ACTIONS (Transparently work in Direct Local Mode OR Cloud Firestore Mode) ---
  const logAudit = useCallback(
    async (action: string, detail: string) => {
      const id = makeSafeId('aud');
      const nowIso = new Date().toISOString();
      if (!user) {
        updateLocal((prev) => ({
          ...prev,
          auditLogs: [
            {
              id,
              corpId: activeCorpId || 'corp-local',
              userId: LOCAL_UID,
              userName: quickOp.name,
              incidentId: activeIncidentId || '',
              action: action.slice(0, 120),
              detail: detail.slice(0, 600),
              createdAt: nowIso,
            },
            ...prev.auditLogs,
          ].slice(0, 120),
        }));
        return;
      }
      try {
        await setDoc(doc(db, 'auditLogs', id), {
          id,
          corpId: activeCorpId || profile.corpId || `corp-${user.uid.slice(0, 10)}`,
          userId: user.uid,
          userName: (profile.displayName || user.displayName || user.email || 'Operador').slice(0, 120),
          incidentId: activeIncidentId || '',
          action: action.slice(0, 120),
          detail: detail.slice(0, 600),
          createdAt: serverTimestamp(),
        });
      } catch (e) {
        console.warn('Audit skipped:', e);
      }
    },
    [user, quickOp.name, profile, activeCorpId, activeIncidentId, updateLocal]
  );

  const logEvent = useCallback(
    async (category: OperationalEvent['category'], description: string) => {
      if (!activeIncidentId) return;
      const id = makeSafeId('evt');
      const nowIso = new Date().toISOString();
      if (!user) {
        const ev: OperationalEvent = {
          id,
          incidentId: activeIncidentId,
          ownerId: LOCAL_UID,
          userName: quickOp.name,
          deviceOrigin: navigator.userAgent.slice(0, 80),
          syncState: 'LOCAL',
          category,
          description: description.slice(0, 500),
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        updateLocal((prev) => ({
          ...prev,
          eventsByIncident: {
            ...prev.eventsByIncident,
            [activeIncidentId]: [ev, ...(prev.eventsByIncident[activeIncidentId] || [])].slice(0, 150),
          },
        }));
        return;
      }
      const path = `incidents/${activeIncidentId}/events/${id}`;
      try {
        await setDoc(doc(db, 'incidents', activeIncidentId, 'events', id), {
          id,
          incidentId: activeIncidentId,
          ownerId: user.uid,
          userName: profile.displayName || user.displayName || 'Operador',
          deviceOrigin: navigator.userAgent.slice(0, 80),
          syncState: isOnline ? 'SINCRONIZADO' : 'LOCAL',
          category,
          description: description.slice(0, 500),
          createdAt: nowIso,
          updatedAt: serverTimestamp(),
        });
      } catch (e) {
        handleFirestoreError(e, OperationType.WRITE, path);
      }
    },
    [user, activeIncidentId, quickOp.name, profile, isOnline, updateLocal]
  );

  const saveCorporation = async (
    data: Omit<Corporation, 'id' | 'ownerId'> & { id?: string }
  ): Promise<Corporation> => {
    const id = data.id || makeSafeId('corp');
    if (!user) {
      const record: Corporation = {
        ...data,
        id,
        ownerId: LOCAL_UID,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      updateLocal((prev) => {
        const exists = prev.corporations.some((c) => c.id === id);
        return {
          ...prev,
          corporations: exists
            ? prev.corporations.map((c) => (c.id === id ? record : c))
            : [record, ...prev.corporations],
        };
      });
      setActiveCorpId(id);
      await logAudit('SALVAR_CORPORACAO', `Corporação: ${data.name}`);
      return record;
    }

    const path = `corporations/${id}`;
    try {
      const payload = stripUndefined({
        id,
        ownerId: user.uid,
        name: data.name.slice(0, 180),
        country: (data.country || 'Brasil').slice(0, 80),
        state: (data.state || '').slice(0, 80),
        city: (data.city || '').slice(0, 100),
        unit: (data.unit || '').slice(0, 120),
        address: (data.address || '').slice(0, 240),
        phone: (data.phone || '').slice(0, 40),
        commander: (data.commander || '').slice(0, 120),
        logoData: data.logoData ? data.logoData.slice(0, 39000) : '',
        updatedAt: serverTimestamp(),
      });
      if (data.id && corporations.some((c) => c.id === data.id)) {
        const existing = corporations.find((c) => c.id === data.id)!;
        await updateDoc(doc(db, 'corporations', id), { ...payload, id: existing.id, ownerId: existing.ownerId });
      } else {
        await setDoc(doc(db, 'corporations', id), { ...payload, createdAt: serverTimestamp() });
      }
      setActiveCorpId(id);
      await logAudit('SALVAR_CORPORACAO', `Corporação: ${data.name}`);
      return { ...data, id, ownerId: user.uid };
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  };

  const saveIncident = async (
    data: Omit<Incident, 'id' | 'ownerId' | 'corpId'> & { id?: string; corpId?: string }
  ): Promise<Incident> => {
    const id = data.id || makeSafeId('inc');
    const corpId = data.corpId || activeCorpId || 'corp-local';
    if (!user) {
      const record: Incident = {
        ...data,
        id,
        corpId,
        ownerId: LOCAL_UID,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      updateLocal((prev) => {
        const exists = prev.incidents.some((i) => i.id === id);
        return {
          ...prev,
          incidents: exists
            ? prev.incidents.map((i) => (i.id === id ? record : i))
            : [record, ...prev.incidents],
        };
      });
      setActiveIncidentId(id);
      await logAudit('ABRIR_OCORRENCIA', `${data.number}: ${data.title}`);
      return record;
    }

    const path = `incidents/${id}`;
    try {
      const payload = stripUndefined({
        id,
        corpId,
        ownerId: user.uid,
        number: data.number.slice(0, 60),
        title: data.title.slice(0, 180),
        category: data.category.slice(0, 80),
        date: data.date.slice(0, 20),
        openTime: data.openTime.slice(0, 20),
        address: data.address.slice(0, 240),
        city: data.city.slice(0, 100),
        lat: Number(data.lat) || -23.55052,
        lng: Number(data.lng) || -46.633308,
        commander: data.commander.slice(0, 120),
        description: (data.description || '').slice(0, 1500),
        severity: data.severity,
        status: data.status,
        closedAt: data.closedAt,
        updatedAt: serverTimestamp(),
      });
      if (data.id && incidents.some((i) => i.id === data.id)) {
        const existing = incidents.find((i) => i.id === data.id)!;
        await updateDoc(doc(db, 'incidents', id), {
          ...payload,
          id: existing.id,
          corpId: existing.corpId,
          ownerId: existing.ownerId,
        });
      } else {
        await setDoc(doc(db, 'incidents', id), { ...payload, createdAt: serverTimestamp() });
      }
      setActiveIncidentId(id);
      await logAudit('ABRIR_OCORRENCIA', `${data.number}: ${data.title}`);
      return { ...data, id, corpId, ownerId: user.uid };
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  };

  const saveFirefighter = async (
    data: Omit<Firefighter, 'id' | 'ownerId' | 'corpId'> & { id?: string }
  ): Promise<Firefighter> => {
    const id = data.id || makeSafeId('ff');
    const corpId = activeCorpId || 'corp-local';
    if (!user) {
      const record: Firefighter = { ...data, id, corpId, ownerId: LOCAL_UID, createdAt: new Date().toISOString() };
      updateLocal((prev) => {
        const exists = prev.firefighters.some((f) => f.id === id);
        return {
          ...prev,
          firefighters: exists
            ? prev.firefighters.map((f) => (f.id === id ? record : f))
            : [record, ...prev.firefighters],
        };
      });
      return record;
    }

    const path = `firefighters/${id}`;
    try {
      const payload = stripUndefined({
        ...data,
        id,
        corpId,
        ownerId: user.uid,
        fullName: data.fullName.slice(0, 140),
        functionalId: data.functionalId.slice(0, 60),
        specialties: (data.specialties || []).slice(0, 15),
        updatedAt: serverTimestamp(),
      });
      if (data.id && firefighters.some((f) => f.id === data.id)) {
        const existing = firefighters.find((f) => f.id === data.id)!;
        await updateDoc(doc(db, 'firefighters', id), {
          ...payload,
          id: existing.id,
          corpId: existing.corpId,
          ownerId: existing.ownerId,
        });
      } else {
        await setDoc(doc(db, 'firefighters', id), { ...payload, createdAt: serverTimestamp() });
      }
      return { ...data, id, corpId, ownerId: user.uid };
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  };

  const deleteFirefighter = async (id: string) => {
    if (!user) {
      updateLocal((prev) => ({ ...prev, firefighters: prev.firefighters.filter((f) => f.id !== id) }));
      return;
    }
    try {
      await deleteDoc(doc(db, 'firefighters', id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `firefighters/${id}`);
    }
  };

  // Generic local/cloud helper for incident subcollections
  const upsertSub = async <T extends { id: string }>(
    sub: string,
    storeKey: keyof LocalSnapshot,
    record: T
  ) => {
    if (!activeIncidentId) return;
    if (!user) {
      updateLocal((prev) => {
        const map = { ...(prev[storeKey] as unknown as Record<string, T[]>) };
        const arr = map[activeIncidentId] || [];
        const exists = arr.some((x) => x.id === record.id);
        map[activeIncidentId] = exists
          ? arr.map((x) => (x.id === record.id ? record : x))
          : [...arr, record];
        return { ...prev, [storeKey]: map };
      });
      return;
    }
    const path = `incidents/${activeIncidentId}/${sub}/${record.id}`;
    try {
      await setDoc(
        doc(db, 'incidents', activeIncidentId, sub, record.id),
        stripUndefined({
          ...(record as unknown as Record<string, unknown>),
          incidentId: activeIncidentId,
          ownerId: user.uid,
          updatedAt: serverTimestamp(),
        })
      );
    } catch (e) {
      handleFirestoreError(e, OperationType.WRITE, path);
    }
  };

  const removeSub = async <T extends { id: string }>(
    sub: string,
    storeKey: keyof LocalSnapshot,
    id: string
  ) => {
    if (!activeIncidentId) return;
    if (!user) {
      updateLocal((prev) => {
        const map = { ...(prev[storeKey] as unknown as Record<string, T[]>) };
        map[activeIncidentId] = (map[activeIncidentId] || []).filter((x) => x.id !== id);
        return { ...prev, [storeKey]: map };
      });
      return;
    }
    try {
      await deleteDoc(doc(db, 'incidents', activeIncidentId, sub, id));
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `incidents/${activeIncidentId}/${sub}/${id}`);
    }
  };

  const saveTeam = async (data: Omit<Team, 'id' | 'ownerId' | 'incidentId'> & { id?: string }) => {
    if (!activeIncidentId) return;
    await upsertSub<Team>('teams', 'teamsByIncident', {
      ...data,
      id: data.id || makeSafeId('tm'),
      incidentId: activeIncidentId,
      ownerId: user?.uid || LOCAL_UID,
      updatedAt: new Date().toISOString(),
    });
  };
  const deleteTeam = (id: string) => removeSub<Team>('teams', 'teamsByIncident', id);

  const saveMarker = async (data: Omit<TacticalMarker, 'id' | 'ownerId' | 'incidentId'> & { id?: string }) => {
    if (!activeIncidentId) return;
    await upsertSub<TacticalMarker>('markers', 'markersByIncident', {
      ...data,
      id: data.id || makeSafeId('mk'),
      incidentId: activeIncidentId,
      ownerId: user?.uid || LOCAL_UID,
      updatedAt: new Date().toISOString(),
    });
  };
  const deleteMarker = (id: string) => removeSub<TacticalMarker>('markers', 'markersByIncident', id);

  const saveZone = async (data: Omit<SafetyZone, 'id' | 'ownerId' | 'incidentId'> & { id?: string }) => {
    if (!activeIncidentId) return;
    await upsertSub<SafetyZone>('zones', 'zonesByIncident', {
      ...data,
      id: data.id || makeSafeId('zn'),
      incidentId: activeIncidentId,
      ownerId: user?.uid || LOCAL_UID,
      updatedAt: new Date().toISOString(),
    });
  };
  const deleteZone = (id: string) => removeSub<SafetyZone>('zones', 'zonesByIncident', id);

  const saveFloor = async (
    data: Omit<FloorPlan, 'id' | 'ownerId' | 'incidentId'> & { id?: string }
  ): Promise<FloorPlan> => {
    if (!activeIncidentId) throw new Error('Selecione uma ocorrência.');
    const rec: FloorPlan = {
      ...data,
      id: data.id || makeSafeId('flr'),
      incidentId: activeIncidentId,
      ownerId: user?.uid || LOCAL_UID,
      updatedAt: new Date().toISOString(),
    };
    await upsertSub<FloorPlan>('floors', 'floorsByIncident', rec);
    return rec;
  };
  const deleteFloor = (id: string) => removeSub<FloorPlan>('floors', 'floorsByIncident', id);

  const saveGasReading = async (data: Omit<GasReading, 'id' | 'ownerId' | 'incidentId'> & { id?: string }) => {
    if (!activeIncidentId) return;
    await upsertSub<GasReading>('readings', 'readingsByIncident', {
      ...data,
      id: data.id || makeSafeId('gas'),
      incidentId: activeIncidentId,
      ownerId: user?.uid || LOCAL_UID,
      updatedAt: new Date().toISOString(),
    });
    if (data.status === 'CRITICO') {
      await triggerAlert({
        type: 'ATMOSFERA_CRITICA',
        severity: 'EMERGENCIA',
        title: `Atmosfera Crítica — ${data.location}`,
        message: `O₂ ${data.o2}% | LEL ${data.lel}% | CO ${data.co} ppm | H₂S ${data.h2s} ppm`,
        lastPosition: data.location,
        equipmentInfo: `Instrumento: ${data.instrumentId}`,
      });
    }
  };

  const saveGuideline = async (data: Omit<GuidelineRecord, 'id' | 'ownerId' | 'incidentId'> & { id?: string }) => {
    if (!activeIncidentId) return;
    await upsertSub<GuidelineRecord>('guidelineRecords', 'guidelinesByIncident', {
      ...data,
      id: data.id || makeSafeId('gl'),
      incidentId: activeIncidentId,
      ownerId: user?.uid || LOCAL_UID,
      updatedAt: new Date().toISOString(),
    });
  };
  const deleteGuideline = (id: string) => removeSub<GuidelineRecord>('guidelineRecords', 'guidelinesByIncident', id);

  const triggerAlert = async (
    data: Omit<OperationalAlert, 'id' | 'ownerId' | 'incidentId' | 'createdAt' | 'acknowledged'>
  ) => {
    if (!activeIncidentId) return;
    setAlarmSilenced(false);
    await upsertSub<OperationalAlert>('alerts', 'alertsByIncident', {
      ...data,
      id: makeSafeId('alt'),
      incidentId: activeIncidentId,
      ownerId: user?.uid || LOCAL_UID,
      acknowledged: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    await logEvent('PASS', `Alerta [${data.severity}]: ${data.title} — ${data.message}`);
  };

  const acknowledgeAlert = async (id: string, actionsTaken: string) => {
    if (!activeIncidentId) return;
    if (!user) {
      updateLocal((prev) => {
        const list = (prev.alertsByIncident[activeIncidentId] || []).map((a) =>
          a.id === id ? { ...a, acknowledged: true, actionsTaken: actionsTaken.slice(0, 500) } : a
        );
        return { ...prev, alertsByIncident: { ...prev.alertsByIncident, [activeIncidentId]: list } };
      });
      await logEvent('SISTEMA', `Alerta ${id} reconhecido. Providências: ${actionsTaken}`);
      return;
    }
    try {
      await updateDoc(doc(db, 'incidents', activeIncidentId, 'alerts', id), {
        acknowledged: true,
        actionsTaken: actionsTaken.slice(0, 500),
        updatedAt: serverTimestamp(),
      });
      await logEvent('SISTEMA', `Alerta ${id} reconhecido. Providências: ${actionsTaken}`);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `incidents/${activeIncidentId}/alerts/${id}`);
    }
  };

  const updateUserRole = async (uid: string, role: UserRole) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'users', uid), { role, updatedAt: serverTimestamp() });
      await logAudit('ALTERAR_PERMISSAO', `Usuário ${uid} alterado para ${role}`);
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const activeCorp = corporations.find((c) => c.id === activeCorpId) || corporations[0] || null;
  const activeIncident = incidents.find((i) => i.id === activeIncidentId) || null;

  return (
    <SygmaContext.Provider
      value={{
        authReady,
        user,
        profile,
        authError,
        isCloudMode,
        signInWithGoogle,
        signOut,
        setQuickOperator,
        isOnline,
        soundEnabled,
        setSoundEnabled,
        activePassAlarm,
        silenceAlarm,
        corporations,
        activeCorp,
        setActiveCorpId,
        incidents,
        activeIncident,
        setActiveIncidentId,
        firefighters,
        teams,
        markers,
        zones,
        floors,
        gasReadings,
        guidelines,
        alerts,
        events,
        auditLogs,
        allUsers,
        saveCorporation,
        saveIncident,
        saveFirefighter,
        deleteFirefighter,
        saveTeam,
        deleteTeam,
        saveMarker,
        deleteMarker,
        saveZone,
        deleteZone,
        saveFloor,
        deleteFloor,
        saveGasReading,
        saveGuideline,
        deleteGuideline,
        triggerAlert,
        acknowledgeAlert,
        logEvent,
        logAudit,
        updateUserRole,
      }}
    >
      {children}
    </SygmaContext.Provider>
  );
};

export function useSygma() {
  const ctx = useContext(SygmaContext);
  if (!ctx) throw new Error('useSygma must be used within SygmaProvider');
  return ctx;
}
