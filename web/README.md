# Org Sync Web UI

Beautiful, colorful dashboard for your daily planning with Arcade-inspired design! 🎨✨

## Quick Start

```bash
npm install
npm run dev
```

Open [http://localhost:3001](http://localhost:3001)

## Features

### 🎨 Real Data Integration
- **Live Tasks**: Shows your actual tasks from `github.org` and `linear.org`
- **Calendar Events**: Displays events from your daily org files
- **Gateway Sync**: Connect to Arcade MCP gateway to sync all sources

### 🚀 Quick Actions
- **Plan Today**: Runs the daily planner agent to organize your day
- **Sync All**: Syncs GitHub, Linear, and Calendar to org files
- **Quick Task**: Add tasks on the fly (coming soon)

### 📊 Dashboard
- Real-time task and meeting counts
- Priority-based task filtering
- Timeline view of calendar events
- Beautiful glass morphism design

## API Routes

All API routes stream responses using Server-Sent Events (SSE):

- **POST /api/plan** - Run daily planner agent
- **POST /api/sync** - Sync all external sources
- **GET /api/tasks** - Get today's tasks from org files
- **GET /api/events** - Get today's calendar events

## How It Works

1. **Data Layer**: Reads org files from `~/org/` directory
2. **API Layer**: Next.js API routes that call your Mastra agents
3. **UI Layer**: React components with Framer Motion animations
4. **Gateway**: Arcade MCP gateway for GitHub, Linear, Calendar access

## Troubleshooting

### No tasks showing?
1. Make sure your org files exist in `~/org/`
2. Run "Sync All" to fetch data from external sources
3. Check that your `.env` file has correct Arcade credentials

### Sync fails?
- Verify `ARCADE_MCP_URL`, `ARCADE_API_KEY`, and `ARCADE_USER_ID` in root `.env`
- Check that your Arcade API key has MCP permissions
- Look at browser console and terminal for error messages

## Environment Variables

The web app reads from the root `.env` file:

```bash
# Required for gateway access
ARCADE_MCP_URL=https://api.arcade.dev/mcp/gw_xxx
ARCADE_API_KEY=arc_proj_xxx
ARCADE_USER_ID=your-email@example.com

# LLM provider
OPENAI_API_KEY=sk-xxx
# or
ANTHROPIC_API_KEY=sk-ant-xxx

# Org files location
ORG_DIR=~/org
```

## Tech Stack

- **Next.js 15** - React framework with App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling with custom Arcade colors
- **Framer Motion** - Smooth animations
- **Mastra** - Agent orchestration (from parent project)

Enjoy your colorful, delightful planning experience! 🎉
