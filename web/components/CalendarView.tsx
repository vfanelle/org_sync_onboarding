'use client'

import { motion } from 'framer-motion'
import { MapPin } from 'lucide-react'
import { clsx } from 'clsx'

interface CalendarEvent {
  id: string
  title: string
  startTime: string
  endTime: string
  location?: string
  color: 'pink' | 'purple' | 'red'
}

const colorStyles = {
  pink: 'bg-arcade-pink-500',
  purple: 'bg-arcade-purple-500',
  red: 'bg-arcade-red-500',
}

const colorBorders = {
  pink: 'border-arcade-pink-200 bg-arcade-pink-50/50',
  purple: 'border-arcade-purple-200 bg-arcade-purple-50/50',
  red: 'border-arcade-red-200 bg-arcade-red-50/50',
}

export function CalendarView({ events }: { events: CalendarEvent[] }) {
  return (
    <div className="glass rounded-2xl p-4 space-y-3">
      {events.map((event, index) => (
        <motion.div
          key={event.id}
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: index * 0.1 }}
          className={clsx(
            'border-2 rounded-xl p-4 hover-lift group cursor-pointer',
            colorBorders[event.color]
          )}
        >
          <div className="flex items-start gap-3">
            {/* Time badge */}
            <div className="flex-shrink-0">
              <div
                className={clsx(
                  'w-2 h-2 rounded-full mt-2',
                  colorStyles[event.color]
                )}
              />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <time className="text-sm font-mono font-semibold text-gray-700">
                  {event.startTime} - {event.endTime}
                </time>
              </div>

              <h4 className="font-semibold text-gray-900 mb-1 group-hover:text-arcade-pink-600 transition-colors">
                {event.title}
              </h4>

              {event.location && (
                <div className="flex items-center gap-1.5 text-sm text-gray-600">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{event.location}</span>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      ))}

      {events.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <p className="text-sm">No events scheduled today</p>
          <p className="text-xs mt-1">Enjoy your free time! ✨</p>
        </div>
      )}
    </div>
  )
}
