import { Brain, Clock, FileText, Plus, Rocket, Settings, Target, Upload } from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';
import { FileModal } from '@/components/shared/FileModal';
import { useProjectStore } from '@/stores/projectStore';
import { useSettingsStore } from '@/stores/settingsStore';
import { useSimulationStore } from '@/stores/simulationStore';
import type { ContextFile, FileType, SimulationConfig } from '@/types';
import './SwarmConfig.css';

function calculateTimeRemaining(
  deadline: string | undefined,
): { days: number; hours: number; label: string } | null {
  if (!deadline) return null;

  const now = new Date();
  const deadlineDate = new Date(deadline);
  const diffMs = deadlineDate.getTime() - now.getTime();

  if (diffMs <= 0) {
    return { days: 0, hours: 0, label: 'Deadline passed' };
  }

  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

  let label = '';
  if (days > 0) {
    label = `${days} day${days > 1 ? 's' : ''}`;
    if (hours > 0) label += `, ${hours} hour${hours > 1 ? 's' : ''}`;
  } else if (hours > 0) {
    label = `${hours} hour${hours > 1 ? 's' : ''}`;
  } else {
    label = 'Less than an hour';
  }

  return { days, hours, label };
}

export function SwarmConfig() {
  const { activeProjectId, files, addFile, updateFile } = useProjectStore();
  const { createSimulation, startSimulation } = useSimulationStore();
  const { providers } = useSettingsStore();

  const [goal, setGoal] = useState('');
  const [deadline, setDeadline] = useState('');
  const [config, setConfig] = useState<SimulationConfig>({
    agentCount: 50,
    diversity: 0.7,
    communicationFrequency: 3,
    branchThreshold: 0.6,
    deadline: '',
  });
  const [dragOverType, setDragOverType] = useState<FileType | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<FileType>('context');
  const [selectedFile, setSelectedFile] = useState<ContextFile | null>(null);

  const contextFiles = files.filter((f) => f.type === 'context');
  const skillFiles = files.filter((f) => f.type === 'skills');
  const goalFiles = files.filter((f) => f.type === 'goals');

  const handleDrop = useCallback(
    async (e: React.DragEvent, type: FileType) => {
      e.preventDefault();
      setDragOverType(null);

      if (!activeProjectId) return;

      const droppedFiles = Array.from(e.dataTransfer.files);
      for (const file of droppedFiles) {
        const content = await file.text();
        await addFile({
          projectId: activeProjectId,
          type,
          name: file.name,
          content,
          mimeType: file.type,
          size: file.size,
        });
      }
    },
    [activeProjectId, addFile],
  );

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, type: FileType) => {
    if (!activeProjectId || !e.target.files) return;

    for (const file of Array.from(e.target.files)) {
      const content = await file.text();
      await addFile({
        projectId: activeProjectId,
        type,
        name: file.name,
        content,
        mimeType: file.type,
        size: file.size,
      });
    }
  };

  const handleCreateFile = (type: FileType) => {
    setModalType(type);
    setModalOpen(true);
  };

  const handleSaveFile = async (name: string, content: string, type: FileType) => {
    if (!activeProjectId) return;
    await addFile({
      projectId: activeProjectId,
      type,
      name,
      content,
      mimeType: 'text/markdown',
      size: new Blob([content]).size,
    });
  };

  const handleUpdateFile = async (id: string, name: string, content: string) => {
    await updateFile(id, name, content);
    setSelectedFile(null);
  };

  const handleEditFile = (file: ContextFile) => {
    setSelectedFile(file);
    setModalType(file.type);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedFile(null);
  };

  const handleLaunch = async () => {
    if (!activeProjectId || !goal.trim()) return;

    const enabledProviders = providers
      .filter((p) => p.enabled)
      .map((p) => ({
        name: p.name,
        baseUrl: p.baseUrl,
        apiKey: p.apiKey,
        model: p.defaultModel,
      }));

    const contextFiles = files
      .filter((f) => f.type === 'context')
      .map((f) => ({ type: f.type, name: f.name, content: f.content }));
    const skillsFiles = files
      .filter((f) => f.type === 'skills')
      .map((f) => ({ name: f.name, content: f.content }));
    const goalFiles = files
      .filter((f) => f.type === 'goals')
      .map((f) => ({ name: f.name, content: f.content }));

    const simulationConfig = {
      ...config,
      deadline,
    };

    await createSimulation(
      activeProjectId,
      goal,
      simulationConfig,
      enabledProviders,
      contextFiles,
      skillsFiles,
      goalFiles,
    );
    setTimeout(() => startSimulation(), 500);
  };

  const timeRemaining = useMemo(() => calculateTimeRemaining(deadline), [deadline]);

  return (
    <div className="swarm-config">
      <div className="config-header">
        <h2>Swarm Configuration</h2>
        <p>Configure your agent swarm and launch a simulation</p>
      </div>

      <div className="config-grid">
        <div className="config-section files-section">
          <div className="file-section-header">
            <h3>Context Files</h3>
            <button className="create-btn" onClick={() => handleCreateFile('context')}>
              <Plus size={14} />
              Create
            </button>
          </div>
          <div
            className={`drop-zone ${dragOverType === 'context' ? 'drag-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverType('context');
            }}
            onDragLeave={() => setDragOverType(null)}
            onDrop={(e) => handleDrop(e, 'context')}
          >
            <Upload size={20} />
            <span>Drop files</span>
            <label className="file-input-label">
              <input type="file" multiple onChange={(e) => handleFileSelect(e, 'context')} hidden />
              browse
            </label>
          </div>
          {contextFiles.length > 0 && (
            <div className="file-list">
              {contextFiles.map((f) => (
                <div key={f.id} className="file-chip" onClick={() => handleEditFile(f)}>
                  <FileText size={11} />
                  <span>{f.name}</span>
                </div>
              ))}
            </div>
          )}

          <div className="file-section-header" style={{ marginTop: 24 }}>
            <h3>Skills</h3>
            <button className="create-btn" onClick={() => handleCreateFile('skills')}>
              <Plus size={14} />
              Create
            </button>
          </div>
          <div
            className={`drop-zone ${dragOverType === 'skills' ? 'drag-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverType('skills');
            }}
            onDragLeave={() => setDragOverType(null)}
            onDrop={(e) => handleDrop(e, 'skills')}
          >
            <Upload size={20} />
            <span>Drop files</span>
            <label className="file-input-label">
              <input type="file" multiple onChange={(e) => handleFileSelect(e, 'skills')} hidden />
              browse
            </label>
          </div>
          {skillFiles.length > 0 && (
            <div className="file-list">
              {skillFiles.map((f) => (
                <div key={f.id} className="file-chip" onClick={() => handleEditFile(f)}>
                  <Brain size={11} />
                  <span>{f.name}</span>
                </div>
              ))}
            </div>
          )}

          <div className="file-section-header" style={{ marginTop: 24 }}>
            <h3>Goals</h3>
            <button className="create-btn" onClick={() => handleCreateFile('goals')}>
              <Plus size={14} />
              Create
            </button>
          </div>
          <div
            className={`drop-zone ${dragOverType === 'goals' ? 'drag-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverType('goals');
            }}
            onDragLeave={() => setDragOverType(null)}
            onDrop={(e) => handleDrop(e, 'goals')}
          >
            <Upload size={20} />
            <span>Drop files</span>
            <label className="file-input-label">
              <input type="file" multiple onChange={(e) => handleFileSelect(e, 'goals')} hidden />
              browse
            </label>
          </div>
          {goalFiles.length > 0 && (
            <div className="file-list">
              {goalFiles.map((f) => (
                <div key={f.id} className="file-chip" onClick={() => handleEditFile(f)}>
                  <Target size={11} />
                  <span>{f.name}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="config-section settings-section">
          <h3>
            <Settings size={16} />
            Swarm Settings
          </h3>

          <div className="setting-group">
            <label>
              <span>Agent Count</span>
              <span className="value">{config.agentCount}</span>
            </label>
            <input
              type="range"
              min="1"
              max="200"
              value={config.agentCount}
              onChange={(e) => setConfig({ ...config, agentCount: parseInt(e.target.value) })}
            />
            <div className="scale-buttons">
              <button onClick={() => setConfig({ ...config, agentCount: 10 })}>10</button>
              <button onClick={() => setConfig({ ...config, agentCount: 50 })}>50</button>
              <button onClick={() => setConfig({ ...config, agentCount: 100 })}>100</button>
              <button onClick={() => setConfig({ ...config, agentCount: 200 })}>200</button>
            </div>
          </div>

          <div className="setting-group">
            <label>
              <span>Diversity</span>
              <span className="value">{Math.round(config.diversity * 100)}%</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={config.diversity}
              onChange={(e) => setConfig({ ...config, diversity: parseFloat(e.target.value) })}
            />
          </div>

          <div className="setting-group">
            <label>
              <span>Communication</span>
              <span className="value">{config.communicationFrequency}s</span>
            </label>
            <input
              type="range"
              min="1"
              max="10"
              value={config.communicationFrequency}
              onChange={(e) =>
                setConfig({ ...config, communicationFrequency: parseInt(e.target.value) })
              }
            />
          </div>

          <div className="setting-group">
            <label>
              <span>Branch Threshold</span>
              <span className="value">{Math.round(config.branchThreshold * 100)}%</span>
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={config.branchThreshold}
              onChange={(e) =>
                setConfig({ ...config, branchThreshold: parseFloat(e.target.value) })
              }
            />
          </div>

          <div className="deadline-input">
            <label>
              <Clock size={14} />
              Target Deadline (Optional)
            </label>
            <div className="deadline-row">
              <input
                type="date"
                value={deadline}
                onChange={(e) => {
                  setDeadline(e.target.value);
                  setConfig({ ...config, deadline: e.target.value });
                }}
                min={new Date().toISOString().split('T')[0]}
              />
              {timeRemaining && (
                <span className="time-remaining">{timeRemaining.label} remaining</span>
              )}
            </div>
            <p className="deadline-hint">
              Set a target date to make the simulation time-aware. Agents will predict outcomes
              relative to this deadline.
            </p>
          </div>

          <div className="goal-input">
            <label>
              <Target size={14} />
              Simulation Goal
            </label>
            <textarea
              placeholder="What would you like the swarm to predict? (Include details like current metrics, targets, and constraints)"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              rows={5}
            />
          </div>

          <button
            className="launch-button"
            onClick={handleLaunch}
            disabled={!activeProjectId || !goal.trim()}
          >
            <Rocket size={18} />
            Launch Simulation
          </button>
        </div>
      </div>

      <FileModal
        isOpen={modalOpen}
        onClose={handleCloseModal}
        onSave={handleSaveFile}
        onUpdate={handleUpdateFile}
        file={selectedFile}
        fileType={modalType}
      />
    </div>
  );
}
