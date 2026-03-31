import { motion } from 'framer-motion'
import { format } from 'date-fns'
import { Plus, Layers } from 'lucide-react'
import type { Status } from '../types'

interface Props {
  totalTasks: number
  onNewTask: (status: Status) => void
}

export function BoardBar({ totalTasks, onNewTask }: Props) {
  const now = new Date()

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: 0.1 }}
      className="flex items-center justify-between px-5 py-2.5"
      style={{ borderBottom: '1px solid var(--c-border)', backgroundColor: 'color-mix(in srgb, var(--c-bg-card) 60%, transparent)' }}
    >
      {/* Left: board name + meta */}
      <div className="flex items-center gap-3">
        <Layers size={14} style={{ color: 'var(--c-text2)' }} />
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold tracking-tight" style={{ color: 'var(--c-text)' }}>
            My Workspace
          </span>
          <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-sm"
            style={{ backgroundColor: 'var(--c-border)', color: 'var(--c-text2)' }}>
            {totalTasks} {totalTasks === 1 ? 'task' : 'tasks'}
          </span>
        </div>
        <span style={{ color: 'var(--c-border2)', fontSize: '10px' }}>·</span>
        <span className="font-mono text-[10px]" style={{ color: 'var(--c-text2)' }}>
          {format(now, 'EEE, MMM d yyyy')}
        </span>
      </div>

      {/* Right: quick add button */}
      <motion.button
        onClick={() => onNewTask('todo')}
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-sm font-mono text-[11px] font-semibold tracking-widest transition-colors"
        style={{
          color: 'var(--c-amber)',
          backgroundColor: 'var(--c-amber-low)',
          border: '1px solid var(--c-amber-hi)',
        }}
        onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--c-amber-med)')}
        onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'var(--c-amber-low)')}
      >
        <Plus size={12} />
        NEW TASK
      </motion.button>
    </motion.div>
  )
}
