'use client'

import { Sparkles, Settings } from 'lucide-react'
import { motion } from 'framer-motion'
import Link from 'next/link'

export function Header({ date }: { date: string }) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass rounded-3xl p-8 relative overflow-hidden"
    >
      {/* Animated background effect */}
      <div className="absolute inset-0 shimmer-effect opacity-30" />

      <div className="relative z-10 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <motion.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ duration: 2, repeat: Infinity, repeatDelay: 3 }}
            >
              <Sparkles className="w-8 h-8 text-arcade-pink-500" />
            </motion.div>
            <h1 className="text-4xl md:text-5xl font-bold text-gradient">
              Daily Plan
            </h1>
          </div>
          <p className="text-lg text-gray-600 ml-11">{date}</p>
        </div>

        {/* Settings Link */}
        <Link href="/settings">
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-12 h-12 rounded-xl bg-gradient-arcade flex items-center justify-center text-white hover:shadow-lg transition-shadow"
          >
            <Settings className="w-5 h-5" />
          </motion.button>
        </Link>
      </div>

      {/* Decorative circles */}
      <div className="absolute -right-8 -top-8 w-32 h-32 rounded-full bg-arcade-pink-200/30 blur-2xl" />
      <div className="absolute -left-8 -bottom-8 w-32 h-32 rounded-full bg-arcade-purple-200/30 blur-2xl" />
    </motion.header>
  )
}
