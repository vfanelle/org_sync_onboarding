import { getTodaysTasks } from '@/lib/org-parser'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const tasks = await getTodaysTasks()
    return Response.json({ tasks })
  } catch (error) {
    console.error('Failed to get tasks:', error)
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to get tasks', tasks: [] },
      { status: 500 }
    )
  }
}
