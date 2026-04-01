export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ContextFile {
  id: string;
  projectId: string;
  type: 'context' | 'skills' | 'goals';
  name: string;
  content: string;
  mimeType: string;
  size: number;
  uploadedAt: Date;
}

export interface ApiProvider {
  id: string;
  name: 'openai' | 'anthropic' | 'google' | 'groq' | 'ollama' | 'xai' | 'openrouter';
  apiKey: string;
  baseUrl?: string;
  defaultModel: string;
  enabled: boolean;
}

export interface AgentPersonality {
  cautiousness: number;
  creativity: number;
  sociability: number;
}

export interface Agent {
  id: string;
  simulationId: string;
  personality: AgentPersonality;
  parentId?: string;
  status: 'idle' | 'thinking' | 'communicating' | 'responding' | 'done';
  position: { x: number; y: number };
  color: string;
  label: string;
  model: string;
  output?: string;
  findings: string[];
}

export interface SharedFinding {
  id: string;
  agentId: string;
  agentLabel: string;
  model: string;
  content: string;
  timestamp: number;
}

export interface Outcome {
  id: string;
  simulationId: string;
  probability: number;
  title: string;
  summary: string;
  reasoningChain: string[];
  confidence: number;
  agentIds: string[];
  createdAt: Date;
}

export interface SimulationConfig {
  agentCount: number;
  diversity: number;
  communicationFrequency: number;
  branchThreshold: number;
  deadline?: string;
}

export interface Simulation {
  id: string;
  projectId: string;
  goal: string;
  config: SimulationConfig;
  status: 'idle' | 'running' | 'paused' | 'completed' | 'failed';
  agents: Agent[];
  outcomes: Outcome[];
  startedAt?: Date;
  endedAt?: Date;
  deadline?: string;
  timeRemaining?: number;
  sharedFindings?: SharedFinding[];
  success?: boolean;
  summary?: string;
  analysis?: string;
  completedAt?: Date;
}

export interface SimulationSummary {
  id: string;
  projectId: string;
  goal: string;
  status: string;
  success?: boolean;
  agentCount: number;
  outcomeCount: number;
  completedAt?: Date;
  deadline?: string;
  summary?: string;
}

export interface SimulationStats {
  totalSimulations: number;
  successfulSimulations: number;
  totalOutcomes: number;
  totalAgents: number;
  totalFindings: number;
  avgOutcomesPerSimulation: number;
  successRate: number;
}

export interface SwarmSettings {
  providers: ApiProvider[];
  activeProvider: string;
  models: Record<string, string>;
}

export type FileType = 'context' | 'skills' | 'goals';
