# TONpredict

**AI Agent Swarm Prediction Platform for Simulating and Forecasting Multiple Futures**

![TONpredict Logo](https://img.shields.io/badge/TONpredict-Agent%20Swarm-000000?style=for-the-badge&labelColor=000000)

---

## Overview

TONpredict is a futuristic command center where users orchestrate AI agent swarms to simulate and predict multiple futures. The platform enables intelligent agents to spawn, connect, communicate, and branch into dozens of predicted outcomes — giving you a neural network visualization of possible futures.

**Core Metaphor**: You're not just running AI — you're launching a constellation of AI minds that think, discuss, diverge, and report back with predicted futures.

---

## Features

### Multi-Agent Simulation Engine
- Spawn up to 20 initial AI agents with configurable diversity
- Agents communicate, share findings, and branch into sub-agents
- Real-time force-directed visualization of agent swarm behavior

### Visual Neuron Canvas
- HTML5 Canvas-based real-time visualization
- Force-directed graph layout with fluid physics
- Animated connection lines showing agent communication
- Spawn animations with particle effects

### Outcome Prediction Dashboard
- Aggregates predicted futures from all agents
- Probability estimates and confidence scores
- Visual reasoning chains showing how conclusions were reached
- Divergence point highlighting

### Multi-Provider AI Support
- **OpenAI** (GPT-4, GPT-3.5)
- **Anthropic** (Claude 3)
- **Google** (Gemini Pro)
- **Groq**
- **Ollama** (local models)

### Project Management
- Create and manage multiple prediction projects
- Upload context files, skills, and goals
- Local IndexedDB storage for data privacy
- Export/import projects as JSON

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      React Frontend                          │
│   ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌───────────┐  │
│   │ Projects │  │ Settings │  │  Swarm   │  │   Neuron  │  │
│   │  Manager │  │  Panel   │  │  Config  │  │  Canvas   │  │
│   └──────────┘  └──────────┘  └──────────┘  └───────────┘  │
└────────────────────────────┼────────────────────────────────┘
                             │ REST / WebSocket
┌────────────────────────────┼────────────────────────────────┐
│                     Express Backend                          │
│  ┌──────────────┐  ┌──────▼───────┐  ┌──────────────────┐   │
│  │ Project API  │  │   Agent      │  │  AI Provider      │  │
│  │   (CRUD)     │  │ Orchestrator │  │  Integrations     │  │
│  └──────────────┘  └──────────────┘  └──────────────────────┘
└─────────────────────────────────────────────────────────────┘
```

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18 + TypeScript + Vite |
| **Styling** | CSS Modules + CSS Custom Properties |
| **State** | Zustand |
| **Canvas** | Custom Canvas 2D with requestAnimationFrame |
| **Storage** | IndexedDB via Dexie.js |
| **Backend** | Express.js |
| **AI** | Multi-provider support (OpenAI, Anthropic, Google, Groq, Ollama) |

---

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn
- API keys for at least one AI provider

### Installation

```bash
# Clone the repository
git clone https://github.com/XilonLabs/TONpredict.git
cd TONpredict

# Install dependencies
npm install

# Start development servers
npm run dev
```

The frontend will be available at `http://localhost:5173` and the backend at `http://localhost:3001`.

### Production Build

```bash
npm run build
npm start
```

---

## Configuration

### API Keys

TONpredict supports multiple AI providers. Configure your API keys in the Settings panel:

1. Open the Settings panel (gear icon)
2. Select your provider tab
3. Enter your API key
4. Click "Test" to verify connection

Keys are encrypted locally and never sent to any external server besides the respective AI provider.

### Swarm Configuration

Before launching a simulation:

- **Agent Count**: 1-20 initial agents
- **Diversity Factor**: How varied agent personalities are
- **Communication Frequency**: How often agents share findings
- **Branch Threshold**: When agents spawn sub-agents

---

## Project Structure

```
/
├── client/                    # React frontend
│   ├── src/
│   │   ├── components/        # React components
│   │   ├── stores/            # Zustand state stores
│   │   ├── lib/               # Utilities (db, api)
│   │   └── types/             # TypeScript types
│   └── index.html
├── server/                    # Express backend
│   ├── src/
│   │   ├── routes/            # API routes
│   │   └── services/          # Business logic
│   └── package.json
├── SPEC.md                    # Detailed specification
├── package.json               # Workspace root
└── README.md
```

---

## Use Cases

- **Strategic Planning**: Predict outcomes for product launches, business decisions
- **Risk Analysis**: Simulate scenarios to identify potential failure points
- **Research Exploration**: Generate multiple hypothesis branches
- **Creative Brainstorming**: Let agent swarms explore solution spaces
- **Decision Support**: Get multi-perspective analysis for complex choices

---

## Security

- API keys are encrypted with user-derived keys
- All project data stored locally (IndexedDB)
- No external data collection or telemetry
- Sanitized prompts to prevent injection attacks

---

## License

MIT License - see LICENSE file for details.

---

## Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

---

**Made by [Xilon Labs](https://github.com/XilonLabs)**

*TONpredict — Orchestrate AI agent swarms to explore the multiverse of possible futures.*
