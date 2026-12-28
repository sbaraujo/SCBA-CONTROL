import React, { useState } from 'react';
import {
  LayoutDashboard,
  Flame,
  Map,
  Layers,
  Users,
  UserCheck,
  ShieldAlert,
  Anchor,
  Wind,
  AlertTriangle,
  FileDown,
  BookOpen,
  Settings,
  Menu,
  X,
  Home,
  WifiOff,
  LogOut,
  VolumeX,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SygmaProvider, useSygma } from './context/SygmaContext';
import { LandingScreen } from './components/LandingScreen';
import { IncidentWizard } from './components/IncidentWizard';
import { CommanderDashboard } from './components/CommanderDashboard';
import { TacticalMapView } from './components/TacticalMapView';
import { FloorPlanView } from './components/FloorPlanView';
import { TeamManager } from './components/TeamManager';
import { PersonnelManager } from './components/PersonnelManager';
import { ScbaPassView } from './components/ScbaPassView';
import { GuidelinesView } from './components/GuidelinesView';
import { AtmosphereView } from './components/AtmosphereView';
import { AlertsView } from './components/AlertsView';
import { ReportsView, SettingsRbacView } from './components/ReportsSettingsView';
import { TechnicalLibrary } from './components/TechnicalLibrary';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SygmaFooter } from './components/SygmaFooter';
import { ActiveModule, ROLE_LABELS } from './types/sygma';

type ScreenMode = 'landing' | 'new_incident' | 'library' | 'settings_standalone' | 'workspace';

const NAV_ITEMS: Array<{ id: ActiveModule; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Painel Comando', icon: LayoutDashboard },
  { id: 'incident', label: 'Ocorrência', icon: Flame },
  { id: 'map', label: 'Mapa Tático', icon: Map },
  { id: 'floors', label: 'Plantas PDF', icon: Layers },
  { id: 'teams', label: 'Equipes / Entrada', icon: Users },
  { id: 'personnel', label: 'Bombeiros', icon: UserCheck },
  { id: 'scba', label: 'EPR & PASS', icon: ShieldAlert },
  { id: 'guidelines', label: 'Cordas-Guia', icon: Anchor },
  { id: 'atmosphere', label: 'Atmosfera', icon: Wind },
  { id: 'alerts', label: 'Emergências', icon: AlertTriangle },
  { id: 'reports', label: 'Relatórios PDF', icon: FileDown },
  { id: 'library', label: 'Biblioteca EPR', icon: BookOpen },
  { id: 'settings', label: 'Configurações', icon: Settings },
];

const SygmaShell: React.FC = () => {
  const {
    authReady,
    user,
    profile,
    signOut,
    isOnline,
    activeIncident,
    setActiveIncidentId,
    alerts,
    activePassAlarm,
    silenceAlarm,
  } = useSygma();

  const [screen, setScreen] = useState<ScreenMode>('landing');
  const [activeModule, setActiveModule] = useState<ActiveModule>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const openAlertsCount = alerts.filter((a) => !a.acknowledged).length;

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#070B12] flex items-center justify-center text-slate-300 text-sm">
        Inicializando SYGMA Fire Command &amp; Rescue...
      </div>
    );
  }

  if (screen === 'landing') {
    return (
      <LandingScreen
        onStartNew={() => setScreen('new_incident')}
        onOpenExisting={(inc) => {
          setActiveIncidentId(inc.id);
          setActiveModule('dashboard');
          setScreen('workspace');
        }}
        onOpenSettings={() => setScreen('settings_standalone')}
        onOpenLibrary={() => setScreen('library')}
      />
    );
  }

  if (screen === 'library') {
    return (
      <div className="min-h-screen bg-[#120404] text-red-50 flex flex-col justify-between">
        <div className="flex-1">
          <TechnicalLibrary onBack={() => setScreen('landing')} />
        </div>
        <SygmaFooter />
      </div>
    );
  }

  if (screen === 'settings_standalone') {
    return (
      <div className="min-h-screen bg-[#120404] text-red-50 flex flex-col justify-between">
        <div className="flex-1">
          <div className="border-b border-red-900/60 bg-[#1A0606] px-5 py-3 flex items-center justify-between">
            <span className="font-display text-xl font-bold text-amber-400">
              SYGMA FIRE COMMAND &amp; RESCUE
            </span>
            <button
              onClick={() => setScreen('landing')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-red-800 bg-[#3B1111] hover:bg-[#521717] text-xs text-red-50"
            >
              <Home className="w-3.5 h-3.5" /> Tela Inicial
            </button>
          </div>
          <SettingsRbacView />
        </div>
        <SygmaFooter />
      </div>
    );
  }

  if (screen === 'new_incident' || !activeIncident) {
    return (
      <div className="min-h-screen bg-[#120404] text-red-50 flex flex-col justify-between">
        <div className="flex-1">
          <IncidentWizard
            onComplete={() => {
              setActiveModule('dashboard');
              setScreen('workspace');
            }}
            onCancel={() => setScreen('landing')}
          />
        </div>
        <SygmaFooter />
      </div>
    );
  }

  const navigate = (m: ActiveModule) => {
    setActiveModule(m);
    setSidebarOpen(false);
  };

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <CommanderDashboard onNavigate={navigate} />;
      case 'incident':
        return (
          <IncidentWizard
            editExisting
            onComplete={() => setActiveModule('dashboard')}
            onCancel={() => setActiveModule('dashboard')}
          />
        );
      case 'map':
        return <TacticalMapView />;
      case 'floors':
        return <FloorPlanView />;
      case 'teams':
        return <TeamManager />;
      case 'personnel':
        return <PersonnelManager />;
      case 'scba':
        return <ScbaPassView />;
      case 'guidelines':
        return <GuidelinesView />;
      case 'atmosphere':
        return <AtmosphereView />;
      case 'alerts':
        return <AlertsView />;
      case 'reports':
        return <ReportsView />;
      case 'library':
        return <TechnicalLibrary />;
      case 'settings':
        return <SettingsRbacView />;
      default:
        return <CommanderDashboard onNavigate={navigate} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#070B12] text-slate-100 flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 lg:hidden"
        />
      )}

      {/* Left Command Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-60 bg-[#0B1120] border-r border-slate-800 flex flex-col transform transition-transform lg:translate-x-0 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-4 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <button
            onClick={() => setScreen('landing')}
            className="flex items-center gap-2.5 text-left min-w-0"
          >
            <img src="/icon.svg" alt="SYGMA" className="w-7 h-7 shrink-0" referrerPolicy="no-referrer" />
            <span className="font-display text-xl font-bold italic tracking-wide truncate">
              <span className="text-white">SYGMA </span>
              <span className="text-amber-400">FIRE</span>
            </span>
          </button>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeModule === id;
            const showAlertBadge = id === 'alerts' && openAlertsCount > 0;
            return (
              <button
                key={id}
                onClick={() => navigate(id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-gradient-to-r from-red-600 via-orange-600 to-amber-500 text-white font-semibold shadow-md'
                    : 'text-red-100/80 hover:bg-[#3A1010] hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  {label}
                </span>
                {showAlertBadge && (
                  <span
                    className={`font-mono-tabular text-[10px] font-bold px-1.5 py-0.5 rounded ${
                      active ? 'bg-red-700 text-white' : 'bg-red-600 text-white'
                    }`}
                  >
                    {openAlertsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800 space-y-2 text-xs">
          {profile && (
            <div className="px-2">
              <div className="font-semibold text-white truncate">
                {profile.displayName}
              </div>
              <div className="text-[11px] text-amber-300 truncate">
                {ROLE_LABELS[profile.role].label}
              </div>
            </div>
          )}
          <div className="flex gap-1.5">
            <button
              onClick={() => setScreen('landing')}
              className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
            >
              <Home className="w-3.5 h-3.5" /> Início
            </button>
            {user && (
              <button
                onClick={async () => {
                  await signOut();
                  setScreen('landing');
                }}
                className="flex-1 inline-flex items-center justify-center gap-1 py-2 rounded-md border border-slate-700 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px]"
              >
                <LogOut className="w-3.5 h-3.5" /> Sair
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Command Header */}
        <header className="h-16 border-b border-slate-800 bg-[#0B1120] px-4 flex items-center justify-between gap-4 shrink-0 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-md text-slate-300 hover:bg-slate-800"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">
                {activeIncident.number} — {activeIncident.title}
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {activeIncident.category} · {activeIncident.status.replace('_', ' ')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 whitespace-nowrap">
                <WifiOff className="w-3.5 h-3.5" />
                Offline
              </span>
            )}
            {activePassAlarm && (
              <button
                onClick={silenceAlarm}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-red-600 hover:bg-red-500 text-xs font-semibold text-white pass-emergency-glow whitespace-nowrap"
              >
                <VolumeX className="w-3.5 h-3.5" />
                Silenciar
              </button>
            )}
            <PWAInstallButton compact />
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 overflow-y-auto pb-16 lg:pb-0 flex flex-col">
          <div className="flex-1">{renderModule()}</div>
          {activeModule !== 'map' && activeModule !== 'floors' && <SygmaFooter compact />}
        </main>

        {/* Mobile Quick Field Nav Bar (<= 15% viewport height) */}
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-[#0B1120] border-t border-slate-800 grid grid-cols-5 no-print">
          {[
            { id: 'dashboard' as ActiveModule, label: 'Painel', icon: LayoutDashboard },
            { id: 'map' as ActiveModule, label: 'Mapa', icon: Map },
            { id: 'floors' as ActiveModule, label: 'Plantas', icon: Layers },
            { id: 'teams' as ActiveModule, label: 'Equipes', icon: Users },
            { id: 'alerts' as ActiveModule, label: 'Alertas', icon: AlertTriangle },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => navigate(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                activeModule === id ? 'text-amber-400' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <SygmaProvider>
        <SygmaShell />
      </SygmaProvider>
    </ErrorBoundary>
  );
}
