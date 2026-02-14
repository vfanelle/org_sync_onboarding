'use client'

import { motion } from 'framer-motion'
import { Sparkles, RefreshCw } from 'lucide-react'

export function EmptyState() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-2xl p-12 text-center"
    >
      <div className="max-w-md mx-auto">
        <motion.div
          animate={{
            rotate: [0, 360],
            scale: [1, 1.1, 1],
          }}
          transition={{
            duration: 3,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-arcade flex items-center justify-center"
        >
          <Sparkles className="w-10 h-10 text-white" />
        </motion.div>

        <h3 className="text-2xl font-bold text-gray-900 mb-3">
          Let's get you organized! ✨
        </h3>

        <p className="text-gray-600 mb-6">
          You don't have any org files yet. Click the{' '}
          <span className="font-semibold text-arcade-purple-600">Sync All</span>{' '}
          button in the sidebar to fetch your tasks from GitHub, Linear, and
          Calendar.
        </p>

        <div className="glass-pink rounded-xl p-4 text-left space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-arcade-pink-500 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-white text-sm font-bold">1</span>
            </div>
            <div>
              <p className="font-medium text-gray-900">Click "Sync All"</p>
              <p className="text-sm text-gray-600">
                Pulls data from your Arcade gateway
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-arcade-purple-500 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-white text-sm font-bold">2</span>
            </div>
            <div>
              <p className="font-medium text-gray-900">Wait for sync to complete</p>
              <p className="text-sm text-gray-600">
                Creates org files with your tasks
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="w-6 h-6 rounded-full bg-arcade-red-500 flex items-center justify-center flex-shrink-0 mt-0.5">
              <span className="text-white text-sm font-bold">3</span>
            </div>
            <div>
              <p className="font-medium text-gray-900">Click "Plan Today"</p>
              <p className="text-sm text-gray-600">
                AI organizes your day with priorities
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 text-sm text-gray-500">
          <RefreshCw className="w-4 h-4" />
          <span>Page refreshes automatically after each action</span>
        </div>
      </div>
    </motion.div>
  )
}
