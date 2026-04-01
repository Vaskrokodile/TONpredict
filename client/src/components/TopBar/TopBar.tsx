import { Archive, ChevronDown, Rocket, Settings } from 'lucide-react';
import { useProjectStore } from '@/stores/projectStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useSimulationStore } from '@/stores/simulationStore';
import './TopBar.css';

interface TopBarProps {
  onOpenSettings: () => void;
  onOpenArchive?: () => void;
}

export function TopBar({ onOpenSettings, onOpenArchive }: TopBarProps) {
  const { projects, activeProjectId, setActiveProject, createProject } = useProjectStore();
  const { isRunning, startSimulation, stopSimulation, currentSimulation } = useSimulationStore();
  const { providers } = useSettingsStore();

  const activeProject = projects.find((p) => p.id === activeProjectId);
  const hasApiKey = providers.some((p) => p.enabled && p.apiKey);

  const handleLaunch = () => {
    if (isRunning || currentSimulation) {
      stopSimulation();
    } else {
      startSimulation();
    }
  };

  const handleCreateProject = async () => {
    const name = prompt('Project name:');
    if (name) {
      const project = await createProject(name, '');
      setActiveProject(project.id);
    }
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="logo">
          <svg width="26" height="26" viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="1.5" fill="none" />
            <circle cx="16" cy="10" r="2.5" fill="currentColor" />
            <circle cx="10" cy="20" r="2" fill="currentColor" />
            <circle cx="22" cy="20" r="2" fill="currentColor" />
            <line
              x1="16"
              y1="10"
              x2="10"
              y2="20"
              stroke="currentColor"
              strokeWidth="1"
              opacity="0.4"
            />
            <line
              x1="16"
              y1="10"
              x2="22"
              y2="20"
              stroke="currentColor"
              strokeWidth="1"
              opacity="0.4"
            />
          </svg>
          <span className="logo-text">SwarmForge</span>
        </div>

        <div className="project-selector">
          <button className="selector-button">
            <span>{activeProject?.name || 'Select Project'}</span>
            <ChevronDown size={16} />
          </button>
          <div className="selector-dropdown">
            {projects.map((p) => (
              <button
                key={p.id}
                className={`dropdown-item ${p.id === activeProjectId ? 'active' : ''}`}
                onClick={() => setActiveProject(p.id)}
              >
                {p.name}
              </button>
            ))}
            <button className="dropdown-item new-project" onClick={handleCreateProject}>
              + New Project
            </button>
          </div>
        </div>
      </div>

      <div className="topbar-right">
        {onOpenArchive && (
          <button className="archive-btn" onClick={onOpenArchive} title="View Archive">
            <Archive size={20} />
          </button>
        )}
        <button className="settings-btn" onClick={onOpenSettings}>
          <Settings size={20} />
        </button>
        <button
          className={`launch-btn ${isRunning ? 'stop' : ''}`}
          onClick={handleLaunch}
          disabled={!activeProjectId || !hasApiKey}
        >
          <Rocket size={18} />
          <span>{isRunning ? 'Stop' : 'Launch'}</span>
        </button>
      </div>
    </header>
  );
}
