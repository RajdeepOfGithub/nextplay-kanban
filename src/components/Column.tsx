import { useDroppable } from '@dnd-kit/core'
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { motion, AnimatePresence } from 'framer-motion'
import type { Task, Column as ColType, Label, TeamMember } from '../types'
import { TaskCard } from './TaskCard'
import { Plus } from 'lucide-react'

interface Props {
  column: ColType
  tasks: Task[]
  allTasksInColumn: number
  onAddTask: () => void
  onTaskClick: (task: Task) => void
  taskLabelsMap: Record<string, Label[]>
  taskAssigneesMap: Record<string, TeamMember[]>
}

const columnLabel: Record<string, string> = {
  todo:        '[ TODO ]',
  in_progress: '[ IN_PROGRESS ]',
  in_review:   '[ IN_REVIEW ]',
  done:        '[ DONE ]',
}

const columnAccent: Record<string, string> = {
  todo:        'var(--c-todo)',
  in_progress: 'var(--c-info)',
  in_review:   'var(--c-warn)',
  done:        'var(--c-success)',
}

const emptyArt: Record<string, string[]> = {
  todo:        ['╔══════╗', '║  ?   ║', '╚══════╝', 'NOTHING YET'],
  in_progress: ['╔══════╗', '║  ▶   ║', '╚══════╝', 'ALL CLEAR'],
  in_review:   ['╔══════╗', '║  ◎   ║', '╚══════╝', 'AWAITING'],
  done:        ['╔══════╗', '║  ✓   ║', '╚══════╝', 'GET GOING'],
}

// Mini SVG ring showing done%
function Ring({ pct, color }: { pct: number; color: string }) {
  const r = 7
  const circ = 2 * Math.PI * r
  const dash = (pct / 100) * circ

  return (
    <svg width="20" height="20" viewBox="0 0 20 20" style={{ transform: 'rotate(-90deg)' }}>
      <circle cx="10" cy="10" r={r} fill="none" stroke="var(--c-border)" strokeWidth="2" />
      <motion.circle
        cx="10" cy="10" r={r}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray={circ}
        initial={{ strokeDashoffset: circ }}
        animate={{ strokeDashoffset: circ - dash }}
        transition={{ duration: 0.8, ease: 'easeOut', delay: 0.3 }}
      />
    </svg>
  )
}

export function Column({ column, tasks, allTasksInColumn, onAddTask, onTaskClick, taskLabelsMap, taskAssigneesMap }: Props) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })
  const accent = columnAccent[column.id]
  const art = emptyArt[column.id]

  // progress ring: for 'done' column show 100% if any tasks, else show tasks/total across board
  const donePct = column.id === 'done' && allTasksInColumn > 0 ? 100
    : allTasksInColumn > 0 ? Math.round((tasks.filter(t => t.status === 'done').length / allTasksInColumn) * 100)
    : 0

  return (
    <div className="flex flex-col w-[300px] shrink-0">
      {/* Header */}
      <div
        className="flex items-center justify-between mb-3 px-1 pb-2.5 transition-colors duration-200"
        style={{ borderBottom: `1px solid ${isOver ? accent : 'var(--c-border)'}` }}
      >
        <div className="flex items-center gap-2">
          <motion.span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: accent }}
            animate={isOver ? { scale: [1, 1.6, 1], opacity: [1, 0.5, 1] } : { scale: 1 }}
            transition={{ repeat: isOver ? Infinity : 0, duration: 0.7 }}
          />
          <span className="font-mono text-[11px] font-bold tracking-widest" style={{ color: accent }}>
            {columnLabel[column.id]}
          </span>
          <motion.span
            key={tasks.length}
            initial={{ scale: 1.4, opacity: 0.4 }}
            animate={{ scale: 1, opacity: 1 }}
            className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded-sm"
            style={{ color: accent, backgroundColor: 'var(--c-bg-card)', border: '1px solid var(--c-border)' }}
          >
            {tasks.length}
          </motion.span>
        </div>

        <div className="flex items-center gap-2">
          {/* Progress ring */}
          {allTasksInColumn > 0 && (
            <Ring pct={donePct} color={accent} />
          )}
          <motion.button
            onClick={onAddTask}
            whileHover={{ scale: 1.15, rotate: 90 }}
            whileTap={{ scale: 0.9 }}
            transition={{ duration: 0.15 }}
            className="p-1 rounded-sm opacity-40 hover:opacity-100 transition-opacity"
            style={{ color: accent }}
            title="Add task"
          >
            <Plus size={14} />
          </motion.button>
        </div>
      </div>

      {/* Drop zone */}
      <motion.div
        ref={setNodeRef}
        animate={{
          backgroundColor: isOver
            ? `color-mix(in srgb, ${accent} 4%, var(--c-bg-card))`
            : 'transparent',
          borderColor: isOver
            ? `color-mix(in srgb, ${accent} 30%, transparent)`
            : 'transparent',
        }}
        transition={{ duration: 0.15 }}
        className="flex-1 flex flex-col gap-2.5 rounded-sm p-1.5 min-h-[300px] border"
      >
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          <AnimatePresence mode="popLayout">
            {tasks.map(task => (
              <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} columnAccent={accent}
                taskLabels={taskLabelsMap[task.id] ?? []} taskAssignees={taskAssigneesMap[task.id] ?? []} />
            ))}
          </AnimatePresence>
        </SortableContext>

        <AnimatePresence>
          {tasks.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center py-10 gap-1 rounded-sm select-none"
              style={{ border: `1px dashed var(--c-border)` }}
            >
              {art.slice(0, 3).map((line, i) => (
                <span key={i} className="font-mono text-[11px] leading-tight"
                  style={{ color: accent, opacity: 0.18 }}>{line}</span>
              ))}
              <span className="font-mono text-[9px] tracking-widest mt-1"
                style={{ color: accent, opacity: 0.25 }}>{art[3]}</span>
              <motion.button
                onClick={onAddTask}
                whileHover={{ opacity: 0.8 }}
                className="mt-3 font-mono text-[10px] font-semibold tracking-widest px-3 py-1.5 rounded-sm transition-all"
                style={{
                  color: accent,
                  opacity: 0.45,
                  border: `1px solid color-mix(in srgb, ${accent} 25%, transparent)`,
                }}
              >
                + INSERT TASK
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
