import { useEffect, useState } from 'react';
import { Archive } from '@/components/Archive/Archive';
import { NeuronCanvas } from '@/components/NeuronCanvas/NeuronCanvas';
import { SettingsPanel } from '@/components/SettingsPanel/SettingsPanel';
import { Sidebar } from '@/components/Sidebar/Sidebar';
import { StatusBar } from '@/components/StatusBar/StatusBar';
import { SwarmConfig } from '@/components/SwarmConfig/SwarmConfig';
import { TopBar } from '@/components/TopBar/TopBar';
import { useProjectStore } from '@/stores/projectStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useSimulationStore } from '@/stores/simulationStore';
import './App.css';

export default function App() {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [showArchive, setShowArchive] = useState(false);
  const { loadProjects } = useProjectStore();
  const { loadProviders } = useSettingsStore();
  const { currentSimulation, tick, isRunning } = useSimulationStore();

  useEffect(() => {
    loadProjects();
    loadProviders();
  }, [loadProjects, loadProviders]);

  useEffect(() => {
    if (!isRunning) return;
    const interval = setInterval(() => tick(), 1000);
    return () => clearInterval(interval);
  }, [isRunning, tick]);

  if (showArchive) {
    return (
      <div className="app">
        <TopBar
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenArchive={() => setShowArchive(false)}
        />
        <div className="main-layout">
          <Sidebar />
          <div className="content-area">
            <Archive />
          </div>
        </div>
        <SettingsPanel isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
      </div>
    );
  }

  return (
    <div className="app">
      <TopBar
        onOpenSettings={() => setSettingsOpen(true)}
        onOpenArchive={() => setShowArchive(true)}
      />
      <div className="main-layout">
        <Sidebar />
        <div className="content-area">{currentSimulation ? <NeuronCanvas /> : <SwarmConfig />}</div>
      </div>
      <StatusBar />
      <SettingsPanel isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
