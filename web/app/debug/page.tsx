'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { CheckCircle2, XCircle, FileText, Folder } from 'lucide-react'

interface DebugInfo {
  orgDir: string
  envVars: Record<string, string>
  files: Record<string, { exists: boolean; size?: number; preview?: string }>
}

export default function DebugPage() {
  const [debug, setDebug] = useState<DebugInfo | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/debug')
      .then(r => r.json())
      .then(setDebug)
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-arcade-pink-500 border-t-transparent mx-auto mb-4" />
          <p className="text-gray-600">Loading debug info...</p>
        </div>
      </div>
    )
  }

  if (!debug) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-red-600">Failed to load debug info</p>
        </div>
      </div>
    )
  }

  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass rounded-2xl p-6"
        >
          <h1 className="text-3xl font-bold text-gradient">Debug Info</h1>
          <p className="text-gray-600 mt-2">System status and configuration</p>
        </motion.header>

        {/* Environment Variables */}
        <section className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-arcade-purple-500 flex items-center justify-center">
              <span className="text-white text-sm">🔑</span>
            </div>
            Environment Variables
          </h2>
          <div className="space-y-2">
            {Object.entries(debug.envVars).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="font-mono text-sm">{key}</span>
                <span className={`text-sm ${value.includes('✓') ? 'text-green-600' : 'text-red-600'}`}>
                  {value}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Org Directory */}
        <section className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-arcade-pink-500 flex items-center justify-center">
              <Folder className="w-4 h-4 text-white" />
            </div>
            Org Directory
          </h2>
          <div className="p-3 bg-gray-50 rounded-lg font-mono text-sm">
            {debug.orgDir}
          </div>
        </section>

        {/* Files */}
        <section className="glass rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-arcade-red-500 flex items-center justify-center">
              <FileText className="w-4 h-4 text-white" />
            </div>
            Org Files
          </h2>
          <div className="space-y-3">
            {Object.entries(debug.files).map(([filename, info]) => (
              <div key={filename} className="border rounded-lg overflow-hidden">
                <div className="flex items-center justify-between p-3 bg-gray-50">
                  <div className="flex items-center gap-2">
                    {info.exists ? (
                      <CheckCircle2 className="w-5 h-5 text-green-600" />
                    ) : (
                      <XCircle className="w-5 h-5 text-red-600" />
                    )}
                    <span className="font-mono text-sm">{filename}</span>
                  </div>
                  {info.exists && info.size !== undefined && (
                    <span className="text-sm text-gray-600">
                      {filename.includes('/') ? `${info.size} files` : `${info.size} bytes`}
                    </span>
                  )}
                </div>
                {info.exists && info.preview && !filename.includes('/') && (
                  <div className="p-3 bg-white border-t">
                    <p className="text-xs text-gray-500 mb-2">Preview:</p>
                    <pre className="text-xs bg-gray-50 p-2 rounded overflow-x-auto">
                      {info.preview}
                    </pre>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Next Steps */}
        <section className="glass-pink rounded-2xl p-6">
          <h3 className="font-bold text-lg mb-3">Troubleshooting</h3>
          <div className="space-y-2 text-sm">
            <p>
              <strong>No files exist?</strong> Click "Sync All" on the dashboard to create them.
            </p>
            <p>
              <strong>Missing env vars?</strong> Check your <code className="bg-white px-2 py-1 rounded">.env</code> file in the root directory.
            </p>
            <p>
              <strong>Files empty?</strong> The Arcade gateway might not be returning data. Check your API key and user ID.
            </p>
          </div>
        </section>
      </div>
    </main>
  )
}
