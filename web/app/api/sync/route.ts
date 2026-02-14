import '@/lib/load-env'
import { createSyncAgent } from '@/src/agent'
import { NextRequest } from 'next/server'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const maxDuration = 300 // 5 minutes

export async function POST(req: NextRequest) {
  try {
    const { sources } = await req.json()

    console.log('[Sync API] Creating sync agent...')
    const agent = await createSyncAgent()

    // Create a readable stream for Server-Sent Events
    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        try {
          const sourcesToSync = sources?.length ? sources : ['github', 'linear', 'calendar', 'slack']

          // Sync each source separately to ensure all three run
          for (const source of sourcesToSync) {
            const sourceEmoji =
              source === 'github' ? '🐙' :
              source === 'linear' ? '📐' :
              source === 'calendar' ? '📅' :
              source === 'slack' ? '💬' : '📦'

            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'progress', message: `${sourceEmoji} Syncing ${source}...` })}\n\n`)
            )

            let message = ''
            if (source === 'github') {
              message = `Sync GitHub data to github.org:
1. Use Github_ListPullRequests to get all PRs
2. For each PR, use appendOrgItem to write to github.org
3. Include :pr:author: or :pr:review: tags
4. Report how many PRs were synced`
            } else if (source === 'linear') {
              message = `Sync Linear data to linear.org:
1. Use Linear_ListIssues to get ALL assigned issues (include all states)
2. For each issue, use appendOrgItem to write to linear.org
3. Map states correctly (Backlog→TODO, In Progress→IN-PROGRESS, etc.)
4. Report how many issues were synced`
            } else if (source === 'calendar') {
              message = `Sync Google Calendar data to calendar.org:
1. Use GoogleCalendar_ListEvents to get upcoming events (next 7 days)
2. For each event, use appendOrgItem to write to calendar.org
3. Use time format like "09:00-10:00 Meeting Title" in the title
4. Add :meeting: tag
5. Report how many events were synced`
            } else if (source === 'slack') {
              message = `Sync Slack data to slack.org:
1. Check if Slack tools are available (Slack_ListChannels, Slack_GetMessages, etc.)
2. If available, get unread messages or mentions
3. For each important message, use appendOrgItem to write to slack.org
4. Add :slack: tag
5. Report how many messages were synced
6. If Slack tools are not available, report that Slack integration is not yet set up`
            }

            console.log(`[Sync API] Syncing ${source}...`)

            const result = await agent.generate(message, {
              onStepFinish: (step) => {
                if (step.toolCalls && step.toolCalls.length > 0) {
                  for (const call of step.toolCalls) {
                    console.log('[Sync API] Called:', call.toolName)
                  }
                }

                // Check for authorization errors in tool results
                if (step.toolResults && step.toolResults.length > 0) {
                  for (const toolResult of step.toolResults) {
                    const resultText = JSON.stringify(toolResult)

                    // Look for OAuth URL in the error response
                    if (resultText.includes('oauth') || resultText.includes('authorize')) {
                      // Extract URL from error message
                      const urlMatch = resultText.match(/https?:\/\/[^\s"'}]+/)
                      if (urlMatch) {
                        const authUrl = urlMatch[0]
                        console.log('[Sync API] Authorization needed:', authUrl)

                        controller.enqueue(
                          encoder.encode(`data: ${JSON.stringify({
                            type: 'auth_required',
                            service: source,
                            url: authUrl,
                            message: `${source} needs authorization`
                          })}\n\n`)
                        )
                      }
                    }
                  }
                }
              },
            })

            controller.enqueue(
              encoder.encode(`data: ${JSON.stringify({ type: 'progress', message: `${sourceEmoji} ${source}: ${result.text?.slice(0, 100)}...` })}\n\n`)
            )

            console.log(`[Sync API] ${source} finished:`, result.text?.slice(0, 100))
          }

          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'message', content: '✅ All sources synced!' })}\n\n`)
          )

          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`)
          )
        } catch (error) {
          console.error('[Sync API] Error:', error)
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
    console.error('[Sync API] Failed to create agent:', error)
    return Response.json(
      {
        error: error instanceof Error ? error.message : 'Failed to sync',
      },
      { status: 500 }
    )
  }
}
