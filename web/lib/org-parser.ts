import { readFile, access } from 'fs/promises'
import { homedir } from 'os'
import { join } from 'path'
import { constants } from 'fs'

interface OrgTask {
  id: string
  title: string
  priority: 'A' | 'B' | 'C'
  scheduled?: Date
  tags: string[]
  syncSource?: 'github' | 'linear' | 'gcal'
  syncUrl?: string
  status: 'TODO' | 'IN-PROGRESS' | 'REVIEW' | 'DONE' | 'CANCELLED'
}

interface OrgEvent {
  id: string
  title: string
  startTime: string
  endTime: string
  location?: string
  color: 'pink' | 'purple' | 'red'
}

export async function parseOrgFile(filename: string): Promise<OrgTask[]> {
  try {
    const orgDir = process.env.ORG_DIR || '~/org'
    const expandedPath = orgDir.startsWith('~')
      ? join(homedir(), orgDir.slice(1))
      : orgDir
    const filePath = join(expandedPath, filename)

    // Check if file exists
    try {
      await access(filePath, constants.R_OK)
    } catch {
      // File doesn't exist yet - this is normal on first run
      return []
    }

    const content = await readFile(filePath, 'utf-8')
    const tasks: OrgTask[] = []

    // Split into entries (lines starting with *)
    const lines = content.split('\n')
    let currentTask: Partial<OrgTask> | null = null
    let inProperties = false

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]

      // New headline
      if (line.match(/^\*+\s+(TODO|IN-PROGRESS|REVIEW|DONE|CANCELLED)/)) {
        // Save previous task
        if (currentTask && currentTask.title) {
          tasks.push(currentTask as OrgTask)
        }

        // Parse new task
        const match = line.match(
          /^\*+\s+(TODO|IN-PROGRESS|REVIEW|DONE|CANCELLED)\s+(?:\[#([ABC])\]\s+)?(.+?)(?:\s+:([\w:]+):)?$/
        )

        if (match) {
          const [, status, priority, title, tags] = match
          currentTask = {
            id: `task-${i}`,
            title: title.trim(),
            status: status as OrgTask['status'],
            priority: (priority as 'A' | 'B' | 'C') || 'C',
            tags: tags ? tags.split(':').filter(Boolean) : [],
          }
        }
      }
      // Properties drawer
      else if (line.trim() === ':PROPERTIES:') {
        inProperties = true
      } else if (line.trim() === ':END:') {
        inProperties = false
      } else if (inProperties && currentTask) {
        // Parse properties
        const propMatch = line.match(/^:(\w+):\s*(.+)$/)
        if (propMatch) {
          const [, key, value] = propMatch
          if (key === 'SYNC_SOURCE') {
            currentTask.syncSource = value as OrgTask['syncSource']
          } else if (key === 'SYNC_URL') {
            currentTask.syncUrl = value
          } else if (key === 'SYNC_ID') {
            currentTask.id = value
          }
        }
      }
      // Scheduled date
      else if (line.includes('SCHEDULED:') && currentTask) {
        const dateMatch = line.match(/SCHEDULED:\s*<(\d{4}-\d{2}-\d{2})/)
        if (dateMatch) {
          currentTask.scheduled = new Date(dateMatch[1])
        }
      }
    }

    // Save last task
    if (currentTask && currentTask.title) {
      tasks.push(currentTask as OrgTask)
    }

    return tasks
  } catch (error) {
    // Only log actual parsing errors, not missing files
    if (error && typeof error === 'object' && 'code' in error && error.code !== 'ENOENT') {
      console.error(`Failed to parse ${filename}:`, error)
    }
    return []
  }
}

export async function parseDayFile(date: string): Promise<OrgEvent[]> {
  try {
    const orgDir = process.env.ORG_DIR || '~/org'
    const expandedPath = orgDir.startsWith('~')
      ? join(homedir(), orgDir.slice(1))
      : orgDir
    const filePath = join(expandedPath, 'days', `${date}.org`)

    // Check if file exists
    try {
      await access(filePath, constants.R_OK)
    } catch {
      // Day file doesn't exist yet - normal on first run
      return []
    }

    const content = await readFile(filePath, 'utf-8')
    const events: OrgEvent[] = []

    const lines = content.split('\n')
    let currentEvent: Partial<OrgEvent> | null = null
    let inProperties = false

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]

      // Calendar event (with time in headline)
      const timeMatch = line.match(/^\*+\s+(\d{2}:\d{2})-(\d{2}:\d{2})\s+(.+?)(?:\s+:([\w:]+):)?$/)
      if (timeMatch) {
        if (currentEvent && currentEvent.title) {
          events.push(currentEvent as OrgEvent)
        }

        const [, startTime, endTime, title, tags] = timeMatch
        const colorMap: Record<string, 'pink' | 'purple' | 'red'> = {
          meeting: 'pink',
          review: 'purple',
          chat: 'red',
        }
        const eventTags = tags ? tags.split(':').filter(Boolean) : []
        const color = eventTags.map(t => colorMap[t]).find(Boolean) || 'purple'

        currentEvent = {
          id: `event-${i}`,
          title: title.trim(),
          startTime,
          endTime,
          color,
        }
      } else if (line.trim() === ':PROPERTIES:') {
        inProperties = true
      } else if (line.trim() === ':END:') {
        inProperties = false
      } else if (inProperties && currentEvent) {
        const propMatch = line.match(/^:(\w+):\s*(.+)$/)
        if (propMatch) {
          const [, key, value] = propMatch
          if (key === 'SYNC_ID') {
            currentEvent.id = value
          }
        }
      } else if (line.startsWith('Location:') && currentEvent) {
        currentEvent.location = line.replace('Location:', '').trim()
      }
    }

    if (currentEvent && currentEvent.title) {
      events.push(currentEvent as OrgEvent)
    }

    return events
  } catch (error) {
    // Only log actual parsing errors, not missing files
    if (error && typeof error === 'object' && 'code' in error && error.code !== 'ENOENT') {
      console.error(`Failed to parse day file for ${date}:`, error)
    }
    return []
  }
}

export async function getTodaysTasks(): Promise<OrgTask[]> {
  const today = new Date().toISOString().split('T')[0]

  // Get tasks from all sources
  const [githubTasks, linearTasks] = await Promise.all([
    parseOrgFile('github.org'),
    parseOrgFile('linear.org'),
  ])

  // Filter for tasks scheduled today or high priority
  const allTasks = [...githubTasks, ...linearTasks]
  return allTasks.filter(task => {
    if (!task.scheduled) return task.priority === 'A'
    const taskDate = task.scheduled.toISOString().split('T')[0]
    return taskDate === today
  })
}

export async function getTodaysEvents(): Promise<OrgEvent[]> {
  const today = new Date().toISOString().split('T')[0]
  return parseDayFile(today)
}
