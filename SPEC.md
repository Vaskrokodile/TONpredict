# SwarmForge — Agent Swarm Prediction Platform

## Concept & Vision

SwarmForge is a futuristic command center where users orchestrate AI agent swarms to simulate and predict multiple futures. The experience feels like piloting a neural network visualization — watching intelligent agents spawn, connect, communicate, and branch into dozens of predicted outcomes. The interface merges the aesthetic of a sci-fi neural interface with practical project management tools.

**Core Metaphor**: You're not just running AI — you're launching a constellation of AI minds that think, discuss, diverge, and report back with predicted futures.

---

## Design Language

### Aesthetic Direction
Clean, minimal black and white interface. High contrast with subtle grays for hierarchy. Professional and focused on the visualization.

### Color Palette
```
--bg-void: #000000
--bg-surface: #0a0a0a
--bg-elevated: #141414
--bg-hover: #1a1a1a
--border-subtle: #262626
--border-active: #404040
--text-primary: #ffffff
--text-secondary: #a0a0a0
--text-muted: #666666
--accent: #ffffff
```

### Typography
- **Headings**: Space Grotesk (600, 700) — technical, geometric
- **Body**: IBM Plex Sans (400, 500) — readable, professional
- **Mono/Data**: JetBrains Mono (400) — for code, API keys, technical data

### Spatial System
- Base unit: 4px
- Content padding: 24px
- Card gaps: 16px
- Section spacing: 48px
- Border radius: 8px (cards), 4px (inputs), 12px (modals)

### Motion Philosophy
- **Agent visualization**: Continuous fluid motion with force-directed physics
- **Spawn animation**: Agents materialize with a pulse + scale-in (300ms ease-out)
- **Connection lines**: Animated dashes flowing along connections
- **UI transitions**: 200ms ease-out for panels, 150ms for buttons
- **Panel slides**: 400ms cubic-bezier(0.16, 1, 0.3, 1) for drawer/modal

### Visual Assets
- **Icons**: Lucide React (consistent stroke width)
- **Agent nodes**: Custom SVG circles with glow filters
- **Background**: Subtle animated gradient mesh or star field
- **Decorative**: Animated grid lines, pulse effects on active elements

---

## Layout & Structure

### Application Shell
```
┌─────────────────────────────────────────────────────────────┐
│  [Logo]  Project Selector ▼     [Settings] [Launch]         │  ← Top bar (56px)
├──────────┬──────────────────────────────────────────────────┤
│          │                                                  │
│ Projects │           Main Canvas Area                       │
│ Sidebar  │     (Neuron Visualization / Dashboard)          │
│  (240px) │                                                  │
│          │                                                  │
├──────────┴──────────────────────────────────────────────────┤
│  [Status Bar: Active Agents: 47 | Outcomes: 12 | Time: 2m] │  ← Bottom bar (40px)
└─────────────────────────────────────────────────────────────┘
```

### Panel System
- **Sidebar**: Collapsible project navigation
- **Settings Drawer**: Right-side slide-out for API keys, configuration
- **Context Panel**: Files, skills, goals management
- **Simulation View**: Full canvas with neuron visualization when simulation runs

### Responsive Strategy
- Desktop-first (1280px+ optimal)
- Tablet: Sidebar collapses to icons
- Mobile: Not primary target, but panels stack

---

## Features & Interactions

### 1. Project Management

**Create Project**
- Click "+" in sidebar → Modal with name input + description
- Projects stored locally with IndexedDB
- Each project has: id, name, description, createdAt, updatedAt

**Project Selector**
- Dropdown in top bar showing all projects
- Click to switch, shows recent first
- Search/filter if >10 projects

**Project Settings**
- Rename, delete project
- Export/import project as JSON

### 2. AI Configuration (Settings Panel)

**API Key Management**
- List of supported AI providers: OpenAI, Anthropic, Google, Groq, Ollama (local)
- Each provider card shows:
  - Provider logo/icon
  - API key input (masked)
  - Model selector dropdown (filtered to provider)
  - Connection status indicator (test button)
- Keys encrypted in local storage

**Model Configuration**
- Default model per provider
- Temperature, max tokens settings
- Cost tracking (optional)

**Add Custom Provider**
- Endpoint URL input
- Auth method selection (API key, Bearer, etc.)

### 3. Context Files Management

**File Types**
- **Context**: Background documents, data, PDFs
- **Skills**: Behavioral instructions, capabilities
- **Goals**: Objectives, constraints, success criteria

**File Upload**
- Drag-and-drop zone or file picker
- Supported: .txt, .md, .json, .pdf, .doc
- File preview with content extraction
- Files stored as base64 in IndexedDB

**File Organization**
- Collapsible sections for each type
- Drag to reorder priority
- Click to expand preview/edit
- Delete with confirmation

### 4. Agent Swarm Configuration (Pre-Launch)

**Swarm Settings**
- Number of initial agents (1-20, slider)
- Diversity factor (how varied their personalities are)
- Communication frequency (how often agents share findings)
- Branch threshold (when agents spawn sub-agents)

**Personality Generation**
- Auto-generate diverse personalities based on context
- Manual override: edit individual agent profiles
- Personality traits: cautious/bold, creative/analytic, social/solo

**Simulation Goal**
- Text input describing what to predict/simulate
- Example: "Predict outcomes for launching this product in Q2"
- This becomes the root prompt for all agents

### 5. Launch & Simulation

**Launch Sequence**
1. Click "Launch" button (disabled if no API keys configured)
2. Pre-flight check: verify API connections
3. Initialization: agents materialize on canvas with spawn animation
4. Simulation begins: agents start processing, communicating, branching

**Simulation Running View**
- Full canvas dedicated to neuron visualization
- Status bar shows live metrics
- Pause/Resume button
- Emergency stop button (red)
- Timeline scrubber (if simulation supports replay)

**Agent Behaviors During Simulation**
- Agents process their assigned task
- Agents communicate findings to connected peers
- Agents may branch (spawn child agents) when finding divergent paths
- All agents see the shared context
- Agents report outcomes to a central aggregator

### 6. Neuron Visualization

**Canvas Rendering**
- HTML5 Canvas with requestAnimationFrame loop
- Force-directed graph layout (d3-force or custom)
- 60fps target performance

**Agent Nodes**
- Circles with size based on agent "importance" (computed dynamically)
- Color coded by personality archetype
- Pulsing glow effect when active/thinking
- Label showing agent ID or short name

**Connection Lines**
- Lines between communicating agents
- Animated dashes flowing in direction of communication
- Thickness based on communication frequency
- Color inherits from sender node

**Emergence Animation**
- New agents spawn with scale + fade in + particle burst
- Connection lines draw themselves to new node
- Subtle camera shake when many agents spawn at once

**Interactions**
- Hover agent: highlight its connections, show tooltip with status
- Click agent: open detail panel with its current thinking/output
- Pan and zoom canvas
- Double-click empty space: reset view

### 7. Outcomes Dashboard

**Outcome Aggregation**
- As simulation runs, outcomes are collected
- Each outcome is a predicted future state with:
  - Probability estimate (relative)
  - Key factors that led to it
  - Agent(s) that predicted it
  - Confidence level

**Outcome Display**
- Card grid view of all predicted outcomes
- Sort by probability, recency, confidence
- Click to expand full reasoning chain

**Outcome Details**
- Visual tree showing how conclusion was reached
- Which agents contributed
- Divergence points highlighted

### 8. Real-Time Status

**Status Bar Metrics**
- Active Agents: count of currently running agents
- Outcomes Found: distinct predictions generated
- Simulation Time: elapsed time
- Tokens Used: API cost tracking

**Notifications**
- Toast notifications for: agent spawned, outcome found, simulation paused, errors

---

## Component Inventory

### TopBar
- Logo (left), Project dropdown, Settings gear, Launch button
- States: default, simulation-running (Launch becomes Stop)

### Sidebar
- Project list with active indicator
- "+" new project button
- Collapse/expand toggle
- States: expanded, collapsed, mobile-hidden

### ProjectCard
- Project name, description preview, last modified
- States: default, hover (glow), active (selected), menu-open

### SettingsPanel
- Slide-out drawer from right (400px wide)
- Tabs: API Keys, Models, Preferences
- States: closed, open, saving

### ApiKeyCard
- Provider icon, name, masked key input, test button, status dot
- States: empty, configured, testing, error, success

### FileSection
- Collapsible header with type icon and count
- Drop zone appears on drag-over
- States: empty, populated, drag-over, uploading

### FileItem
- File icon, name, size, preview button, delete button
- States: default, hover, expanded-preview, deleting

### SwarmConfig
- Slider for agent count, dropdowns for settings
- Personality preview chips
- States: default, simulating (disabled)

### LaunchButton
- Primary CTA button with rocket icon
- States: default, hover, disabled, loading (spinner), running (stop icon)

### NeuronCanvas
- Full-area canvas for agent visualization
- Overlaid: minimap (corner), zoom controls (corner)
- States: idle (shows prompt to launch), running, paused

### AgentNode (canvas-rendered)
- Circle with glow, optional label
- States: idle, thinking (pulse), communicating (bright + lines), spawning (burst)

### OutcomeCard
- Probability badge, title, summary, confidence bar
- States: default, hover, expanded, highlighted (if relevant to selection)

### OutcomeDetail
- Modal or side panel showing full reasoning tree
- Agent contribution list, confidence breakdown

### StatusBar
- Fixed bottom bar with metric chips
- States: idle, running (live updates), paused

### Toast
- Slide-in notification with icon, message, optional action
- Auto-dismiss after 4s, or manual dismiss
- Types: info, success, warning, error

### Modal
- Centered overlay with backdrop blur
- Header, content, footer with actions
- Types: confirm-delete, project-create, outcome-detail

### Tooltip
- Small floating label on hover
- Positions: top, bottom, left, right (auto-flip)

---

## Technical Approach

### Stack
- **Frontend**: React 18 + TypeScript + Vite
- **Styling**: CSS Modules with CSS custom properties
- **State**: Zustand (lightweight, good for real-time updates)
- **Canvas**: Custom Canvas 2D with requestAnimationFrame
- **Storage**: IndexedDB via Dexie.js (for files, projects)
- **Backend**: Express.js server for AI orchestration
- **AI**: Connect to external APIs (OpenAI, Anthropic, etc.)

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      React Frontend                          │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────┐ │
│  │ Projects │  │ Settings │  │ Swarm    │  │ NeuronCanvas │ │
│  │ Manager  │  │ Panel    │  │ Config   │  │ (Visualizer) │ │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └──────┬───────┘ │
│       │             │             │                │          │
│       └─────────────┴──────┬─────┴────────────────┘          │
│                            │                                  │
│                     ┌──────▼───────┐                          │
│                     │  Zustand     │                          │
│                     │  Store       │                          │
│                     └──────┬───────┘                          │
└────────────────────────────┼────────────────────────────────┘
                             │ WebSocket / HTTP
┌────────────────────────────┼────────────────────────────────┐
│                     Express Backend                          │
│  ┌──────────────┐  ┌──────▼───────┐  ┌──────────────────┐   │
│  │ Project API  │  │ Agent        │  │ AI Provider      │   │
│  │ (CRUD)       │  │ Orchestrator │  │ Integrations     │   │
│  └──────────────┘  └──────┬───────┘  └──────────────────┘   │
│                          │                                   │
│              ┌───────────┼───────────┐                       │
│              │           │           │                       │
│        ┌─────▼─────┐ ┌───▼───┐ ┌─────▼─────┐                │
│        │ Agent 1   │ │Agent 2│ │ Agent N   │  (AI API calls)
│        │ (spawned) │ │       │ │           │                │
│        └───────────┘ └───────┘ └───────────┘                │
└─────────────────────────────────────────────────────────────┘
```

### Key Modules

**Frontend**
- `stores/projectStore.ts` — Project state, active project, files
- `stores/simulationStore.ts` — Simulation state, agents, outcomes
- `stores/settingsStore.ts` — API keys, model configs (encrypted)
- `components/Canvas/NeuronRenderer.ts` — Canvas rendering engine
- `lib/db.ts` — Dexie.js IndexedDB wrapper

**Backend**
- `server.ts` — Express app entry
- `routes/projects.ts` — Project CRUD endpoints
- `routes/simulation.ts` — Launch, pause, stop simulation
- `services/agentOrchestrator.ts` — Spawns and manages agents
- `services/aiProviders/` — OpenAI, Anthropic, etc. adapters
- `services/agent.ts` — Individual agent logic

### API Design

```
POST   /api/projects              — Create project
GET    /api/projects              — List all
GET    /api/projects/:id          — Get one
PUT    /api/projects/:id          — Update
DELETE /api/projects/:id          — Delete

POST   /api/projects/:id/files    — Upload file
GET    /api/projects/:id/files    — List files
DELETE /api/projects/:id/files/:fid — Delete file

POST   /api/simulate              — Launch simulation
  body: { projectId, config: { agentCount, diversity, ... }, goal }
  returns: { simulationId }

GET    /api/simulate/:sid/status  — Get status
POST   /api/simulate/:sid/pause   — Pause
POST   /api/simulate/:sid/stop    — Stop

WebSocket /ws/simulate/:sid       — Real-time updates
  events: agent-spawned, agent-updated, outcome-found, simulation-ended
```

### Data Models

**Project**
```ts
interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: Date;
  updatedAt: Date;
}
```

**ContextFile**
```ts
interface ContextFile {
  id: string;
  projectId: string;
  type: 'context' | 'skills' | 'goals';
  name: string;
  content: string; // extracted text
  mimeType: string;
  size: number;
  uploadedAt: Date;
}
```

**AgentConfig**
```ts
interface AgentConfig {
  id: string;
  simulationId: string;
  personality: {
    cautiousness: number; // 0-1
    creativity: number;    // 0-1
    sociability: number;   // 0-1
  };
  parentId?: string;
  status: 'idle' | 'thinking' | 'communicating' | 'done';
  position: { x: number; y: number }; // canvas coords
}
```

**Outcome**
```ts
interface Outcome {
  id: string;
  simulationId: string;
  probability: number; // relative score
  title: string;
  summary: string;
  reasoningChain: string[];
  confidence: number; // 0-1
  agentIds: string[];
  createdAt: Date;
}
```

### Security Considerations
- API keys encrypted with user-derived key (password-based)
- No external server for project data — all local or self-hosted
- Sanitize all AI prompts to prevent injection

---

## File Structure

```
/
├── SPEC.md
├── package.json
├── vite.config.ts
├── tsconfig.json
├── index.html
├── server/
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── server.ts
│   │   ├── routes/
│   │   │   ├── projects.ts
│   │   │   └── simulation.ts
│   │   └── services/
│   │       ├── agentOrchestrator.ts
│   │       ├── agent.ts
│   │       └── aiProviders/
│   │           ├── base.ts
│   │           ├── openai.ts
│   │           └── anthropic.ts
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── index.css
│   ├── stores/
│   │   ├── projectStore.ts
│   │   ├── simulationStore.ts
│   │   └── settingsStore.ts
│   ├── components/
│   │   ├── TopBar/
│   │   ├── Sidebar/
│   │   ├── SettingsPanel/
│   │   ├── SwarmConfig/
│   │   ├── NeuronCanvas/
│   │   ├── OutcomePanel/
│   │   ├── StatusBar/
│   │   └── shared/
│   ├── lib/
│   │   ├── db.ts
│   │   └── api.ts
│   └── types/
│       └── index.ts
```

---

## Implementation Phases

### Phase 1: Core Shell
- Project CRUD
- Basic layout (TopBar, Sidebar, main area)
- Settings panel with API key inputs
- IndexedDB integration

### Phase 2: Context Management
- File upload and storage
- Context/Skills/Goals sections
- File preview

### Phase 3: Simulation Engine (Backend)
- Express server setup
- Agent orchestration
- AI provider integrations
- WebSocket for real-time updates

### Phase 4: Neuron Visualization
- Canvas rendering engine
- Force-directed graph
- Agent node rendering
- Connection lines with animation
- Spawn emergence animation

### Phase 5: Outcomes
- Outcome aggregation
- Card display
- Detail view with reasoning chain

### Phase 6: Polish
- Animations and transitions
- Error handling
- Performance optimization
- Final UI polish
