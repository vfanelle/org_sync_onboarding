# UI Architecture Options for Org-Sync

## Option 1: Next.js Web Dashboard (Recommended)

### Tech Stack
- **Frontend**: Next.js 15 (App Router) + React
- **Styling**: Tailwind CSS + shadcn/ui components
- **Real-time**: Server-Sent Events (SSE) or WebSocket
- **State**: Zustand or Jotai
- **Org parsing**: Custom parser or `org-mode-parser` npm package

### File Structure
```
org-sync/
├── src/
│   ├── agent.ts          # Existing agent code
│   ├── cli.ts            # Existing CLI
│   └── tools/            # Existing tools
├── web/
│   ├── app/
│   │   ├── page.tsx           # Dashboard
│   │   ├── calendar/page.tsx  # Calendar view
│   │   ├── tasks/page.tsx     # Task list
│   │   └── api/
│   │       ├── plan/route.ts      # POST /api/plan
│   │       ├── sync/route.ts      # POST /api/sync
│   │       ├── tasks/route.ts     # CRUD for tasks
│   │       └── stream/route.ts    # SSE for agent progress
│   ├── components/
│   │   ├── TaskCard.tsx
│   │   ├── CalendarView.tsx
│   │   ├── OrgFileViewer.tsx
│   │   └── AgentProgressStream.tsx
│   └── lib/
│       ├── agent-client.ts    # Wrapper around agent
│       ├── org-parser.ts      # Parse org files
│       └── file-watcher.ts    # Watch ~/org for changes
└── package.json
```

### API Routes

#### POST /api/plan
```typescript
// web/app/api/plan/route.ts
import { createDailyPlannerAgent } from '@/src/agent'

export async function POST(req: Request) {
  const { date, manualTasks } = await req.json()
  const agent = await createDailyPlannerAgent()

  // Stream agent responses back to client
  const stream = new ReadableStream({
    async start(controller) {
      await agent.run({
        message: `Plan my day for ${date}. Manual tasks: ${manualTasks}`,
        onChunk: (chunk) => {
          controller.enqueue(`data: ${JSON.stringify(chunk)}\n\n`)
        }
      })
      controller.close()
    }
  })

  return new Response(stream, {
    headers: { 'Content-Type': 'text/event-stream' }
  })
}
```

#### GET /api/tasks
```typescript
// web/app/api/tasks/route.ts
import { readOrgFile } from '@/lib/org-parser'

export async function GET() {
  const tasks = await readOrgFile('~/org/github.org')
  return Response.json(tasks)
}
```

### Dashboard Components

#### TaskCard.tsx
```tsx
interface Task {
  id: string
  title: string
  priority: 'A' | 'B' | 'C'
  scheduled?: Date
  tags: string[]
  syncSource?: 'github' | 'linear' | 'gcal'
  syncUrl?: string
}

export function TaskCard({ task }: { task: Task }) {
  return (
    <div className="border rounded-lg p-4 hover:shadow-md transition">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className={`text-xs font-mono px-1.5 py-0.5 rounded
              ${task.priority === 'A' ? 'bg-red-100 text-red-700' : ''}
              ${task.priority === 'B' ? 'bg-yellow-100 text-yellow-700' : ''}
              ${task.priority === 'C' ? 'bg-blue-100 text-blue-700' : ''}
            `}>
              #{task.priority}
            </span>
            <h3 className="font-medium">{task.title}</h3>
          </div>
          {task.scheduled && (
            <time className="text-sm text-muted-foreground">
              {task.scheduled.toLocaleDateString()}
            </time>
          )}
        </div>
        {task.syncUrl && (
          <a href={task.syncUrl} target="_blank" className="text-sm text-blue-600">
            {task.syncSource?.toUpperCase()} ↗
          </a>
        )}
      </div>
      <div className="flex gap-1 mt-2">
        {task.tags.map(tag => (
          <span key={tag} className="text-xs px-2 py-1 bg-gray-100 rounded">
            {tag}
          </span>
        ))}
      </div>
    </div>
  )
}
```

#### CalendarView.tsx
```tsx
'use client'
import { useState, useEffect } from 'react'

export function CalendarView({ date }: { date: Date }) {
  const [events, setEvents] = useState([])

  useEffect(() => {
    fetch(`/api/calendar?date=${date.toISOString()}`)
      .then(r => r.json())
      .then(setEvents)
  }, [date])

  return (
    <div className="space-y-2">
      {events.map(event => (
        <div key={event.id} className="flex items-center gap-3 p-3 bg-white border rounded">
          <time className="text-sm font-mono text-muted-foreground">
            {event.startTime} - {event.endTime}
          </time>
          <div className="flex-1">
            <h4 className="font-medium">{event.title}</h4>
            {event.location && (
              <p className="text-sm text-muted-foreground">{event.location}</p>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
```

#### AgentProgressStream.tsx
```tsx
'use client'
import { useEffect, useState } from 'react'

export function AgentProgressStream() {
  const [logs, setLogs] = useState<string[]>([])
  const [isRunning, setIsRunning] = useState(false)

  const runPlan = async () => {
    setIsRunning(true)
    setLogs([])

    const response = await fetch('/api/plan', {
      method: 'POST',
      body: JSON.stringify({ date: new Date().toISOString() })
    })

    const reader = response.body?.getReader()
    const decoder = new TextDecoder()

    while (true) {
      const { done, value } = await reader!.read()
      if (done) break

      const chunk = decoder.decode(value)
      const lines = chunk.split('\n')

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = JSON.parse(line.slice(6))
          setLogs(prev => [...prev, data.message])
        }
      }
    }

    setIsRunning(false)
  }

  return (
    <div>
      <button
        onClick={runPlan}
        disabled={isRunning}
        className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
      >
        {isRunning ? 'Running...' : 'Plan Today'}
      </button>

      {logs.length > 0 && (
        <div className="mt-4 p-4 bg-gray-50 rounded font-mono text-sm space-y-1">
          {logs.map((log, i) => (
            <div key={i}>{log}</div>
          ))}
        </div>
      )}
    </div>
  )
}
```

### Dashboard Page
```tsx
// web/app/page.tsx
import { CalendarView } from '@/components/CalendarView'
import { TaskCard } from '@/components/TaskCard'
import { AgentProgressStream } from '@/components/AgentProgressStream'

export default async function DashboardPage() {
  const today = new Date()
  const tasks = await getTodaysTasks() // Server component fetch

  return (
    <div className="container mx-auto p-6">
      <header className="mb-8">
        <h1 className="text-3xl font-bold">Daily Plan</h1>
        <p className="text-muted-foreground">
          {today.toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          })}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <section>
            <h2 className="text-xl font-semibold mb-4">Today's Tasks</h2>
            <div className="space-y-3">
              {tasks.map(task => (
                <TaskCard key={task.id} task={task} />
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section>
            <h2 className="text-xl font-semibold mb-4">Calendar</h2>
            <CalendarView date={today} />
          </section>

          <section>
            <h2 className="text-xl font-semibold mb-4">Agent</h2>
            <AgentProgressStream />
          </section>
        </div>
      </div>
    </div>
  )
}
```

---

## Option 2: Terminal UI (TUI)

Keep it in the terminal but make it interactive.

**Tech stack:**
- **ink** (React for CLI) or **blessed**
- Still uses existing agent code
- Good for keyboard-driven workflows

**Example:**
```tsx
// tui/app.tsx
import React from 'react'
import { render, Box, Text } from 'ink'
import TextInput from 'ink-text-input'

function App() {
  const [view, setView] = React.useState('dashboard')

  return (
    <Box flexDirection="column">
      <Box borderStyle="round" borderColor="cyan">
        <Text bold> Org Sync Dashboard </Text>
      </Box>

      {view === 'dashboard' && <DashboardView />}

      <Box marginTop={1}>
        <Text dimColor>Press [p] plan, [s] sync, [q] quit</Text>
      </Box>
    </Box>
  )
}

render(<App />)
```

---

## Option 3: Electron Desktop App

Full desktop application with file system integration.

**Benefits:**
- Deep file system access
- System tray integration
- Notifications
- Auto-sync on schedule

**Tech:**
- Electron + Vite + React
- Or Tauri (Rust backend, lighter weight)

---

## Option 4: VS Code Extension

Integrate directly into the editor.

**Features:**
- Sidebar panel with tasks
- Commands palette integration
- Org file preview/editing
- Sync from command palette

---

## Recommendation

**Start with Option 1 (Next.js Web Dashboard)** because:

1. ✅ Quickest to build
2. ✅ Works on any device (desktop, tablet, mobile)
3. ✅ Easy to share/demo
4. ✅ Reuses existing agent code
5. ✅ Can add desktop wrapper later (Tauri/Electron)

### Quick Start

```bash
# Create Next.js app in web/ directory
cd /Users/valeriefanelle/Documents/SampleApps/org-sync
npx create-next-app@latest web --typescript --tailwind --app
cd web
npm install @org-sync/agent # (link local package)

# Start building!
```

Would you like me to scaffold out the initial Next.js structure with a working dashboard?
