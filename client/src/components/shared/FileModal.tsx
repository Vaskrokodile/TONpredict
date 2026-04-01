import { X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ContextFile, FileType } from '@/types';
import './FileModal.css';

interface FileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (name: string, content: string, type: FileType) => void;
  onUpdate: (id: string, name: string, content: string) => void;
  file?: ContextFile | null;
  fileType: FileType;
}

export function FileModal({ isOpen, onClose, onSave, onUpdate, file, fileType }: FileModalProps) {
  const [name, setName] = useState('');
  const [content, setContent] = useState('');

  useEffect(() => {
    if (file) {
      setName(file.name);
      setContent(file.content);
    } else {
      setName('');
      setContent('');
    }
  }, [file, isOpen]);

  const handleSave = () => {
    if (!name.trim()) return;

    if (file) {
      onUpdate(file.id, name, content);
    } else {
      const fileName = name.endsWith('.md') ? name : `${name}.md`;
      onSave(fileName, content, fileType);
    }
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
    if (e.key === 's' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      handleSave();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="file-modal-overlay" onClick={onClose} onKeyDown={handleKeyDown}>
      <div className="file-modal" onClick={(e) => e.stopPropagation()}>
        <div className="file-modal-header">
          <h3>{file ? `Edit ${file.name}` : 'New File'}</h3>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="file-modal-body">
          {!file && (
            <div className="file-name-input">
              <input
                type="text"
                placeholder="filename.md"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
              />
            </div>
          )}

          <div className="file-content-input">
            <textarea
              placeholder="Write your markdown content here..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              autoFocus={!!file}
            />
          </div>

          <div className="file-modal-footer">
            <span className="hint">Cmd/Ctrl + S to save • Esc to close</span>
            <div className="actions">
              <button className="cancel-btn" onClick={onClose}>
                Cancel
              </button>
              <button
                className="save-btn"
                onClick={handleSave}
                disabled={!name.trim() || !content.trim()}
              >
                {file ? 'Update' : 'Create'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
