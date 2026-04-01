import { ArrowLeft, CheckCircle, Clock, Target, Users, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SimulationStats, SimulationSummary } from '@/types';
import './Archive.css';

const API_BASE = 'http://localhost:3001';

interface ArchiveDetailProps {
  simulationId: string;
  onBack: () => void;
}

function ArchiveDetail({ simulationId, onBack }: ArchiveDetailProps) {
  const [simulation, setSimulation] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE}/api/simulations/${simulationId}`)
      .then((res) => res.json())
      .then((data) => {
        setSimulation(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [simulationId]);

  if (loading) return <div className="archive-loading">Loading...</div>;
  if (!simulation) return <div className="archive-loading">Simulation not found</div>;

  return (
    <div className="archive-detail">
      <button className="back-btn" onClick={onBack}>
        <ArrowLeft size={18} />
        Back to Archive
      </button>

      <div className="detail-header">
        <div className="detail-status">
          {simulation.success ? (
            <span className="status-badge success">
              <CheckCircle size={16} /> Goal Achieved
            </span>
          ) : (
            <span className="status-badge failed">
              <XCircle size={16} /> Goal Not Achieved
            </span>
          )}
        </div>
        <h1>{simulation.goal}</h1>
        <div className="detail-meta">
          <span>
            <Clock size={14} />{' '}
            {simulation.completedAt ? new Date(simulation.completedAt).toLocaleString() : 'N/A'}
          </span>
          <span>
            <Users size={14} /> {simulation.agents?.length || 0} agents
          </span>
          <span>
            <Target size={14} /> {simulation.outcomes?.length || 0} outcomes
          </span>
        </div>
      </div>

      {simulation.summary && (
        <div className="detail-section">
          <h2>Executive Summary</h2>
          <p className="summary-text">{simulation.summary}</p>
        </div>
      )}

      {simulation.analysis && (
        <div className="detail-section">
          <h2>Analysis & Insights</h2>
          <pre className="analysis-text">{simulation.analysis}</pre>
        </div>
      )}

      {simulation.outcomes && simulation.outcomes.length > 0 && (
        <div className="detail-section">
          <h2>Predicted Outcomes</h2>
          <div className="outcomes-list">
            {simulation.outcomes.map((outcome: any) => (
              <div key={outcome.id} className="outcome-card">
                <div className="outcome-header">
                  <h3>{outcome.title}</h3>
                  <span className="probability">{(outcome.probability * 100).toFixed(0)}%</span>
                </div>
                <p>{outcome.summary}</p>
                <div className="outcome-confidence">
                  Confidence: {(outcome.confidence * 100).toFixed(0)}%
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {simulation.sharedContext && simulation.sharedContext.length > 0 && (
        <div className="detail-section">
          <h2>Key Findings ({simulation.sharedContext.length})</h2>
          <div className="findings-list">
            {simulation.sharedContext.slice(-20).map((finding: any) => (
              <div key={finding.id} className="finding-card">
                <div className="finding-header">
                  <span className="finding-agent">{finding.agentLabel}</span>
                  <span className="finding-model">{finding.model}</span>
                </div>
                <p>{finding.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function Archive() {
  const [simulations, setSimulations] = useState<SimulationSummary[]>([]);
  const [stats, setStats] = useState<SimulationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_BASE}/api/simulations`)
      .then((res) => res.json())
      .then((data) => {
        setSimulations(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));

    fetch(`${API_BASE}/api/simulations/stats`)
      .then((res) => res.json())
      .then((data) => setStats(data))
      .catch(() => {});
  }, []);

  if (selectedId) {
    return <ArchiveDetail simulationId={selectedId} onBack={() => setSelectedId(null)} />;
  }

  if (loading) return <div className="archive-loading">Loading archive...</div>;

  return (
    <div className="archive">
      <div className="archive-header">
        <h1>Simulation Archive</h1>
        <p>Review past swarm predictions and outcomes</p>
      </div>

      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{stats.totalSimulations}</div>
            <div className="stat-label">Total Simulations</div>
          </div>
          <div className="stat-card success-stat">
            <div className="stat-value">{stats.successfulSimulations}</div>
            <div className="stat-label">Goals Achieved</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.totalOutcomes}</div>
            <div className="stat-label">Total Outcomes</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.totalAgents}</div>
            <div className="stat-label">Total Agents</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.successRate}%</div>
            <div className="stat-label">Success Rate</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{stats.avgOutcomesPerSimulation}</div>
            <div className="stat-label">Avg Outcomes</div>
          </div>
        </div>
      )}

      <div className="simulations-list">
        <h2>Simulation History</h2>
        {simulations.length === 0 ? (
          <div className="empty-state">
            <p>No completed simulations yet.</p>
            <p>Run a simulation to see results here.</p>
          </div>
        ) : (
          simulations.map((sim) => (
            <div key={sim.id} className="simulation-card" onClick={() => setSelectedId(sim.id)}>
              <div className="simulation-status">
                {sim.success ? (
                  <CheckCircle size={20} className="success-icon" />
                ) : sim.status === 'completed' ? (
                  <XCircle size={20} className="failed-icon" />
                ) : (
                  <Clock size={20} className="pending-icon" />
                )}
              </div>
              <div className="simulation-info">
                <h3>{sim.goal}</h3>
                <div className="simulation-meta">
                  <span>{sim.agentCount} agents</span>
                  <span>{sim.outcomeCount} outcomes</span>
                  {sim.completedAt && <span>{new Date(sim.completedAt).toLocaleDateString()}</span>}
                </div>
                {sim.summary && <p className="simulation-summary">{sim.summary}</p>}
              </div>
              <div className="simulation-result">{sim.success ? 'Achieved' : 'Not Achieved'}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
