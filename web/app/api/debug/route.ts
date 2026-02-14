import '@/lib/load-env'
import { readdir, readFile } from 'fs/promises'
import { homedir } from 'os'
import { join } from 'path'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const orgDir = process.env.ORG_DIR || '~/org'
    const expandedPath = orgDir.startsWith('~')
      ? join(homedir(), orgDir.slice(1))
      : orgDir

    const debug = {
      orgDir: expandedPath,
      envVars: {
        ARCADE_MCP_URL: process.env.ARCADE_MCP_URL ? '✓ Set' : '✗ Missing',
        ARCADE_API_KEY: process.env.ARCADE_API_KEY ? '✓ Set' : '✗ Missing',
        ARCADE_USER_ID: process.env.ARCADE_USER_ID ? '✓ Set' : '✗ Missing',
        ORG_DIR: process.env.ORG_DIR || '~/org (default)',
        MODEL_PROVIDER: process.env.MODEL_PROVIDER || 'openai (default)',
      },
      files: {} as Record<string, { exists: boolean; size?: number; preview?: string }>,
    }

    // Check for org files
    const filesToCheck = ['github.org', 'linear.org', 'calendar.org', 'inbox.org']

    for (const file of filesToCheck) {
      try {
        const filePath = join(expandedPath, file)
        const content = await readFile(filePath, 'utf-8')
        debug.files[file] = {
          exists: true,
          size: content.length,
          preview: content.slice(0, 500),
        }
      } catch {
        debug.files[file] = { exists: false }
      }
    }

    // Check days directory
    try {
      const daysPath = join(expandedPath, 'days')
      const dayFiles = await readdir(daysPath)
      debug.files['days/'] = {
        exists: true,
        size: dayFiles.length,
        preview: dayFiles.join(', '),
      }
    } catch {
      debug.files['days/'] = { exists: false }
    }

    return Response.json(debug, { status: 200 })
  } catch (error) {
    return Response.json(
      {
        error: error instanceof Error ? error.message : 'Debug failed',
      },
      { status: 500 }
    )
  }
}
