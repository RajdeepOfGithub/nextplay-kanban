import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Task, Status, Priority } from '../types'
import { COLUMNS } from '../types'
import { X, Trash2, Calendar, Flag, Terminal } from 'lucide-react'

interface Props {
  task?: Task | null
  defaultStatus?: Status
  onSave: (data: { title: string; description?: string; priority?: Priority; due_date?: string; status?: Status }) => Promise<unknown>
  onDelete?: () => Promise<void>
  onClose: () => void
}

const priorities: { value: Priority; label: string }[] = [
  { value: 'low',    label: '.. LOW'  },
  { value: 'normal', label: '-- NORM' },
  { value: 'high',   label: '!! HIGH' },
]

const priorityColor: Record<Priority, string> = {
  low:    'var(--c-text2)',
  normal: 'var(--c-info)',
  high:   'var(--c-danger)',
}

export function TaskModal({ task, defaultStatus = 'todo', onSave, onDelete, onClose }: Props) {
  const [title, setTitle]       = useState(task?.title ?? '')
  const [description, setDesc]  = useState(task?.description ?? '')
  const [priority, setPriority] = useState<Priority>(task?.priority ?? 'normal')
  const [status, setStatus]     = useState<Status>(task?.status ?? defaultStatus)
  const [dueDate, setDueDate]   = useState(task?.due_date ?? '')
  const [saving, setSaving]     = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const titleRef = useRef<HTMLInputElement>(null)

  useEffect(() => { titleRef.current?.focus() }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim()) return
    setSaving(true); setError(null)
    try {
      await onSave({ title: title.trim(), description: description.trim() || undefined, priority, due_date: dueDate || undefined, status })
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unknown error')
    } finally { setSaving(false) }
  }

  const handleDelete = async () => {
    if (!onDelete) return
    setDeleting(true)
    try { await onDelete(); onClose() }
    catch (err: unknown) { setError(err instanceof Error ? err.message : 'Unknown error'); setDeleting(false) }
  }

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClick={e => { if (e.target === e.currentTarget) onClose() }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
      >
        {/* Backdrop */}
        <motion.div
          className="absolute inset-0"
          style={{ backgroundColor: 'rgba(0,0,0,0.65)' }}
          initial={{ backdropFilter: 'blur(0px)' }}
          animate={{ backdropFilter: 'blur(6px)' }}
        />

        {/* Modal */}
        <motion.div
          className="relative w-full max-w-lg rounded-sm overflow-hidden"
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.97 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          style={{
            backgroundColor: 'var(--c-bg-card)',
            border: '1px solid var(--c-border)',
            boxShadow: '0 0 0 1px var(--c-amber-low), 0 32px 80px rgba(0,0,0,0.5)',
          }}
        >
          {/* Top amber accent */}
          <div style={{ height: '1px', background: 'linear-gradient(to right, transparent, var(--c-amber), transparent)' }} />

          {/* Terminal title bar */}
          <div className="flex items-center justify-between px-4 py-2.5"
            style={{ borderBottom: '1px solid var(--c-border)', backgroundColor: 'var(--c-bg-input)' }}>
            <div className="flex items-center gap-2">
              <motion.div animate={{ opacity: [1, 0.4, 1] }} transition={{ repeat: Infinity, duration: 2 }}>
                <Terminal size={12} style={{ color: 'var(--c-amber)' }} />
              </motion.div>
              <span className="font-mono text-[10px] tracking-widest uppercase" style={{ color: 'var(--c-text2)' }}>
                {task ? '// edit_task' : '// new_task'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--c-border2)' }} />
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--c-border2)' }} />
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--c-amber-hi)' }} />
              </div>
              <motion.button
                onClick={onClose}
                whileHover={{ rotate: 90, scale: 1.1 }}
                transition={{ duration: 0.15 }}
                style={{ color: 'var(--c-text2)' }}
                className="opacity-60 hover:opacity-100 transition-opacity"
              >
                <X size={14} />
              </motion.button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="px-5 pb-5 pt-4 space-y-4">
            {/* Title */}
            <div className="flex items-center gap-2 pb-2" style={{ borderBottom: '1px solid var(--c-border)' }}>
              <motion.span
                className="font-mono text-sm shrink-0"
                style={{ color: 'var(--c-amber)' }}
                animate={{ opacity: [1, 0, 1] }}
                transition={{ repeat: Infinity, duration: 1.2 }}
              >
                &gt;_
              </motion.span>
              <input
                ref={titleRef}
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="task title..."
                required
                className="flex-1 bg-transparent text-base font-bold outline-none border-none"
                style={{ color: 'var(--c-text)', caretColor: 'var(--c-amber)' }}
              />
            </div>

            {/* Description */}
            <div className="rounded-sm p-3" style={{ backgroundColor: 'var(--c-bg-input)', border: '1px solid var(--c-border)' }}>
              <p className="font-mono text-[9px] tracking-widest mb-1.5" style={{ color: 'var(--c-text3)' }}>// DESCRIPTION</p>
              <textarea
                value={description}
                onChange={e => setDesc(e.target.value)}
                placeholder="add notes, context, or details..."
                rows={3}
                className="w-full bg-transparent text-xs outline-none resize-none font-mono leading-relaxed"
                style={{ color: 'var(--c-text2)', caretColor: 'var(--c-amber)' }}
              />
            </div>

            {/* Status + Due date */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="font-mono text-[9px] tracking-widest mb-1.5" style={{ color: 'var(--c-text3)' }}>// STATUS</p>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value as Status)}
                  className="w-full appearance-none rounded-sm px-3 py-2 text-[11px] font-mono outline-none cursor-pointer"
                  style={{ backgroundColor: 'var(--c-bg-input)', border: '1px solid var(--c-border)', color: 'var(--c-text)' }}
                >
                  {COLUMNS.map(col => (
                    <option key={col.id} value={col.id}>{col.title.toUpperCase()}</option>
                  ))}
                </select>
              </div>
              <div>
                <p className="font-mono text-[9px] tracking-widest mb-1.5" style={{ color: 'var(--c-text3)' }}>// DUE_DATE</p>
                <div className="relative flex items-center">
                  <Calendar size={11} className="absolute left-2.5" style={{ color: 'var(--c-text3)' }} />
                  <input
                    type="date"
                    value={dueDate}
                    onChange={e => setDueDate(e.target.value)}
                    className="w-full rounded-sm pl-8 pr-2 py-2 text-[11px] font-mono outline-none [color-scheme:dark]"
                    style={{ backgroundColor: 'var(--c-bg-input)', border: '1px solid var(--c-border)', color: 'var(--c-text)' }}
                  />
                </div>
              </div>
            </div>

            {/* Priority */}
            <div>
              <p className="font-mono text-[9px] tracking-widest mb-1.5" style={{ color: 'var(--c-text3)' }}>// PRIORITY</p>
              <div className="flex gap-2">
                {priorities.map(p => {
                  const active = priority === p.value
                  const col = priorityColor[p.value]
                  return (
                    <motion.button
                      key={p.value}
                      type="button"
                      onClick={() => setPriority(p.value)}
                      whileTap={{ scale: 0.95 }}
                      className="flex-1 flex items-center justify-center gap-1.5 px-2 py-2 rounded-sm font-mono text-[10px] font-semibold tracking-widest transition-colors"
                      style={{
                        border: `1px solid ${active ? `color-mix(in srgb, ${col} 40%, transparent)` : 'var(--c-border)'}`,
                        color: active ? col : 'var(--c-text2)',
                        backgroundColor: active ? `color-mix(in srgb, ${col} 10%, transparent)` : 'transparent',
                      }}
                    >
                      <Flag size={9} />
                      {p.label}
                    </motion.button>
                  )
                })}
              </div>
            </div>

            {/* Error */}
            <AnimatePresence>
              {error && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="font-mono text-[10px] rounded-sm px-3 py-2 tracking-wide"
                  style={{
                    color: 'var(--c-danger)',
                    backgroundColor: 'color-mix(in srgb, var(--c-danger) 8%, transparent)',
                    border: '1px solid color-mix(in srgb, var(--c-danger) 20%, transparent)',
                  }}
                >
                  ERR: {error}
                </motion.p>
              )}
            </AnimatePresence>

            {/* Actions */}
            <div className="flex items-center justify-between pt-2" style={{ borderTop: '1px solid var(--c-border)' }}>
              {task && onDelete ? (
                <motion.button
                  type="button" onClick={handleDelete} disabled={deleting}
                  whileHover={{ x: -2 }} whileTap={{ scale: 0.95 }}
                  className="flex items-center gap-1.5 font-mono text-[10px] tracking-widest transition-colors disabled:opacity-50"
                  style={{ color: 'var(--c-text3)' }}
                  onMouseEnter={e => (e.currentTarget.style.color = 'var(--c-danger)')}
                  onMouseLeave={e => (e.currentTarget.style.color = 'var(--c-text3)')}
                >
                  <Trash2 size={11} />
                  {deleting ? 'DELETING...' : 'DELETE'}
                </motion.button>
              ) : <span />}

              <div className="flex items-center gap-2">
                <motion.button
                  type="button" onClick={onClose}
                  whileTap={{ scale: 0.95 }}
                  className="px-3 py-1.5 font-mono text-[10px] tracking-widest rounded-sm border border-transparent transition-all"
                  style={{ color: 'var(--c-text2)' }}
                  onMouseEnter={e => { (e.currentTarget.style.borderColor = 'var(--c-border)'); (e.currentTarget.style.color = 'var(--c-text)') }}
                  onMouseLeave={e => { (e.currentTarget.style.borderColor = 'transparent'); (e.currentTarget.style.color = 'var(--c-text2)') }}
                >
                  CANCEL
                </motion.button>
                <motion.button
                  type="submit" disabled={saving || !title.trim()}
                  whileHover={{ scale: saving ? 1 : 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  className="px-4 py-1.5 font-mono text-[10px] font-semibold tracking-widest rounded-sm transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{
                    color: 'var(--c-amber)',
                    backgroundColor: 'var(--c-amber-low)',
                    border: '1px solid var(--c-amber-hi)',
                  }}
                >
                  {saving ? 'SAVING...' : task ? 'UPDATE' : 'CREATE'}
                </motion.button>
              </div>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
