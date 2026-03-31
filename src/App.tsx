import { useAuth } from './hooks/useAuth'
import { useTasks } from './hooks/useTasks'
import { useTheme } from './hooks/useTheme'
import { useLabels } from './hooks/useLabels'
import { useTeamMembers } from './hooks/useTeamMembers'
import { Board } from './components/Board'
import { LayoutDashboard } from 'lucide-react'
import './index.css'

function App() {
  const { theme, toggle } = useTheme()
  const { user, loading: authLoading } = useAuth()
  const { tasks, loading: tasksLoading, error, createTask, updateTask, deleteTask, moveTask } = useTasks(user?.id)
  const labelsData = useLabels(user?.id)
  const membersData = useTeamMembers(user?.id)

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: 'var(--c-bg)' }}>
        <div className="flex flex-col items-center gap-5">
          <div className="relative w-12 h-12 flex items-center justify-center rounded-sm"
            style={{ border: '1px solid var(--c-amber-hi)', backgroundColor: 'var(--c-amber-low)' }}>
            <LayoutDashboard size={20} style={{ color: 'var(--c-amber)' }} />
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full animate-pulse"
              style={{ backgroundColor: 'var(--c-amber)' }} />
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="flex gap-1">
              {[0, 1, 2].map(i => (
                <span key={i} className="w-1.5 h-1.5 rounded-full animate-bounce"
                  style={{ backgroundColor: 'var(--c-amber)', opacity: 0.6, animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
            <p className="font-mono text-[10px] tracking-widest" style={{ color: 'var(--c-text3)' }}>
              INITIALIZING SESSION...
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <Board
      tasks={tasks}
      loading={tasksLoading}
      error={error}
      theme={theme}
      onToggleTheme={toggle}
      userId={user?.id ?? ''}
      labelsData={labelsData}
      membersData={membersData}
      onCreate={(data) => createTask(data)}
      onUpdate={(id, data) => updateTask(id, data).then(() => {})}
      onDelete={(id) => deleteTask(id)}
      onMove={(id, status) => moveTask(id, status)}
    />
  )
}

export default App
