# Org Sync Agent

An autonomous agent that syncs GitHub, Linear, Google Calendar, and Gmail into org-mode files and helps plan your day.

Built with [Mastra](https://mastra.ai) for framework-agnostic LLM orchestration.

## Features

- **Daily Planning**: Creates organized day plans with calendar events and prioritized tasks
- **Multi-source Sync**: Pulls from GitHub, Linear, Calendar, Gmail via MCP
- **Deduplication**: Uses SYNC_ID properties to avoid duplicates
- **Provider Agnostic**: Works with OpenAI, Anthropic, or other LLM providers

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your API keys
   ```

3. **Required API Keys**
   - `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` - for the LLM
   - `ARCADE_API_KEY` - for the MCP gateway (GitHub, Linear, Calendar, Gmail)

## Usage

### Plan Tomorrow

```bash
# Create a plan for tomorrow
npm run plan

# Plan a specific date
npm run plan 2026-01-27

# Include manual tasks
npm run plan -- -m "Write Linear issues for blog migration" "Review Q1 goals"
```

### Sync Sources

```bash
# Sync all sources to org files
npm run sync

# Sync specific source
npm run sync -- --github
npm run sync -- --linear
```

### Quick TODO

```bash
# Add a TODO to inbox.org
npm run dev todo "Review PR comments" -s 2026-01-26 -t pr urgent
```

### Show Plan

```bash
# Show today's plan
npm run dev show

# Show specific date
npm run dev show 2026-01-26
```

## Org File Structure

```
~/org/
├── inbox.org       # Quick capture, manual TODOs
├── github.org      # GitHub PRs (authored + review requests)
├── linear.org      # Linear tickets
├── calendar.org    # Upcoming calendar events
└── days/
    ├── 2026-01-26.org  # Daily plans
    └── 2026-01-27.org
```

## Item Format

```org
* TODO [#A] Review PR: Add PostHog tracking :pr:review:
SCHEDULED: <2026-01-26 Mon 09:00>
:PROPERTIES:
:SYNC_ID: github-pr-134
:SYNC_SOURCE: github
:SYNC_URL: https://github.com/ArcadeAI/monorepo/pull/134
:END:
PR adds PostHog tracking to the first-party MCP server.
```

## MCP Integration

This agent connects to Arcade's MCP gateway for external service access:

| Service | Capabilities |
|---------|-------------|
| GitHub | PRs, issues, reviews, notifications |
| Linear | Issues, projects, cycles |
| Google Calendar | Events, free/busy |
| Gmail | Threads, search |

## Development

```bash
# Run in development mode
npm run dev -- plan

# Type check
npm run typecheck

# Build
npm run build
```
