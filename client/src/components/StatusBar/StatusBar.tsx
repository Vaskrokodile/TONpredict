import { AlertCircle, Bot, Calendar, Clock, Zap } from 'lucide-react';
import { useSimulationStore } from '@/stores/simulationStore';
import './StatusBar.css';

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
    label = `${days}d ${hours}h left`;
  } else if (hours > 0) {
    const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    label = `${hours}h ${mins}m left`;
  } else {
    const mins = Math.floor(diffMs / (1000 * 60));
    label = `${mins}m left`;
  }

  return { days, hours, label };
}

export function StatusBar() {
  const { currentSimulation, isRunning, isPaused, elapsedTime } = useSimulationStore();

  const formatElapsed = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    if (seconds < 3600) {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}m ${secs}s`;
    }
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    return `${hours}h ${mins}m`;
  };

  const timeRemaining = calculateTimeRemaining(currentSimulation?.config?.deadline);

  return (
    <footer className="statusbar">
      <div className="status-item">
        <Bot size={13} />
        <span>Agents:</span>
        <strong>{currentSimulation?.agents.length || 0}</strong>
      </div>

      <div className="status-item">
        <Zap size={13} />
        <span>Outcomes:</span>
        <strong>{currentSimulation?.outcomes.length || 0}</strong>
      </div>

      <div className="status-item">
        <Clock size={13} />
        <span>Elapsed:</span>
        <strong>{formatElapsed(elapsedTime)}</strong>
      </div>

      {timeRemaining && (
        <div className="status-item deadline">
          <Calendar size={13} />
          <span>Deadline:</span>
          <strong>{timeRemaining.label}</strong>
        </div>
      )}

      {isRunning && !isPaused && (
        <div className="status-indicator running">
          <span className="pulse" />
          <span>Running</span>
        </div>
      )}

      {isPaused && (
        <div className="status-indicator paused">
          <AlertCircle size={13} />
          <span>Paused</span>
        </div>
      )}
    </footer>
  );
}
