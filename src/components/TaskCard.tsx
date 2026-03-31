import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { motion } from 'framer-motion'
import type { Task, Label, TeamMember } from '../types'
import { format, isPast, isToday, isTomorrow, parseISO } from 'date-fns'
import { Calendar, AlertCircle, GripVertical } from 'lucide-react'
import { MemberAvatar } from './TaskDetailPanel'

interface Props {
  task: Task
  onClick: () => void
  columnAccent?: string
  taskLabels?: Label[]
  taskAssignees?: TeamMember[]
}

const priorityConfig = {
  low:    { label: '.. LOW',  cssColor: 'var(--c-text2)',  cssBorder: 'var(--c-border)' },
  normal: { label: '-- NORM', cssColor: 'var(--c-info)',   cssBorder: 'color-mix(in srgb, var(--c-info) 30%, transparent)' },
  high:   { label: '!! HIGH', cssColor: 'var(--c-danger)', cssBorder: 'color-mix(in srgb, var(--c-danger) 30%, transparent)' },
}

const statusLeftBorder: Record<string, string> = {
  todo:        'var(--c-todo)',
  in_progress: 'var(--c-info)',
  in_review:   'var(--c-warn)',
  done:        'var(--c-success)',
}

function getDueDateInfo(due: string | null) {
  if (!due) return null
  const date = parseISO(due)
  if (isPast(date) && !isToday(date)) return { label: 'OVERDUE', color: 'var(--c-danger)', border: 'color-mix(in srgb, var(--c-danger) 25%, transparent)', icon: true }
  if (isToday(date))    return { label: 'TODAY',  color: 'var(--c-warn)',  border: 'color-mix(in srgb, var(--c-warn) 25%, transparent)',  icon: true }
  if (isTomorrow(date)) return { label: 'TMR',    color: 'var(--c-warn)',  border: 'color-mix(in srgb, var(--c-warn) 20%, transparent)',  icon: false }
  return { label: format(date, 'MMM d').toUpperCase(), color: 'var(--c-text2)', border: 'var(--c-border)', icon: false }
}

export function TaskCard({ task, onClick, columnAccent, taskLabels = [], taskAssignees = [] }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: task.id })
  const priority = priorityConfig[task.priority]
  const dueInfo = getDueDateInfo(task.due_date)
  const leftBorderColor = statusLeftBorder[task.status] ?? 'var(--c-border)'
  const glowColor = columnAccent ?? leftBorderColor

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10, scale: 0.97 }}
      animate={{ opacity: isDragging ? 0.2 : 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95, y: -5 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition: transition ?? undefined }}
      whileHover={{
        y: -2,
        boxShadow: `0 6px 28px color-mix(in srgb, ${glowColor} 20%, transparent), 0 1px 4px rgba(0,0,0,0.4)`,
      }}
    >
      <div
        className="bracket-card group cursor-pointer transition-colors duration-150 rounded-sm p-3 relative"
        onClick={onClick}
        style={{
          backgroundColor: 'var(--c-bg-card)',
          border: '1px solid var(--c-border)',
          borderLeft: `2px solid color-mix(in srgb, ${leftBorderColor} 70%, transparent)`,
        }}
        onMouseEnter={e => {
          const el = e.currentTarget as HTMLElement
          el.style.backgroundColor = 'var(--c-bg-hover)'
          el.style.borderColor = 'var(--c-border2)'
        }}
        onMouseLeave={e => {
          const el = e.currentTarget as HTMLElement
          el.style.backgroundColor = 'var(--c-bg-card)'
          el.style.borderColor = 'var(--c-border)'
        }}
      >
        {/* Drag handle */}
        <div
          {...attributes} {...listeners}
          className="absolute top-2.5 right-2 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing"
          style={{ color: 'var(--c-border2)' }}
          onClick={e => e.stopPropagation()}
        >
          <GripVertical size={13} />
        </div>

        {/* Priority + due date */}
        <div className="flex items-center justify-between mb-2 pr-4">
          <span className="font-mono text-[9px] font-semibold tracking-widest border rounded-sm px-1.5 py-0.5"
            style={{ color: priority.cssColor, borderColor: priority.cssBorder }}>
            {priority.label}
          </span>
          {dueInfo && (
            <div className="inline-flex items-center gap-1 font-mono text-[9px] font-semibold px-1.5 py-0.5 border rounded-sm tracking-widest"
              style={{ color: dueInfo.color, borderColor: dueInfo.border, backgroundColor: `color-mix(in srgb, ${dueInfo.color} 5%, transparent)` }}>
              {dueInfo.icon ? <AlertCircle size={9} /> : <Calendar size={9} />}
              {dueInfo.label}
            </div>
          )}
        </div>

        {/* Title */}
        <p className="text-[13px] font-semibold leading-snug mb-2 pr-2 line-clamp-2" style={{ color: 'var(--c-text)' }}>
          {task.title}
        </p>

        {/* Description */}
        {task.description && (
          <p className="font-mono text-[11px] font-medium line-clamp-1 mb-2 leading-relaxed" style={{ color: 'var(--c-text2)' }}>
            // {task.description}
          </p>
        )}

        {/* Labels */}
        {taskLabels.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-2">
            {taskLabels.slice(0, 3).map(l => (
              <span key={l.id} className="font-mono text-[9px] font-semibold px-1.5 py-0.5 rounded-sm"
                style={{ backgroundColor: `${l.color}18`, border: `1px solid ${l.color}45`, color: l.color }}>
                {l.name}
              </span>
            ))}
            {taskLabels.length > 3 && (
              <span className="font-mono text-[9px] px-1.5 py-0.5 rounded-sm" style={{ color: 'var(--c-text2)', border: '1px solid var(--c-border)' }}>
                +{taskLabels.length - 3}
              </span>
            )}
          </div>
        )}

        {/* Assignee avatars */}
        {taskAssignees.length > 0 && (
          <div className="flex items-center gap-1 mt-1">
            {taskAssignees.slice(0, 4).map((m, i) => (
              <div key={m.id} style={{ marginLeft: i > 0 ? '-6px' : 0, zIndex: 10 - i, position: 'relative' }}>
                <MemberAvatar member={m} size={20} />
              </div>
            ))}
            {taskAssignees.length > 4 && (
              <span className="font-mono text-[9px] ml-1" style={{ color: 'var(--c-text2)' }}>
                +{taskAssignees.length - 4}
              </span>
            )}
          </div>
        )}
      </div>
    </motion.div>
  )
}

export function TaskCardOverlay({ task }: { task: Task }) {
  const priority = priorityConfig[task.priority]
  const dueInfo = getDueDateInfo(task.due_date)
  const leftBorderColor = statusLeftBorder[task.status] ?? 'var(--c-border)'

  return (
    <div className="rounded-sm p-3 w-64"
      style={{
        backgroundColor: 'var(--c-bg-hover)',
        border: `1px solid var(--c-amber-hi)`,
        borderLeft: `2px solid color-mix(in srgb, ${leftBorderColor} 80%, transparent)`,
        boxShadow: '0 0 0 1px var(--c-amber-low), 0 20px 60px rgba(0,0,0,0.5)',
        transform: 'rotate(1.5deg) scale(1.03)',
      }}>
      <div className="flex items-center justify-between mb-2">
        <span className="font-mono text-[9px] font-semibold tracking-widest border rounded-sm px-1.5 py-0.5"
          style={{ color: priority.cssColor, borderColor: priority.cssBorder }}>
          {priority.label}
        </span>
        {dueInfo && (
          <div className="inline-flex items-center gap-1 font-mono text-[9px] font-semibold px-1.5 py-0.5 border rounded-sm tracking-widest"
            style={{ color: dueInfo.color, borderColor: dueInfo.border }}>
            {dueInfo.icon ? <AlertCircle size={9} /> : <Calendar size={9} />}
            {dueInfo.label}
          </div>
        )}
      </div>
      <p className="text-[13px] font-semibold leading-snug pr-2 line-clamp-2" style={{ color: 'var(--c-text)' }}>{task.title}</p>
      {task.description && (
        <p className="font-mono text-[11px] line-clamp-1 mt-1" style={{ color: 'var(--c-text2)' }}>// {task.description}</p>
      )}
    </div>
  )
}
