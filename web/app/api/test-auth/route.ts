import '@/lib/load-env'
import { createSyncAgent } from '@/src/agent'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  try {
    const { toolName, serviceName } = await req.json()

    console.log(`[Test Auth] Testing ${serviceName} with tool ${toolName}`)

    const agent = await createSyncAgent()

    // Try to call the WhoAmI tool for the service
    const result = await agent.generate(`Use the ${toolName} tool to check if I'm authorized. Just call the tool once and report if it worked or failed.`, {
      maxSteps: 2,
    })

    // Check if the result contains error or success
    const hasError = result.text?.toLowerCase().includes('error') ||
                     result.text?.toLowerCase().includes('unauthorized') ||
                     result.text?.toLowerCase().includes('failed')

    const authorized = !hasError && result.text && result.text.length > 10

    console.log(`[Test Auth] ${serviceName}: ${authorized ? '✓ Authorized' : '✗ Not authorized'}`)

    return Response.json({
      authorized,
      serviceName,
      response: result.text?.slice(0, 200),
    })
  } catch (error) {
    console.error('[Test Auth] Error:', error)
    return Response.json({
      authorized: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    })
  }
}
