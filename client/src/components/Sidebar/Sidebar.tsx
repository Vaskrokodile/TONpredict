import { Brain, FileText, FolderOpen, Plus, Target, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { FileModal } from '@/components/shared/FileModal';
import { useProjectStore } from '@/stores/projectStore';
import { useSimulationStore } from '@/stores/simulationStore';
import type { ContextFile, FileType } from '@/types';
import './Sidebar.css';

export function Sidebar() {
  const {
    projects,
    activeProjectId,
    setActiveProject,
    deleteProject,
    files,
    addFile,
    removeFile,
    updateFile,
  } = useProjectStore();
  const { currentSimulation } = useSimulationStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [modalType, setModalType] = useState<FileType>('context');
  const [selectedFile, setSelectedFile] = useState<ContextFile | null>(null);

  const activeProject = projects.find((p) => p.id === activeProjectId);
  const contextFiles = files.filter((f) => f.type === 'context');
  const skillFiles = files.filter((f) => f.type === 'skills');
  const goalFiles = files.filter((f) => f.type === 'goals');

  const handleDeleteProject = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('Delete this project?')) {
      await deleteProject(id);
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

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <FolderOpen size={16} />
        <span>Projects</span>
      </div>

      <div className="project-list">
        {projects.map((project) => (
          <div
            key={project.id}
            className={`project-item ${project.id === activeProjectId ? 'active' : ''}`}
            onClick={() => setActiveProject(project.id)}
          >
            <span className="project-name">{project.name}</span>
            <button className="delete-btn" onClick={(e) => handleDeleteProject(e, project.id)}>
              <Trash2 size={13} />
            </button>
          </div>
        ))}
      </div>

      {activeProject && !currentSimulation && (
        <div className="files-section">
          <div className="file-group">
            <div className="file-group-header">
              <FileText size={12} />
              <span>Context</span>
              <span className="count">{contextFiles.length}</span>
              <button className="add-btn" onClick={() => handleCreateFile('context')}>
                <Plus size={12} />
              </button>
            </div>
            {contextFiles.map((file) => (
              <div key={file.id} className="file-item">
                <span onClick={() => handleEditFile(file)}>{file.name}</span>
                <button onClick={() => removeFile(file.id)}>
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
          </div>

          <div className="file-group">
            <div className="file-group-header">
              <Brain size={12} />
              <span>Skills</span>
              <span className="count">{skillFiles.length}</span>
              <button className="add-btn" onClick={() => handleCreateFile('skills')}>
                <Plus size={12} />
              </button>
            </div>
            {skillFiles.map((file) => (
              <div key={file.id} className="file-item">
                <span onClick={() => handleEditFile(file)}>{file.name}</span>
                <button onClick={() => removeFile(file.id)}>
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
          </div>

          <div className="file-group">
            <div className="file-group-header">
              <Target size={12} />
              <span>Goals</span>
              <span className="count">{goalFiles.length}</span>
              <button className="add-btn" onClick={() => handleCreateFile('goals')}>
                <Plus size={12} />
              </button>
            </div>
            {goalFiles.map((file) => (
              <div key={file.id} className="file-item">
                <span onClick={() => handleEditFile(file)}>{file.name}</span>
                <button onClick={() => removeFile(file.id)}>
                  <Trash2 size={11} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <FileModal
        isOpen={modalOpen}
        onClose={handleCloseModal}
        onSave={handleSaveFile}
        onUpdate={handleUpdateFile}
        file={selectedFile}
        fileType={modalType}
      />
    </aside>
  );
}
