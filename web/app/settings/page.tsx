'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, XCircle, ExternalLink, RefreshCw, Github, Zap, Calendar, Mail } from 'lucide-react'

interface ServiceStatus {
  name: string
  icon: any
  color: string
  authorized: boolean
  scopes?: string[]
  lastSync?: string
}

export default function SettingsPage() {
  const [services, setServices] = useState<ServiceStatus[]>([
    {
      name: 'GitHub',
      icon: Github,
      color: 'from-gray-700 to-gray-900',
      authorized: false,
      scopes: ['repo', 'read:user', 'notifications'],
    },
    {
      name: 'Linear',
      icon: Zap,
      color: 'from-arcade-purple-500 to-arcade-purple-700',
      authorized: false,
      scopes: ['read', 'write'],
    },
    {
      name: 'Google Calendar',
      icon: Calendar,
      color: 'from-blue-500 to-blue-700',
      authorized: false,
      scopes: ['calendar.readonly'],
    },
    {
      name: 'Gmail',
      icon: Mail,
      color: 'from-red-500 to-red-700',
      authorized: false,
      scopes: ['gmail.readonly'],
    },
  ])

  const [testing, setTesting] = useState(false)

  useEffect(() => {
    // Check authorization status
    checkAuthorization()
  }, [])

  const checkAuthorization = async () => {
    setTesting(true)
    try {
      // Test each service by calling WhoAmI
      const results = await Promise.all([
        testService('Github_WhoAmI', 'GitHub'),
        testService('Linear_GetRecentActivity', 'Linear'),
        testService('GoogleCalendar_WhoAmI', 'Google Calendar'),
        testService('Gmail_WhoAmI', 'Gmail'),
      ])

      setServices(prev =>
        prev.map((service, i) => ({
          ...service,
          authorized: results[i],
        }))
      )
    } catch (error) {
      console.error('Failed to check authorization:', error)
    } finally {
      setTesting(false)
    }
  }

  const testService = async (toolName: string, serviceName: string): Promise<boolean> => {
    try {
      const response = await fetch('/api/test-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ toolName, serviceName }),
      })
      const data = await response.json()
      return data.authorized
    } catch {
      return false
    }
  }

  const authorizeService = (serviceName: string) => {
    // In a real implementation, this would initiate OAuth flow
    // For Arcade, you'd redirect to the Arcade OAuth page
    const arcadeUrl = process.env.NEXT_PUBLIC_ARCADE_MCP_URL || 'https://api.arcade.dev'
    window.open(`${arcadeUrl}/oauth/${serviceName.toLowerCase().replace(' ', '-')}`, '_blank')
  }

  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl p-6"
        >
          <h1 className="text-3xl font-bold text-gradient">Settings & Authorization</h1>
          <p className="text-gray-600 mt-2">Manage your connected services</p>
        </motion.header>

        {/* Test Connection Button */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl p-6"
        >
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold mb-1">Connection Status</h2>
              <p className="text-sm text-gray-600">
                Test which services are properly authorized
              </p>
            </div>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={checkAuthorization}
              disabled={testing}
              className="px-6 py-3 bg-gradient-arcade text-white font-semibold rounded-xl flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-5 h-5 ${testing ? 'animate-spin' : ''}`} />
              {testing ? 'Testing...' : 'Test All'}
            </motion.button>
          </div>
        </motion.div>

        {/* Services */}
        <div className="space-y-4">
          {services.map((service, index) => {
            const Icon = service.icon
            return (
              <motion.div
                key={service.name}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="glass rounded-2xl p-6"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    {/* Icon */}
                    <div
                      className={`w-12 h-12 rounded-xl bg-gradient-to-br ${service.color} flex items-center justify-center`}
                    >
                      <Icon className="w-6 h-6 text-white" />
                    </div>

                    {/* Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-bold">{service.name}</h3>
                        {service.authorized ? (
                          <span className="flex items-center gap-1 text-sm text-green-600 bg-green-50 px-3 py-1 rounded-full">
                            <CheckCircle2 className="w-4 h-4" />
                            Connected
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-sm text-red-600 bg-red-50 px-3 py-1 rounded-full">
                            <XCircle className="w-4 h-4" />
                            Not Connected
                          </span>
                        )}
                      </div>

                      {service.scopes && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {service.scopes.map(scope => (
                            <span
                              key={scope}
                              className="text-xs px-2 py-1 bg-gray-100 rounded"
                            >
                              {scope}
                            </span>
                          ))}
                        </div>
                      )}

                      {service.lastSync && (
                        <p className="text-sm text-gray-500">
                          Last synced: {service.lastSync}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Button */}
                  {!service.authorized && (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => authorizeService(service.name)}
                      className="px-4 py-2 bg-arcade-pink-500 text-white font-medium rounded-lg flex items-center gap-2 hover:bg-arcade-pink-600"
                    >
                      <ExternalLink className="w-4 h-4" />
                      Authorize
                    </motion.button>
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Info Box */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-pink rounded-2xl p-6"
        >
          <h3 className="font-bold text-lg mb-3">About Authorization</h3>
          <div className="space-y-2 text-sm text-gray-700">
            <p>
              <strong>Arcade Gateway:</strong> This app uses Arcade's MCP gateway to
              access your services securely.
            </p>
            <p>
              <strong>OAuth Flow:</strong> Click "Authorize" to connect each service.
              You'll be redirected to approve access.
            </p>
            <p>
              <strong>Scopes:</strong> Each service requests specific permissions
              (scopes) needed for syncing.
            </p>
            <p className="mt-4">
              <strong>Personal Access Tokens:</strong> If you've already authorized
              via the Arcade dashboard, the services should show as "Connected" above.
            </p>
          </div>
        </motion.div>
      </div>
    </main>
  )
}
