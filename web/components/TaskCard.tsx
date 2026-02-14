'use client'

import { motion } from 'framer-motion'
import { ExternalLink, Github, Clock } from 'lucide-react'
import { clsx } from 'clsx'

interface Task {
  id: string
  title: string
  priority: 'A' | 'B' | 'C'
  scheduled?: Date
  tags: string[]
  syncSource?: 'github' | 'linear' | 'gcal'
  syncUrl?: string
  status: 'TODO' | 'IN-PROGRESS' | 'REVIEW' | 'DONE'
}

const priorityStyles = {
  A: 'bg-arcade-red-100 text-arcade-red-700 border-arcade-red-300',
  B: 'bg-amber-100 text-amber-700 border-amber-300',
  C: 'bg-blue-100 text-blue-700 border-blue-300',
}

const sourceIcons = {
  github: Github,
  linear: Clock,
  gcal: Clock,
}

const statusStyles = {
  'TODO': 'bg-gray-100 text-gray-700',
  'IN-PROGRESS': 'bg-arcade-purple-100 text-arcade-purple-700',
  'REVIEW': 'bg-arcade-pink-100 text-arcade-pink-700',
  'DONE': 'bg-green-100 text-green-700',
}

export function TaskCard({ task }: { task: Task }) {
  const SourceIcon = task.syncSource ? sourceIcons[task.syncSource] : null

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ scale: 1.02 }}
      className="glass rounded-2xl p-5 hover-lift cursor-pointer group"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          {/* Priority and Status badges */}
          <div className="flex items-center gap-2 mb-3">
            <span
              className={clsx(
                'text-xs font-bold px-2.5 py-1 rounded-lg border-2',
                priorityStyles[task.priority]
              )}
            >
              P{task.priority}
            </span>
            <span
              className={clsx(
                'text-xs font-medium px-2.5 py-1 rounded-lg',
                statusStyles[task.status]
              )}
            >
              {task.status}
            </span>
          </div>

          {/* Task title */}
          <h3 className="font-semibold text-gray-900 mb-2 group-hover:text-arcade-pink-600 transition-colors">
            {task.title}
          </h3>

          {/* Tags */}
          <div className="flex flex-wrap gap-1.5">
            {task.tags.map(tag => (
              <span
                key={tag}
                className="text-xs px-2.5 py-1 bg-gradient-arcade-soft rounded-full text-arcade-purple-700 font-medium"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>

        {/* Source icon and link */}
        {task.syncUrl && (
          <motion.a
            href={task.syncUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-shrink-0 w-10 h-10 rounded-xl bg-gradient-arcade flex items-center justify-center text-white opacity-0 group-hover:opacity-100 transition-opacity"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
          >
            {SourceIcon ? (
              <SourceIcon className="w-5 h-5" />
            ) : (
              <ExternalLink className="w-5 h-5" />
            )}
          </motion.a>
        )}
      </div>
    </motion.div>
  )
}
