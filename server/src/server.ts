import cors from 'cors';
import express from 'express';
import { createServer } from 'http';
import { v4 as uuidv4 } from 'uuid';
import { WebSocket, WebSocketServer } from 'ws';

const app = express();
const server = createServer(app);
const wss = new WebSocketServer({ server });

app.use(cors());
app.use(express.json());

interface AgentPersonality {
  cautiousness: number;
  creativity: number;
  sociability: number;
}

interface SharedFinding {
  id: string;
  agentId: string;
  agentLabel: string;
  model: string;
  content: string;
  timestamp: number;
  agreedBy: string[];
  disputedBy: string[];
}

interface Agent {
  id: string;
  simulationId: string;
  personality: AgentPersonality;
  parentId?: string;
  status: 'idle' | 'thinking' | 'communicating' | 'responding' | 'done';
  position: { x: number; y: number };
  color: string;
  label: string;
  model: string;
  providerName?: string;
  output?: string;
  thinking?: string;
  findings: string[];
  respondingTo?: string;
}

interface Outcome {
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

interface ProviderConfig {
  name: string;
  baseUrl?: string;
  apiKey?: string;
  models: string[];
}

interface Simulation {
  id: string;
  projectId: string;
  goal: string;
  config: {
    agentCount: number;
    diversity: number;
    communicationFrequency: number;
    branchThreshold: number;
    deadline?: string;
  };
  status: 'idle' | 'running' | 'paused' | 'completed' | 'failed';
  agents: Agent[];
  outcomes: Outcome[];
  providers: ProviderConfig[];
  ws?: WebSocket;
  agentQueue: string[];
  contextFiles: Array<{ type: string; name: string; content: string }>;
  skillsFiles: Array<{ name: string; content: string }>;
  goalFiles: Array<{ name: string; content: string }>;
  deadline?: string;
  sharedContext: SharedFinding[];
  messageLog: Array<{ from: string; to: string; content: string; timestamp: number }>;
  success?: boolean;
  summary?: string;
  analysis?: string;
  completedAt?: Date;
  lastSynthesisAt?: number;
  synthesisCount?: number;
}

const simulations = new Map<string, Simulation>();
const completedSimulations: Simulation[] = [];

const PERSONALITY_COLORS = [
  '#ffffff',
  '#e0e0e0',
  '#c0c0c0',
  '#a0a0a0',
  '#808080',
  '#606060',
  '#909090',
  '#b0b0b0',
];

const OLLAMA_MODELS = [
  'llama3.2',
  'llama3.1',
  'mistral',
  'mixtral',
  'qwen2.5',
  'phi3',
  'yi',
  'wizardlm2',
];

const XAI_MODELS = ['grok-3', 'grok-3-mini'];

const GROQ_MODELS = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];

const OPENROUTER_MODELS = [
  'nvidia/nemotron-3-super-120b-a12b:free',
  'minimax/minimax-m2.5:free',
  'nousresearch/hermes-3-llama-3.1-405b:free',
  'openai/gpt-oss-120b:free',
];

function getSimulationModels(simulation: Simulation): string[] {
  const models: string[] = [];
  for (const pc of simulation.providers) {
    models.push(...pc.models);
  }
  return models;
}

function generatePersonality(index: number, diversity: number) {
  const seed = index * 137.5;
  return {
    cautiousness: 0.3 + (Math.sin(seed) * 0.5 + 0.5) * diversity,
    creativity: 0.3 + (Math.cos(seed * 2) * 0.5 + 0.5) * diversity,
    sociability: 0.3 + (Math.sin(seed * 3) * 0.5 + 0.5) * diversity,
  };
}

function generatePosition(index: number, total: number, baseX = 400, baseY = 300) {
  const angle = (index / Math.min(total, 100)) * Math.PI * 2;
  const radius = 100 + (index % 20) * 20;
  return {
    x: baseX + Math.cos(angle) * radius + (Math.random() - 0.5) * 50,
    y: baseY + Math.sin(angle) * radius + (Math.random() - 0.5) * 50,
  };
}

function broadcast(simulationId: string, event: string, data: unknown) {
  const simulation = simulations.get(simulationId);
  if (simulation?.ws && simulation.ws.readyState === WebSocket.OPEN) {
    simulation.ws.send(JSON.stringify({ event, data }));
  }
}

async function callAI(
  provider: ProviderConfig,
  model: string,
  prompt: string,
  system?: string,
): Promise<string> {
  try {
    const baseUrl = provider.baseUrl || 'http://localhost:11434';
    const isOllama = baseUrl.includes('localhost:11434') || provider.name === 'ollama';
    const isOpenRouter = baseUrl.includes('openrouter.ai');

    let response: Response;
    let data: any;

    if (isOllama) {
      response = await fetch(`${baseUrl}/api/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          prompt,
          system: system || 'You are a helpful AI agent.',
          stream: false,
          options: {
            temperature: 0.7 + Math.random() * 0.3,
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`Ollama error: ${response.status}`);
      }

      data = await response.json();
      return data.response || data.message?.content || 'No response';
    } else {
      const apiKey = provider.apiKey || '';
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      };

      if (isOpenRouter) {
        headers['HTTP-Referer'] = 'https://swarmforge.local';
        headers['X-Title'] = 'SwarmForge';
      }

      response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: system || 'You are a helpful AI agent.' },
            { role: 'user', content: prompt },
          ],
          temperature: 0.7 + Math.random() * 0.3,
        }),
        signal: AbortSignal.timeout(120000),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API error: ${response.status} - ${errorText}`);
      }

      data = await response.json();
      return data.choices?.[0]?.message?.content || 'No response';
    }
  } catch (error) {
    console.error(`AI call failed for model ${model}:`, error);
    return `Error: ${error instanceof Error ? error.message : 'Unknown error'}`;
  }
}

function buildAgentContext(
  agent: Agent,
  simulation: Simulation,
  allFindings: SharedFinding[],
): string {
  const contextParts = simulation.contextFiles
    .map((f) => `## ${f.name}\n${f.content}`)
    .join('\n\n');
  const skillParts = simulation.skillsFiles
    .map((f) => `## Skill: ${f.name}\n${f.content}`)
    .join('\n\n');
  const goalParts = simulation.goalFiles
    .map((f) => `## Goal: ${f.name}\n${f.content}`)
    .join('\n\n');

  const relevantFindings = allFindings
    .filter((f) => f.agentId !== agent.id)
    .slice(-10)
    .map((f) => `- [${f.agentLabel} (${f.model})]: ${f.content.substring(0, 300)}...`)
    .join('\n');

  const now = new Date();
  let deadlineInfo = '';

  if (simulation.deadline) {
    const deadline = new Date(simulation.deadline);
    const diffMs = deadline.getTime() - now.getTime();
    const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));

    deadlineInfo = `
## Time Deadline
Target Date: ${deadline.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
Time Remaining: ${days > 0 ? `${days} days and ${hours} hours` : `${hours} hours`}
Today: ${now.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
`;
  }

  return `
## Context Files (Your Knowledge Base)
${contextParts || 'No context files provided.'}

## Skills
${skillParts || 'No skills defined.'}

## Goals
${goalParts || 'No specific goals defined.'}${deadlineInfo}

## Other Agents' Findings (Read and Respond)
The following findings from other agents are available for you to build upon or challenge:
${relevantFindings || 'No findings yet from other agents.'}

## Your Identity
- Agent: ${agent.label}
- Model: ${agent.model}
- Personality Traits:
  * Cautiousness: ${(agent.personality.cautiousness * 100).toFixed(0)}%
  * Creativity: ${(agent.personality.creativity * 100).toFixed(0)}%
  * Sociability: ${(agent.personality.sociability * 100).toFixed(0)}%

## Your Task
${simulation.goal}

${relevantFindings ? "IMPORTANT: Read the other agents' findings above. Build upon their insights, add new perspectives, or respectfully challenge their conclusions. Synthesize a comprehensive analysis." : 'Provide a thorough analysis and prediction.'}
`.trim();
}

function buildResponseContext(
  agent: Agent,
  simulation: Simulation,
  originalFinding: SharedFinding,
  allFindings: SharedFinding[],
): string {
  const otherInsights = allFindings
    .filter((f) => f.id !== originalFinding.id && f.agentId !== agent.id)
    .slice(-5)
    .map((f) => `- ${f.agentLabel}: ${f.content.substring(0, 200)}...`)
    .join('\n');

  return `
## Your Previous Finding
${originalFinding.content}

## Task
You are ${agent.label} (using ${agent.model}). 

Read the finding above from ${originalFinding.agentLabel} who used ${originalFinding.model}.

${otherInsights ? `Other recent findings for context:\n${otherInsights}\n` : ''}

Provide a RESPONSE that:
1. Builds upon or challenges this finding
2. Adds your own unique perspective (you have ${(agent.personality.creativity * 100).toFixed(0)}% creativity)
3. References other agents' work where relevant
4. Keeps ${agent.personality.cautiousness > 0.5 ? 'a careful, measured tone' : 'an bold, decisive tone'}

Be concise but insightful. Your response will be shared with other agents.
`.trim();
}

async function processAgent(agentId: string, simulationId: string) {
  const simulation = simulations.get(simulationId);
  if (!simulation || simulation.status !== 'running') return;

  const agent = simulation.agents.find((a) => a.id === agentId);
  if (!agent || agent.status !== 'idle') return;

  const provider =
    simulation.providers.find((p) => p.name === agent.providerName) || simulation.providers[0];
  if (!provider) {
    agent.status = 'done';
    agent.output = 'No AI provider configured';
    broadcast(simulationId, 'agent-updated', agent);
    return;
  }

  agent.status = 'thinking';
  broadcast(simulationId, 'agent-updated', agent);

  try {
    const context = buildAgentContext(agent, simulation, simulation.sharedContext);

    const systemPrompt = `You are ${agent.label}, a professional business strategist analyzing a prediction problem using ${agent.model}.

CONTEXT: You are part of a multi-agent swarm simulation where AI agents analyze goals and predict outcomes. Your role is to provide technical, realistic analysis without sugarcoating.

PERSONALITY PROFILE:
- Cautiousness: ${(agent.personality.cautiousness * 100).toFixed(0)}% - ${agent.personality.cautiousness > 0.6 ? 'You prefer data-driven decisions and are skeptical of unsubstantiated claims.' : 'You balance data with intuition.'}
- Creativity: ${(agent.personality.creativity * 100).toFixed(0)}% - ${agent.personality.creativity > 0.6 ? 'You explore novel approaches and unconventional solutions.' : 'You prefer practical, proven methods.'}
- Sociability: ${(agent.personality.sociability * 100).toFixed(0)}% - ${agent.personality.sociability > 0.6 ? 'You value consensus and collaborative insights.' : 'You prioritize individual analysis.'}

OUTPUT STYLE:
- Be technical and precise
- Neutral - neither overly optimistic nor pessimistic
- Strategic - focus on actionable insights
- Realistic - acknowledge risks and limitations honestly
- Do NOT sugarcoat failures or weaknesses
- Do NOT overpromise or inflate probabilities
- Cite reasoning and data when making claims
- If information is insufficient, state that explicitly

Provide your analysis focusing on the key factors, risks, and realistic probability assessments.`;

    const response = await callAI(provider, agent.model, context, systemPrompt);

    agent.status = 'communicating';
    agent.thinking = response;
    agent.output = response;
    broadcast(simulationId, 'agent-updated', agent);

    const finding: SharedFinding = {
      id: uuidv4(),
      agentId: agent.id,
      agentLabel: agent.label,
      model: agent.model,
      content: response,
      timestamp: Date.now(),
      agreedBy: [],
      disputedBy: [],
    };
    simulation.sharedContext.push(finding);
    agent.findings.push(finding.id);

    broadcast(simulationId, 'finding-shared', finding);

    simulation.messageLog.push({
      from: agent.id,
      to: 'broadcast',
      content: `Shared finding: ${response.substring(0, 100)}...`,
      timestamp: Date.now(),
    });

    await new Promise((resolve) => setTimeout(resolve, 300));

    const doneCount = simulation.agents.filter((a) => a.status === 'done').length;
    const shouldSynthesize =
      doneCount > 4 &&
      (!simulation.lastSynthesisAt || Date.now() - simulation.lastSynthesisAt > 10000) &&
      (!simulation.synthesisCount || simulation.synthesisCount < 10);

    if (shouldSynthesize) {
      console.log(`[${agent.label}] Calling synthesizeOutcomes...`);
      simulation.lastSynthesisAt = Date.now();
      simulation.synthesisCount = (simulation.synthesisCount || 0) + 1;
      await synthesizeOutcomes(simulation);
    }

    const remaining = simulation.config.agentCount - simulation.agents.length;
    if (remaining > 0) {
      const batchSize = Math.min(
        Math.ceil(remaining * simulation.config.branchThreshold * 0.3) + 1,
        remaining,
        10,
      );
      for (let i = 0; i < batchSize; i++) {
        spawnChildAgent(agent, simulation);
        if (simulation.agents.length >= simulation.config.agentCount) break;
      }
    }

    agent.status = 'done';
    broadcast(simulationId, 'agent-updated', agent);
  } catch (error) {
    console.error(`Agent ${agentId} failed:`, error);
    agent.status = 'done';
    agent.output = `Error: ${error instanceof Error ? error.message : 'Unknown error'}`;
    broadcast(simulationId, 'agent-updated', agent);
  }

  processNextAgent(simulationId);
}

async function synthesizeOutcomes(simulation: Simulation) {
  const recentFindings = simulation.sharedContext.slice(-20);
  if (recentFindings.length < 3) return;

  const validFindings = recentFindings.filter((f) => !f.content.startsWith('Error:'));
  if (validFindings.length < 3) return;

  const synthesisPrompt = `
## Task: Professional Business Strategy Synthesis

You are a senior strategy consultant analyzing multi-agent swarm predictions. Provide neutral, technical, realistic assessments.

## Findings from ${validFindings.length} Agents
${validFindings.map((f, i) => `[${i + 1}] ${f.agentLabel} (${f.model}):\n${f.content.substring(0, 800)}`).join('\n\n---\n')}

${simulation.deadline ? `## Deadline: ${new Date(simulation.deadline).toLocaleDateString()}` : ''}

## Analysis Requirements
1. Identify 3-5 most likely outcomes with REALISTIC probabilities (not inflated)
2. Acknowledge where agents disagree - these are your uncertainties
3. Be technical and precise in your reasoning
4. If data is insufficient, explicitly state limitations
5. Do NOT sugarcoat failures or overstate chances
6. Focus on actionable strategic insights

Respond ONLY with valid JSON:
{
  "outcomes": [
    {
      "probability": 0.0-1.0,
      "title": "Clear outcome title",
      "summary": "Neutral, realistic 2-3 sentence assessment",
      "reasoning": ["Technical point 1", "Supporting data point", "Risk factor"],
      "confidence": 0.0-1.0,
      "agentIds": ["relevant agent ids"]
    }
  ]
}
`.trim();

  for (const provider of simulation.providers) {
    if (!provider || provider.models.length === 0) continue;
    try {
      const model = provider.models[0];
      const response = await callAI(
        provider,
        model,
        synthesisPrompt,
        'You are a senior strategy consultant. Provide neutral, technical, realistic analysis. Output ONLY valid JSON. No sugarcoating.',
      );

      if (response.startsWith('Error:')) {
        console.log(`Synthesis provider ${provider.name} failed: ${response.substring(0, 100)}`);
        continue;
      }

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        if (data.outcomes && Array.isArray(data.outcomes)) {
          for (const outcomeData of data.outcomes) {
            const outcome: Outcome = {
              id: uuidv4(),
              simulationId: simulation.id,
              ...outcomeData,
              agentIds: outcomeData.agentIds || validFindings.slice(0, 3).map((f) => f.agentId),
              createdAt: new Date(),
            };
            simulation.outcomes.push(outcome);
            broadcast(simulation.id, 'outcome-found', outcome);
          }
          console.log(
            `Synthesis generated ${data.outcomes.length} outcomes using ${provider.name}`,
          );
          return;
        }
      }
    } catch (error) {
      console.error(`Synthesis provider ${provider.name} error:`, error);
    }
  }
  console.warn('All synthesis providers failed');
}
function spawnChildAgent(parent: Agent, simulation: Simulation) {
  const childIndex = simulation.agents.length;
  const allModelsForSpawn: Array<{ model: string; provider: ProviderConfig }> = [];
  for (const pc of simulation.providers) {
    for (const m of pc.models) {
      allModelsForSpawn.push({ model: m, provider: pc });
    }
  }
  if (allModelsForSpawn.length === 0) {
    return;
  }
  const modelInfoForSpawn = allModelsForSpawn[childIndex % allModelsForSpawn.length];

  const personality = {
    cautiousness: Math.max(
      0,
      Math.min(1, parent.personality.cautiousness + (Math.random() - 0.5) * 0.2),
    ),
    creativity: Math.max(
      0,
      Math.min(1, parent.personality.creativity + (Math.random() - 0.5) * 0.2),
    ),
    sociability: Math.max(
      0,
      Math.min(1, parent.personality.sociability + (Math.random() - 0.5) * 0.2),
    ),
  };

  const position = generatePosition(childIndex, simulation.config.agentCount);

  const child: Agent = {
    id: uuidv4(),
    simulationId: simulation.id,
    personality,
    parentId: parent.id,
    status: 'idle',
    position,
    color: PERSONALITY_COLORS[childIndex % PERSONALITY_COLORS.length],
    label: `${parent.label}-${childIndex}`,
    model: modelInfoForSpawn.model,
    providerName: modelInfoForSpawn.provider.name,
    findings: [],
  };

  simulation.agents.push(child);
  simulation.agentQueue.push(child.id);
  broadcast(simulation.id, 'agent-spawned', child);
}
function processNextAgent(simulationId: string) {
  const simulation = simulations.get(simulationId);
  if (!simulation || simulation.status !== 'running') return;

  const idleAgent = simulation.agentQueue.shift();
  if (idleAgent) {
    setTimeout(() => processAgent(idleAgent, simulationId), 50);
  } else {
    checkSimulationComplete(simulationId);
  }
}

async function checkSimulationComplete(simulationId: string) {
  const simulation = simulations.get(simulationId);
  if (!simulation || simulation.status !== 'running') return;

  const runningAgents = simulation.agents.filter((a) => a.status !== 'done');
  if (runningAgents.length === 0 && simulation.agentQueue.length === 0) {
    simulation.status = 'completed';
    simulation.completedAt = new Date();

    await synthesizeFinalAnalysis(simulation);

    const success =
      simulation.outcomes.length > 0 && simulation.outcomes.some((o) => o.probability > 0.5);
    simulation.success = success;

    completedSimulations.push(simulation);
    broadcast(simulation.id, 'simulation-completed', {
      status: 'completed',
      success,
      outcomes: simulation.outcomes,
      summary: simulation.summary,
    });
  }
}

async function synthesizeFinalAnalysis(simulation: Simulation) {
  if (simulation.sharedContext.length === 0) {
    simulation.summary = 'No findings were generated during this simulation.';
    simulation.analysis = 'The swarm did not produce any actionable insights.';
    return;
  }

  const allFindings = simulation.sharedContext.slice(-50);
  const validFindings = allFindings.filter((f) => !f.content.startsWith('Error:'));
  const doneAgents = simulation.agents.filter((a) => a.status === 'done').length;

  const analysisPrompt = `
## Task: Final Swarm Analysis

You are analyzing the results of a multi-agent swarm prediction simulation.

## Simulation Stats
- Total Agents: ${simulation.agents.length}
- Completed Agents: ${doneAgents}
- Valid Findings: ${validFindings.length}
- Goal: ${simulation.goal}
${simulation.deadline ? `- Deadline: ${new Date(simulation.deadline).toLocaleDateString()}` : ''}

## Key Findings
${
  validFindings.length > 0
    ? validFindings
        .map((f, i) => `[${i + 1}] ${f.agentLabel}: ${f.content.substring(0, 300)}...`)
        .join('\n\n')
    : 'No valid findings - all agents encountered errors.'
}

## Outcomes Found
${
  simulation.outcomes.length > 0
    ? simulation.outcomes
        .map((o) => `- ${o.title} (${(o.probability * 100).toFixed(0)}%): ${o.summary}`)
        .join('\n')
    : 'No formal outcomes were synthesized during the simulation.'
}

## Your Task
Provide a comprehensive analysis:
1. SUCCESS VERDICT: Was the simulation goal achieved? YES/NO and why
2. EXECUTIVE SUMMARY: 2-3 sentence overview of what the swarm predicted
3. KEY INSIGHTS: Top 3-5 insights from the findings
4. CONVERGENCE: Where did agents agree? Where did they disagree?
5. RECOMMENDATIONS: What actions should be taken based on these predictions?

Respond in JSON format:
{
  "success": true/false,
  "summary": "2-3 sentence executive summary",
  "analysis": "detailed analysis with insights and recommendations",
  "keyInsights": ["insight1", "insight2", "insight3"],
  "convergence": "where agents agreed/disagreed",
  "recommendations": ["recommendation1", "recommendation2"]
}
`.trim();

  for (const provider of simulation.providers) {
    if (!provider || provider.models.length === 0) continue;
    try {
      const model = provider.models[0];
      const response = await callAI(
        provider,
        model,
        analysisPrompt,
        'You are a senior analyst reviewing swarm simulation results. Output ONLY valid JSON.',
      );

      if (response.startsWith('Error:')) {
        console.log(
          `Final analysis provider ${provider.name} failed: ${response.substring(0, 100)}`,
        );
        continue;
      }

      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const data = JSON.parse(jsonMatch[0]);
        simulation.summary =
          data.summary || simulation.outcomes[0]?.summary || 'Analysis complete.';
        simulation.analysis = data.analysis || JSON.stringify(data, null, 2);
        simulation.success =
          data.success ??
          (simulation.outcomes.length > 0 && simulation.outcomes[0].probability > 0.5);
        console.log(`Final analysis completed using ${provider.name}`);
        return;
      }
    } catch (error) {
      console.error(`Final analysis provider ${provider.name} error:`, error);
    }
  }

  simulation.summary =
    simulation.outcomes.length > 0
      ? `Simulation completed with ${simulation.outcomes.length} outcomes identified.`
      : 'Analysis could not be completed - all AI providers failed.';
  simulation.analysis = `Agents completed: ${doneAgents}/${simulation.agents.length}. Valid findings: ${validFindings.length}. Outcomes: ${simulation.outcomes.length}.`;
  console.warn('Final analysis: all providers failed');
}

function startSimulationRun(simulationId: string) {
  const simulation = simulations.get(simulationId);
  if (!simulation) return;

  simulation.agentQueue = simulation.agents.filter((a) => a.status === 'idle').map((a) => a.id);

  const concurrency = Math.min(15, simulation.agentQueue.length);

  for (let i = 0; i < concurrency; i++) {
    processNextAgent(simulationId);
  }
}

app.post('/api/simulate', (req, res) => {
  const { projectId, goal, config, providers, contextFiles, skillsFiles, goalFiles } = req.body;

  const simulationId = uuidv4();
  const agents: Agent[] = [];

  const agentCount = Math.min(config.agentCount, 200);
  const initialAgentCount = Math.min(Math.ceil(agentCount * 0.4), 80);

  const allProviderConfigs: ProviderConfig[] = (providers || [])
    .map(
      (p: {
        name?: string;
        baseUrl?: string;
        apiKey?: string;
        models?: string[];
        model?: string;
      }) => ({
        name: p.name || 'unknown',
        baseUrl: p.baseUrl || 'http://localhost:11434',
        apiKey: p.apiKey,
        models: p.models || (p.model ? [p.model] : []),
      }),
    )
    .filter((p: ProviderConfig) => p.models.length > 0);

  if (allProviderConfigs.length === 0) {
    allProviderConfigs.push({
      name: 'ollama',
      baseUrl: 'http://localhost:11434',
      models: OLLAMA_MODELS,
    });
  }

  const allModels: Array<{ model: string; provider: ProviderConfig }> = [];
  for (const pc of allProviderConfigs) {
    for (const m of pc.models) {
      allModels.push({ model: m, provider: pc });
    }
  }

  for (let i = 0; i < initialAgentCount; i++) {
    const personality = generatePersonality(i, config.diversity);
    const position = generatePosition(i, agentCount);
    const modelInfo = allModels[i % allModels.length];

    agents.push({
      id: uuidv4(),
      simulationId,
      personality,
      status: 'idle',
      position,
      color: PERSONALITY_COLORS[i % PERSONALITY_COLORS.length],
      label: `Agent-${i + 1}`,
      model: modelInfo.model,
      providerName: modelInfo.provider.name,
      findings: [],
    });
  }

  const simulation: Simulation = {
    id: simulationId,
    projectId,
    goal,
    config,
    status: 'idle',
    agents,
    outcomes: [],
    providers: allProviderConfigs,
    contextFiles: contextFiles || [],
    skillsFiles: skillsFiles || [],
    goalFiles: goalFiles || [],
    agentQueue: [],
    deadline: config.deadline,
    sharedContext: [],
    messageLog: [],
  };

  simulations.set(simulationId, simulation);

  res.json({
    simulationId,
    agents,
    models: allModels.map((m) => m.model),
    totalAgents: agentCount,
  });
});

app.get('/api/simulate/:sid', (req, res) => {
  const simulation = simulations.get(req.params.sid);
  if (!simulation) {
    return res.status(404).json({ error: 'Simulation not found' });
  }
  res.json({
    ...simulation,
    agents: simulation.agents.map((a) => ({ ...a, thinking: undefined })),
  });
});

app.get('/api/simulate/:sid/context', (req, res) => {
  const simulation = simulations.get(req.params.sid);
  if (!simulation) {
    return res.status(404).json({ error: 'Simulation not found' });
  }
  res.json({
    sharedContext: simulation.sharedContext,
    messageLog: simulation.messageLog.slice(-50),
  });
});

app.post('/api/simulate/:sid/start', (req, res) => {
  const simulation = simulations.get(req.params.sid);
  if (!simulation) {
    return res.status(404).json({ error: 'Simulation not found' });
  }

  simulation.status = 'running';
  const simModels = getSimulationModels(simulation);
  broadcast(simulation.id, 'simulation-started', { status: 'running', models: simModels });
  setTimeout(() => startSimulationRun(simulation.id), 100);

  res.json({ status: 'running', agentCount: simulation.agents.length, models: simModels });
});

app.post('/api/simulate/:sid/pause', (req, res) => {
  const simulation = simulations.get(req.params.sid);
  if (!simulation) {
    return res.status(404).json({ error: 'Simulation not found' });
  }

  simulation.status = 'paused';
  broadcast(simulation.id, 'simulation-paused', { status: 'paused' });
  res.json({ status: 'paused' });
});

app.post('/api/simulate/:sid/resume', (req, res) => {
  const simulation = simulations.get(req.params.sid);
  if (!simulation) {
    return res.status(404).json({ error: 'Simulation not found' });
  }

  simulation.status = 'running';
  broadcast(simulation.id, 'simulation-resumed', { status: 'running' });
  startSimulationRun(simulation.id);
  res.json({ status: 'running' });
});

app.post('/api/simulate/:sid/stop', (req, res) => {
  const simulation = simulations.get(req.params.sid);
  if (!simulation) {
    return res.status(404).json({ error: 'Simulation not found' });
  }

  simulation.status = 'idle';
  simulation.agentQueue = [];
  simulation.agents = [];
  simulation.outcomes = [];
  simulation.sharedContext = [];
  simulation.messageLog = [];
  broadcast(simulation.id, 'simulation-stopped', { status: 'idle' });
  res.json({ status: 'idle' });
});

app.get('/api/simulate/:sid/outcomes', (req, res) => {
  const simulation = simulations.get(req.params.sid);
  if (!simulation) {
    return res.status(404).json({ error: 'Simulation not found' });
  }
  res.json(simulation.outcomes);
});

app.get('/api/simulate/:sid/findings', (req, res) => {
  const simulation = simulations.get(req.params.sid);
  if (!simulation) {
    return res.status(404).json({ error: 'Simulation not found' });
  }
  res.json(simulation.sharedContext);
});

app.get('/api/simulations', (req, res) => {
  const allSimulations = [
    ...completedSimulations,
    ...Array.from(simulations.values()).filter((s) => s.status !== 'idle'),
  ];

  const summaries = allSimulations.map((s) => ({
    id: s.id,
    projectId: s.projectId,
    goal: s.goal,
    status: s.status,
    success: s.success,
    agentCount: s.agents.length,
    outcomeCount: s.outcomes.length,
    completedAt: s.completedAt,
    deadline: s.deadline,
    summary: s.summary,
  }));

  res.json(
    summaries.sort((a, b) => {
      const dateA = a.completedAt ? new Date(a.completedAt).getTime() : 0;
      const dateB = b.completedAt ? new Date(b.completedAt).getTime() : 0;
      return dateB - dateA;
    }),
  );
});

app.get('/api/simulations/stats', (req, res) => {
  const allSimulations = [...completedSimulations];

  const totalSimulations = allSimulations.length;
  const successfulSimulations = allSimulations.filter((s) => s.success === true).length;
  const totalOutcomes = allSimulations.reduce((sum, s) => sum + s.outcomes.length, 0);
  const totalAgents = allSimulations.reduce((sum, s) => sum + s.agents.length, 0);
  const totalFindings = allSimulations.reduce((sum, s) => sum + s.sharedContext.length, 0);

  const avgOutcomesPerSimulation = totalSimulations > 0 ? totalOutcomes / totalSimulations : 0;
  const successRate = totalSimulations > 0 ? successfulSimulations / totalSimulations : 0;

  res.json({
    totalSimulations,
    successfulSimulations,
    totalOutcomes,
    totalAgents,
    totalFindings,
    avgOutcomesPerSimulation: Math.round(avgOutcomesPerSimulation * 10) / 10,
    successRate: Math.round(successRate * 100),
  });
});

app.get('/api/simulations/:sid', (req, res) => {
  const sid = req.params.sid;

  const completed = completedSimulations.find((s) => s.id === sid);
  if (completed) {
    return res.json(completed);
  }

  const running = simulations.get(sid);
  if (running) {
    return res.json({
      ...running,
      agents: running.agents.map((a) => ({ ...a, thinking: undefined })),
    });
  }

  res.status(404).json({ error: 'Simulation not found' });
});

wss.on('connection', (ws, req) => {
  const url = new URL(req.url || '', `http://${req.headers.host}`);
  const simulationId = url.searchParams.get('simulationId');

  if (!simulationId) {
    ws.close();
    return;
  }

  const simulation = simulations.get(simulationId);
  if (simulation) {
    simulation.ws = ws;
    ws.send(
      JSON.stringify({
        event: 'connected',
        data: {
          simulationId,
          models: getSimulationModels(simulation),
        },
      }),
    );

    ws.send(
      JSON.stringify({
        event: 'simulation-state',
        data: {
          status: simulation.status,
          agents: simulation.agents.map((a) => ({ ...a, thinking: undefined })),
          outcomes: simulation.outcomes,
          sharedContext: simulation.sharedContext.slice(-20),
        },
      }),
    );
  }

  ws.on('close', () => {
    const simulation = simulations.get(simulationId || '');
    if (simulation) {
      simulation.ws = undefined;
    }
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`SwarmForge server running on port ${PORT}`);
});
