import { Check, Eye, EyeOff, Key, Loader2, X } from 'lucide-react';
import { useState } from 'react';
import { PROVIDER_MODELS, useSettingsStore } from '@/stores/settingsStore';
import './SettingsPanel.css';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

const PROVIDER_INFO: Record<string, { name: string; url: string; requiresKey: boolean }> = {
  ollama: {
    name: 'Ollama (Local)',
    url: 'https://ollama.ai',
    requiresKey: false,
  },
  groq: {
    name: 'Groq (Free Tier)',
    url: 'https://console.groq.com/keys',
    requiresKey: true,
  },
  openai: {
    name: 'OpenAI',
    url: 'https://platform.openai.com/api-keys',
    requiresKey: true,
  },
  anthropic: {
    name: 'Anthropic',
    url: 'https://console.anthropic.com/settings/keys',
    requiresKey: true,
  },
};

export function SettingsPanel({ isOpen, onClose }: SettingsPanelProps) {
  const { providers, updateProvider } = useSettingsStore();
  const [testingId, setTestingId] = useState<string | null>(null);
  const [showKey, setShowKey] = useState<Record<string, boolean>>({});
  const [testResults, setTestResults] = useState<Record<string, 'success' | 'error' | null>>({});

  const handleToggleEnabled = async (id: string, enabled: boolean) => {
    await updateProvider(id, { enabled });
  };

  const handleSaveKey = async (id: string, apiKey: string) => {
    await updateProvider(id, { apiKey });
  };

  const handleSaveBaseUrl = async (id: string, baseUrl: string) => {
    await updateProvider(id, { baseUrl });
  };

  const handleTestConnection = async (provider: (typeof providers)[0]) => {
    setTestingId(provider.id);
    setTestResults((prev) => ({ ...prev, [provider.id]: null }));

    try {
      let success = false;

      if (provider.name === 'ollama') {
        const response = await fetch(`${provider.baseUrl || 'http://localhost:11434'}/api/tags`);
        success = response.ok;
      } else if (provider.apiKey) {
        const response = await fetch(
          `${provider.baseUrl || 'https://api.groq.com/openai/v1'}/models`,
          {
            headers: {
              Authorization: `Bearer ${provider.apiKey}`,
            },
          },
        );
        success = response.ok;
      }

      setTestResults((prev) => ({ ...prev, [provider.id]: success ? 'success' : 'error' }));
    } catch {
      setTestResults((prev) => ({ ...prev, [provider.id]: 'error' }));
    }

    setTestingId(null);
  };

  const toggleShowKey = (id: string) => {
    setShowKey((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (!isOpen) return null;

  return (
    <div className="settings-overlay" onClick={onClose}>
      <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <h2>AI Providers</h2>
          <button className="close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="settings-content">
          <div className="settings-section">
            <h3>
              <Key size={14} />
              Configure AI Providers
            </h3>
            <p className="section-desc">
              Enable providers and enter API keys. Ollama runs locally for free.
            </p>

            <div className="provider-list">
              {providers.map((provider) => {
                const info = PROVIDER_INFO[provider.id] || {
                  name: provider.name,
                  url: '',
                  requiresKey: true,
                };
                const models = PROVIDER_MODELS[provider.id] || [];
                const isOllama = provider.name === 'ollama';

                return (
                  <div
                    key={provider.id}
                    className={`provider-card ${provider.enabled ? 'enabled' : ''}`}
                  >
                    <div className="provider-header">
                      <div className="provider-info">
                        <label className="toggle">
                          <input
                            type="checkbox"
                            checked={provider.enabled}
                            onChange={(e) => handleToggleEnabled(provider.id, e.target.checked)}
                          />
                          <span className="toggle-slider" />
                        </label>
                        <span className="provider-name">{info.name}</span>
                      </div>
                      <a
                        href={info.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="get-key"
                      >
                        {info.requiresKey ? 'Get Key' : 'Learn More'}
                      </a>
                    </div>

                    <div className="provider-body">
                      {isOllama && (
                        <div className="input-group">
                          <input
                            type="text"
                            placeholder="http://localhost:11434"
                            defaultValue={provider.baseUrl}
                            onBlur={(e) => handleSaveBaseUrl(provider.id, e.target.value)}
                            className="api-key-input"
                          />
                        </div>
                      )}

                      {!isOllama && info.requiresKey && (
                        <div className="input-group">
                          <input
                            type={showKey[provider.id] ? 'text' : 'password'}
                            placeholder={`Enter API key`}
                            defaultValue={provider.apiKey}
                            onBlur={(e) => handleSaveKey(provider.id, e.target.value)}
                            className="api-key-input"
                          />
                          <button className="icon-btn" onClick={() => toggleShowKey(provider.id)}>
                            {showKey[provider.id] ? <EyeOff size={14} /> : <Eye size={14} />}
                          </button>
                        </div>
                      )}

                      <select
                        className="model-select"
                        value={provider.defaultModel}
                        onChange={(e) =>
                          updateProvider(provider.id, { defaultModel: e.target.value })
                        }
                      >
                        {models.map((model) => (
                          <option key={model} value={model}>
                            {model}
                          </option>
                        ))}
                      </select>

                      <div className="test-row">
                        <button
                          className={`test-btn ${testResults[provider.id] || ''}`}
                          onClick={() => handleTestConnection(provider)}
                          disabled={
                            (isOllama || !provider.apiKey) && testResults[provider.id] === null
                              ? false
                              : testingId === provider.id
                          }
                        >
                          {testingId === provider.id ? (
                            <>
                              <Loader2 size={12} className="spin" />
                              Testing...
                            </>
                          ) : testResults[provider.id] === 'success' ? (
                            <>
                              <Check size={12} />
                              Connected
                            </>
                          ) : testResults[provider.id] === 'error' ? (
                            <>
                              <X size={12} />
                              Failed
                            </>
                          ) : (
                            'Test Connection'
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
