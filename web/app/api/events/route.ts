import { getTodaysEvents } from '@/lib/org-parser'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const events = await getTodaysEvents()
    return Response.json({ events })
  } catch (error) {
    console.error('Failed to get events:', error)
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to get events', events: [] },
      { status: 500 }
    )
  }
}
