import '@/lib/load-env'
import { createDailyPlannerAgent } from '@/src/agent'
import { NextRequest } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  try {
    const { date, manualTasks } = await req.json()

    const agent = await createDailyPlannerAgent()

    // Create a readable stream for Server-Sent Events
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const message = manualTasks?.length
            ? `Plan my day for ${date}. Include these manual tasks: ${manualTasks.join(', ')}`
            : `Plan my day for ${date}`

          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'start', message: 'Starting daily plan...' })}\n\n`)
          )

          const result = await agent.generate(message)

          // Send the agent's response
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'message', content: result.text })}\n\n`)
          )

          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`)
          )
        } catch (error) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: 'error',
                message: error instanceof Error ? error.message : 'Unknown error',
              })}\n\n`
            )
          )
        } finally {
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      },
    })
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : 'Failed to plan day' },
      { status: 500 }
    )
  }
}
