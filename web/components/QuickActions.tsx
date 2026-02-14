'use client'

import { motion } from 'framer-motion'
import { Sparkles, RefreshCw, Plus, Calendar } from 'lucide-react'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { AuthPrompt } from './AuthPrompt'

export function QuickActions() {
  const [isLoading, setIsLoading] = useState(false)
  const [loadingAction, setLoadingAction] = useState<string | null>(null)
  const [message, setMessage] = useState<string>('')
  const [authPrompt, setAuthPrompt] = useState<{ service: string; url: string } | null>(null)
  const router = useRouter()

  const handlePlanDay = async () => {
    setIsLoading(true)
    setLoadingAction('plan')
    setMessage('Planning your day...')

    try {
      const response = await fetch('/api/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: new Date().toISOString().split('T')[0] }),
      })

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          const lines = chunk.split('\n')

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = JSON.parse(line.slice(6))
              if (data.type === 'message') {
                setMessage('Plan created! Refreshing...')
              } else if (data.type === 'error') {
                setMessage(`Error: ${data.message}`)
              }
            }
          }
        }
      }

      // Refresh the page to show new data
      setTimeout(() => {
        router.refresh()
        setMessage('')
      }, 1500)
    } catch (error) {
      setMessage('Failed to plan day. Check console for details.')
      console.error(error)
    } finally {
      setIsLoading(false)
      setLoadingAction(null)
    }
  }

  const handleSync = async () => {
    setIsLoading(true)
    setLoadingAction('sync')
    setMessage('Syncing all sources...')

    try {
      const response = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sources: [] }),
      })

      const reader = response.body?.getReader()
      const decoder = new TextDecoder()

      if (reader) {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value)
          const lines = chunk.split('\n')

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = JSON.parse(line.slice(6))
              if (data.type === 'auth_required') {
                // Show authorization prompt
                setAuthPrompt({ service: data.service, url: data.url })
                setMessage(`${data.service} needs authorization`)
                setIsLoading(false)
                setLoadingAction(null)
                return // Stop syncing
              } else if (data.type === 'progress') {
                setMessage(data.message)
              } else if (data.type === 'message') {
                setMessage('Sync complete! Refreshing...')
              } else if (data.type === 'error') {
                setMessage(`Error: ${data.message}`)
              }
            }
          }
        }
      }

      // Refresh the page to show new data
      setTimeout(() => {
        router.refresh()
        setMessage('')
      }, 1500)
    } catch (error) {
      setMessage('Failed to sync. Check console for details.')
      console.error(error)
    } finally {
      setIsLoading(false)
      setLoadingAction(null)
    }
  }

  const actions = [
    {
      icon: Sparkles,
      label: 'Plan Today',
      gradient: 'from-arcade-pink-500 to-arcade-red-500',
      onClick: handlePlanDay,
      id: 'plan',
    },
    {
      icon: RefreshCw,
      label: 'Sync All',
      gradient: 'from-arcade-purple-500 to-arcade-pink-500',
      onClick: handleSync,
      id: 'sync',
    },
    {
      icon: Plus,
      label: 'Quick Task',
      gradient: 'from-arcade-red-500 to-arcade-pink-500',
      onClick: () => alert('Quick task feature coming soon!'),
      id: 'task',
    },
  ]

  return (
    <>
      {/* Authorization Prompt Modal */}
      {authPrompt && (
        <AuthPrompt
          service={authPrompt.service}
          url={authPrompt.url}
          onClose={() => setAuthPrompt(null)}
        />
      )}

      <section className="glass rounded-2xl p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-8 h-8 rounded-lg bg-arcade-pink-500 flex items-center justify-center">
          <Calendar className="w-4 h-4 text-white" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">Quick Actions</h2>
      </div>

      <div className="space-y-3">
        {actions.map((action, index) => {
          const Icon = action.icon
          return (
            <motion.button
              key={action.label}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={action.onClick}
              disabled={isLoading}
              className={`
                w-full p-4 rounded-xl
                bg-gradient-to-r ${action.gradient}
                text-white font-semibold
                flex items-center justify-center gap-2
                hover:shadow-lg transition-all
                disabled:opacity-50 disabled:cursor-not-allowed
              `}
            >
              {loadingAction === action.id ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                >
                  <RefreshCw className="w-5 h-5" />
                </motion.div>
              ) : (
                <Icon className="w-5 h-5" />
              )}
              <span>{action.label}</span>
            </motion.button>
          )
        })}
      </div>

      {message && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          className="mt-4 p-3 rounded-xl bg-arcade-pink-50 border border-arcade-pink-200"
        >
          <div className="flex items-center gap-2 text-sm text-arcade-pink-700">
            {isLoading && (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
              >
                <RefreshCw className="w-4 h-4" />
              </motion.div>
            )}
            <span>{message}</span>
          </div>
        </motion.div>
      )}
      </section>
    </>
  )
}
