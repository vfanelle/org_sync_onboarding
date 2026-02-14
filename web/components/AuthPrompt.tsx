'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { ExternalLink, X } from 'lucide-react'

interface AuthPromptProps {
  service: string
  url: string
  onClose: () => void
}

export function AuthPrompt({ service, url, onClose }: AuthPromptProps) {
  const serviceEmoji = service === 'github' ? '🐙' : service === 'linear' ? '📐' : '📅'

  const handleAuthorize = () => {
    // Open OAuth URL in popup window
    const width = 600
    const height = 700
    const left = window.screenX + (window.outerWidth - width) / 2
    const top = window.screenY + (window.outerHeight - height) / 2

    const popup = window.open(
      url,
      'arcade_oauth',
      `width=${width},height=${height},left=${left},top=${top}`
    )

    // Poll for popup close
    const checkPopup = setInterval(() => {
      if (popup?.closed) {
        clearInterval(checkPopup)
        // Refresh the page after authorization
        window.location.reload()
      }
    }, 1000)
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, y: 20 }}
          animate={{ scale: 1, y: 0 }}
          exit={{ scale: 0.9, y: 20 }}
          className="glass rounded-2xl p-8 max-w-md w-full relative"
          onClick={e => e.stopPropagation()}
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-lg hover:bg-gray-100 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Content */}
          <div className="text-center">
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 2, repeat: Infinity }}
              className="text-6xl mb-4"
            >
              {serviceEmoji}
            </motion.div>

            <h2 className="text-2xl font-bold mb-3 text-gradient">
              Authorization Required
            </h2>

            <p className="text-gray-600 mb-6">
              <strong className="capitalize">{service}</strong> needs your permission to access your data.
              Click below to authorize through Arcade.
            </p>

            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleAuthorize}
              className="w-full py-4 bg-gradient-arcade text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:shadow-lg transition-shadow"
            >
              <ExternalLink className="w-5 h-5" />
              Authorize {service}
            </motion.button>

            <p className="text-xs text-gray-500 mt-4">
              You'll be redirected to Arcade's secure OAuth page
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
