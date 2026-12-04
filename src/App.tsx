import { useState } from 'react';
import { Header } from './components/layout/Header';
import { Sidebar } from './components/layout/Sidebar';
import { ToastContainer } from './components/ui/ToastContainer';
import { AerionProvider, useAerion } from './context/AerionContext';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ControlsPage } from './pages/ControlsPage';
import { DashboardPage } from './pages/DashboardPage';
import { DevicesPage } from './pages/DevicesPage';
import { LiveMonitoringPage } from './pages/LiveMonitoringPage';
import { SettingsPage } from './pages/SettingsPage';

function AerionShell() {
  const { activeModule } = useAerion();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const renderActivePage = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardPage />;
      case 'devices':
        return <DevicesPage />;
      case 'monitoring':
        return <LiveMonitoringPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'controls':
        return <ControlsPage />;
      case 'settings':
        return <SettingsPage />;
    }
  };

  return (
    <div className="flex min-h-dvh bg-slate-50 text-slate-900">
      <Sidebar mobileOpen={mobileMenuOpen} onMobileClose={() => setMobileMenuOpen(false)} />

      <div className="flex min-w-0 flex-1 flex-col">
        <Header
          mobileMenuOpen={mobileMenuOpen}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">{renderActivePage()}</div>
        </main>
      </div>

      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <AerionProvider>
      <AerionShell />
    </AerionProvider>
  );
}

