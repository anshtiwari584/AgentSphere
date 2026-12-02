
# AgentSphere

An AI Agent Builder powered by local AI using Ollama and Qwen3.

Build and interact with AI assistants through a simple workspace without paying for external AI API usage.

## Features

- AI Dashboard and workspace
- Agent Studio for creating AI agents
- AI Playground for interacting with agents
- Local AI integration using Ollama and Qwen3
- Weather Center powered by Open-Meteo
- Weather tool integration inside AI chat
- Built-in calculator with deterministic results
- Dark and light interface themes

## Technology Stack

- Next.js 16
- React
- TypeScript
- Tailwind CSS
- Ollama
- Qwen3 1.7B
- Open-Meteo Weather API
- Lucide React

## Requirements

- Windows, macOS or Linux
- Node.js and npm
- Ollama installed
- Qwen3 1.7B model downloaded

## Installation

Clone the repository:

```bash
git clone https://github.com/anshtiwari584/AgentSphere.git
cd AgentSphere
```

Install dependencies:

```bash
npm install
```

Download the local AI model:

```bash
ollama pull qwen3:1.7b
```

Start AgentSphere:

```bash
npm run dev
```

Open:

http://localhost:3000

## Available Pages

- Dashboard: `/`
- Agent Studio: `/agents/new`
- AI Playground: `/playground`
- Weather Center: `/weather`
- Weather API: `/api/weather?city=Prayagraj`

## Weather Data

Weather information is provided by Open-Meteo.

https://open-meteo.com/

Weather data attribution is provided in the application.

## Privacy

The application uses a locally running Ollama model for AI responses. No OpenAI API key is required.

Agent drafts are currently stored in browser local storage.

## Project Status

Personal development project — Local AI MVP.

## Author

Ansh Tiwari

GitHub: https://github.com/anshtiwari584
