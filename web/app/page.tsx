import { Sparkles, Calendar, CheckCircle2, MessageSquare } from 'lucide-react'
import { TaskCard } from '@/components/TaskCard'
import { CalendarView } from '@/components/CalendarView'
import { QuickActions } from '@/components/QuickActions'
import { Header } from '@/components/Header'
import { EmptyState } from '@/components/EmptyState'
import { getTodaysTasks, getTodaysEvents } from '@/lib/org-parser'

export default async function DashboardPage() {
  // Fetch real data from org files
  const [tasks, events] = await Promise.all([
    getTodaysTasks().catch(() => []),
    getTodaysEvents().catch(() => []),
  ])
  const today = new Date()
  const formattedDate = today.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })

  return (
    <main className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <Header date={formattedDate} />

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="glass-pink rounded-2xl p-6 hover-lift group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-arcade-pink-600 text-sm font-medium mb-1">
                  Tasks Today
                </p>
                <p className="text-3xl font-bold text-arcade-pink-900">
                  {tasks.length}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-arcade-pink-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                <CheckCircle2 className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="glass-purple rounded-2xl p-6 hover-lift group">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-arcade-purple-600 text-sm font-medium mb-1">
                  Meetings
                </p>
                <p className="text-3xl font-bold text-arcade-purple-900">
                  {events.length}
                </p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-arcade-purple-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Calendar className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>

          <div className="glass rounded-2xl p-6 hover-lift group bg-gradient-arcade-soft">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-arcade-red-600 text-sm font-medium mb-1">
                  Slack Messages
                </p>
                <p className="text-3xl font-bold text-arcade-red-900">
                  0
                </p>
                <p className="text-xs text-gray-500 mt-1">Coming soon</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-arcade-red-500 flex items-center justify-center group-hover:scale-110 transition-transform">
                <MessageSquare className="w-6 h-6 text-white" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Tasks Column */}
          <div className="lg:col-span-2 space-y-6">
            {tasks.length === 0 && events.length === 0 ? (
              <EmptyState />
            ) : (
              <section>
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 rounded-xl bg-gradient-arcade flex items-center justify-center">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    Today's Tasks
                  </h2>
                </div>

                <div className="space-y-3">
                  {tasks.length > 0 ? (
                    tasks.map(task => <TaskCard key={task.id} task={task} />)
                  ) : (
                    <div className="glass rounded-2xl p-8 text-center">
                      <p className="text-gray-600 mb-2">No tasks scheduled for today</p>
                      <p className="text-sm text-gray-500">
                        Run "Sync All" to fetch your latest tasks from GitHub and Linear
                      </p>
                    </div>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <QuickActions />

            {/* Calendar */}
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-lg bg-arcade-purple-500 flex items-center justify-center">
                  <Calendar className="w-4 h-4 text-white" />
                </div>
                <h2 className="text-xl font-bold text-gray-900">Calendar</h2>
              </div>
              <CalendarView events={events} />
            </section>
          </div>
        </div>
      </div>
    </main>
  )
}
