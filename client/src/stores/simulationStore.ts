import { create } from 'zustand';
import type { Agent, Outcome, Simulation, SimulationConfig } from '@/types';

interface SimulationState {
  currentSimulation: Simulation | null;
  isRunning: boolean;
  isPaused: boolean;
  elapsedTime: number;
  ws: WebSocket | null;
  apiBaseUrl: string;

  createSimulation: (
    projectId: string,
    goal: string,
    config: SimulationConfig,
    providers: unknown[],
    contextFiles: unknown[],
    skillsFiles: unknown[],
    goalFiles: unknown[],
  ) => Promise<void>;
  startSimulation: () => Promise<void>;
  pauseSimulation: () => Promise<void>;
  resumeSimulation: () => Promise<void>;
  stopSimulation: () => Promise<void>;
  scaleAgents: (targetCount: number) => Promise<void>;
  updateAgent: (id: string, updates: Partial<Agent>) => void;
  addOutcome: (outcome: Outcome) => void;
  connectWebSocket: (simulationId: string) => void;
  disconnectWebSocket: () => void;
  tick: () => void;
}

export const useSimulationStore = create<SimulationState>((set, get) => ({
  currentSimulation: null,
  isRunning: false,
  isPaused: false,
  elapsedTime: 0,
  ws: null,
  apiBaseUrl: '/api',

  createSimulation: async (
    projectId,
    goal,
    config,
    providers,
    contextFiles,
    skillsFiles,
    goalFiles,
  ) => {
    const response = await fetch(`${get().apiBaseUrl}/simulate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        projectId,
        goal,
        config,
        providers,
        contextFiles,
        skillsFiles,
        goalFiles,
      }),
    });

    const data = await response.json();

    const simulation: Simulation = {
      id: data.simulationId,
      projectId,
      goal,
      config,
      status: 'idle',
      agents: data.agents,
      outcomes: [],
    };

    set({ currentSimulation: simulation, elapsedTime: 0 });
    get().connectWebSocket(data.simulationId);
  },

  startSimulation: async () => {
    const simulation = get().currentSimulation;
    if (!simulation) return;

    const response = await fetch(`${get().apiBaseUrl}/simulate/${simulation.id}/start`, {
      method: 'POST',
    });

    if (response.ok) {
      set({ isRunning: true, isPaused: false });
      set((state) => ({
        currentSimulation: state.currentSimulation
          ? { ...state.currentSimulation, status: 'running', startedAt: new Date() }
          : null,
      }));
    }
  },

  pauseSimulation: async () => {
    const simulation = get().currentSimulation;
    if (!simulation) return;

    await fetch(`${get().apiBaseUrl}/simulate/${simulation.id}/pause`, { method: 'POST' });
    set({ isPaused: true });
  },

  resumeSimulation: async () => {
    const simulation = get().currentSimulation;
    if (!simulation) return;

    await fetch(`${get().apiBaseUrl}/simulate/${simulation.id}/resume`, { method: 'POST' });
    set({ isPaused: false });
  },

  stopSimulation: async () => {
    const simulation = get().currentSimulation;
    if (!simulation) return;

    await fetch(`${get().apiBaseUrl}/simulate/${simulation.id}/stop`, { method: 'POST' });

    set({
      isRunning: false,
      isPaused: false,
      elapsedTime: 0,
      currentSimulation: null,
    });

    get().disconnectWebSocket();
  },

  scaleAgents: async (targetCount) => {
    const simulation = get().currentSimulation;
    if (!simulation) return;

    const response = await fetch(`${get().apiBaseUrl}/simulate/${simulation.id}/scale`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetCount }),
    });

    if (response.ok) {
      const data = await response.json();
      set((state) => ({
        currentSimulation: state.currentSimulation
          ? {
              ...state.currentSimulation,
              config: { ...state.currentSimulation.config, agentCount: data.agentCount },
            }
          : null,
      }));
    }
  },

  updateAgent: (id, updates) => {
    set((state) => ({
      currentSimulation: state.currentSimulation
        ? {
            ...state.currentSimulation,
            agents: state.currentSimulation.agents.map((a) =>
              a.id === id ? { ...a, ...updates } : a,
            ),
          }
        : null,
    }));
  },

  addOutcome: (outcome) => {
    set((state) => ({
      currentSimulation: state.currentSimulation
        ? { ...state.currentSimulation, outcomes: [...state.currentSimulation.outcomes, outcome] }
        : null,
    }));
  },

  connectWebSocket: (simulationId) => {
    const wsUrl = `ws://${window.location.hostname}:3001/ws/simulate?simulationId=${simulationId}`;
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => {
      console.log('WebSocket connected');
    };

    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        const { event: eventType, data } = message;

        switch (eventType) {
          case 'agent-spawned':
            set((state) => ({
              currentSimulation: state.currentSimulation
                ? { ...state.currentSimulation, agents: [...state.currentSimulation.agents, data] }
                : null,
            }));
            break;

          case 'agent-updated':
            get().updateAgent(data.id, data);
            break;

          case 'outcome-found':
            get().addOutcome(data);
            break;

          case 'finding-shared':
            set((state) => ({
              currentSimulation: state.currentSimulation
                ? {
                    ...state.currentSimulation,
                    sharedFindings: [...(state.currentSimulation.sharedFindings || []), data],
                  }
                : null,
            }));
            break;

          case 'simulation-started':
          case 'simulation-resumed':
            set({ isRunning: true, isPaused: false });
            break;

          case 'simulation-paused':
            set({ isPaused: true });
            break;

          case 'simulation-stopped':
            set({ isRunning: false, isPaused: false, currentSimulation: null });
            get().disconnectWebSocket();
            break;

          case 'simulation-completed':
            set((state) => ({
              isRunning: false,
              currentSimulation: state.currentSimulation
                ? {
                    ...state.currentSimulation,
                    status: 'completed',
                    outcomes: data.outcomes || state.currentSimulation.outcomes,
                    success: data.success,
                    summary: data.summary,
                  }
                : null,
            }));
            break;

          case 'simulation-state':
            set((state) => ({
              isRunning: data.status === 'running',
              isPaused: data.status === 'paused',
              currentSimulation: state.currentSimulation
                ? {
                    ...state.currentSimulation,
                    status: data.status,
                    agents: data.agents,
                    outcomes: data.outcomes || state.currentSimulation.outcomes,
                    sharedFindings: data.sharedContext || state.currentSimulation.sharedFindings,
                  }
                : null,
            }));
            break;
        }
      } catch (error) {
        console.error('WebSocket message parse error:', error);
      }
    };

    ws.onclose = () => {
      console.log('WebSocket disconnected');
    };

    ws.onerror = (error) => {
      console.error('WebSocket error:', error);
    };

    set({ ws });
  },

  disconnectWebSocket: () => {
    const ws = get().ws;
    if (ws) {
      ws.close();
      set({ ws: null });
    }
  },

  tick: () => {
    if (!get().isRunning || get().isPaused) return;
    set((state) => ({ elapsedTime: state.elapsedTime + 1 }));
  },
}));
