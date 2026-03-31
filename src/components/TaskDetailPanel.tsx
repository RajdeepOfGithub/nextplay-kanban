import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { formatDistanceToNow, format, parseISO } from 'date-fns'
import {
  X, Trash2, Calendar, Tag, Users, MessageSquare,
  Activity, Send, Plus, Check, ChevronDown,
} from 'lucide-react'
import type { Task, Status, Priority, Label, TeamMember, Comment, ActivityEntry } from '../types'
import { COLUMNS, LABEL_COLORS } from '../types'

interface Props {
  task: Task
  labels: Label[]
  members: TeamMember[]
  onSave: (id: string, data: Partial<Task>) => Promise<unknown>
  onDelete: (id: string) => Promise<void>
  onClose: () => void
  userId: string
  // label helpers
  getTaskLabels: (id: string) => Promise<Label[]>
  setTaskLabels: (id: string, ids: string[]) => Promise<void>
  createLabel: (name: string, color: string) => Promise<Label | undefined>
  // member helpers
  getTaskAssignees: (id: string) => Promise<TeamMember[]>
  setTaskAssignees: (id: string, ids: string[]) => Promise<void>
  createMember: (name: string, color: string) => Promise<TeamMember | undefined>
  // comment helpers
  comments: Comment[]
  addComment: (taskId: string, content: string, userId: string) => Promise<Comment>
  deleteComment: (id: string) => Promise<void>
  // activity
  log: ActivityEntry[]
}

const statusLabel: Record<Status, string> = {
  todo: 'TO DO', in_progress: 'IN PROGRESS', in_review: 'IN REVIEW', done: 'DONE',
}
const statusColor: Record<Status, string> = {
  todo: 'var(--c-todo)', in_progress: 'var(--c-info)', in_review: 'var(--c-warn)', done: 'var(--c-success)',
}
const priorityColor: Record<Priority, string> = {
  low: 'var(--c-text2)', normal: 'var(--c-info)', high: 'var(--c-danger)',
}

function activityText(entry: ActivityEntry) {
  switch (entry.action) {
    case 'created': return 'Task created'
    case 'status_changed': return `Moved from ${statusLabel[entry.from_value as Status] ?? entry.from_value} → ${statusLabel[entry.to_value as Status] ?? entry.to_value}`
    case 'priority_changed': return `Priority changed to ${entry.to_value}`
    case 'title_changed': return `Title updated`
    case 'due_date_changed': return `Due date set to ${entry.to_value === 'none' ? 'none' : entry.to_value}`
    case 'labels_changed': return `Labels updated`
    case 'assignees_changed': return `Assignees updated`
    default: return entry.action
  }
}

export function TaskDetailPanel({
  task, labels, members, onSave, onDelete, onClose, userId,
  getTaskLabels, setTaskLabels, createLabel,
  getTaskAssignees, setTaskAssignees, createMember,
  comments, addComment, deleteComment, log,
}: Props) {
  const [title, setTitle] = useState(task.title)
  const [description, setDescription] = useState(task.description ?? '')
  const [status, setStatus] = useState<Status>(task.status)
  const [priority, setPriority] = useState<Priority>(task.priority)
  const [dueDate, setDueDate] = useState(task.due_date ?? '')
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // labels
  const [taskLabelIds, setTaskLabelIds] = useState<string[]>([])
  const [showLabelPicker, setShowLabelPicker] = useState(false)
  const [newLabelName, setNewLabelName] = useState('')
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[6])
  const [creatingLabel, setCreatingLabel] = useState(false)

  // members
  const [taskMemberIds, setTaskMemberIds] = useState<string[]>([])
  const [showMemberPicker, setShowMemberPicker] = useState(false)
  const [newMemberName, setNewMemberName] = useState('')
  const [newMemberColor, setNewMemberColor] = useState(LABEL_COLORS[0])
  const [creatingMember, setCreatingMember] = useState(false)

  // comments
  const [commentText, setCommentText] = useState('')
  const [sendingComment, setSendingComment] = useState(false)
  const commentsEndRef = useRef<HTMLDivElement>(null)

  // active tab
  const [tab, setTab] = useState<'comments' | 'activity'>('activity')

  useEffect(() => {
    getTaskLabels(task.id).then(ls => setTaskLabelIds(ls.map(l => l.id)))
    getTaskAssignees(task.id).then(ms => setTaskMemberIds(ms.map(m => m.id)))
  }, [task.id])

  useEffect(() => {
    commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [comments])

  const handleSave = async () => {
    setSaving(true)
    try {
      await onSave(task.id, { title, description: description || undefined, status, priority, due_date: dueDate || undefined })
      await setTaskLabels(task.id, taskLabelIds)
      await setTaskAssignees(task.id, taskMemberIds)
    } finally { setSaving(false) }
  }

  const toggleLabel = (id: string) =>
    setTaskLabelIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const toggleMember = (id: string) =>
    setTaskMemberIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const handleCreateLabel = async () => {
    if (!newLabelName.trim()) return
    setCreatingLabel(true)
    try {
      const l = await createLabel(newLabelName.trim(), newLabelColor)
      if (l) setTaskLabelIds(prev => [...prev, l.id])
      setNewLabelName('')
    } finally { setCreatingLabel(false) }
  }

  const handleCreateMember = async () => {
    if (!newMemberName.trim()) return
    setCreatingMember(true)
    try {
      const m = await createMember(newMemberName.trim(), newMemberColor)
      if (m) setTaskMemberIds(prev => [...prev, m.id])
      setNewMemberName('')
    } finally { setCreatingMember(false) }
  }

  const handleSendComment = async () => {
    if (!commentText.trim()) return
    setSendingComment(true)
    try {
      await addComment(task.id, commentText.trim(), userId)
      setCommentText('')
    } finally { setSendingComment(false) }
  }

  const handleDelete = async () => {
    setDeleting(true)
    try { await onDelete(task.id); onClose() }
    finally { setDeleting(false) }
  }

  const selectedLabels = labels.filter(l => taskLabelIds.includes(l.id))
  const selectedMembers = members.filter(m => taskMemberIds.includes(m.id))

  return (
    <div className="fixed inset-0 z-50 flex" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      {/* Backdrop */}
      <motion.div
        className="absolute inset-0"
        style={{ backgroundColor: 'rgba(0,0,0,0.6)' }}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      />

      {/* Panel */}
      <motion.div
        className="absolute right-0 top-0 bottom-0 flex flex-col overflow-hidden"
        style={{
          width: 'min(580px, 100vw)',
          backgroundColor: 'var(--c-bg-card)',
          borderLeft: '1px solid var(--c-border)',
          boxShadow: '-20px 0 60px rgba(0,0,0,0.5)',
        }}
        initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 280 }}
      >
        {/* Top bar */}
        <div className="flex items-center justify-between px-5 py-3 shrink-0"
          style={{ borderBottom: '1px solid var(--c-border)', backgroundColor: 'var(--c-bg-input)' }}>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[9px] tracking-widest px-1.5 py-0.5 rounded-sm"
              style={{ color: statusColor[status], border: `1px solid color-mix(in srgb, ${statusColor[status]} 30%, transparent)`, backgroundColor: `color-mix(in srgb, ${statusColor[status]} 8%, transparent)` }}>
              {statusLabel[status]}
            </span>
            <span className="font-mono text-[9px] tracking-widest" style={{ color: 'var(--c-text2)' }}>
              // TASK DETAIL
            </span>
          </div>
          <div className="flex items-center gap-2">
            <motion.button onClick={handleDelete} disabled={deleting} whileTap={{ scale: 0.9 }}
              className="p-1.5 rounded-sm transition-colors opacity-40 hover:opacity-100"
              style={{ color: 'var(--c-danger)' }}>
              <Trash2 size={14} />
            </motion.button>
            <motion.button onClick={onClose} whileHover={{ rotate: 90 }} transition={{ duration: 0.15 }}
              className="p-1.5 rounded-sm transition-colors opacity-60 hover:opacity-100"
              style={{ color: 'var(--c-text2)' }}>
              <X size={14} />
            </motion.button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-5 space-y-5">

            {/* Title */}
            <textarea
              value={title}
              onChange={e => setTitle(e.target.value)}
              rows={2}
              className="w-full bg-transparent text-xl font-bold leading-snug outline-none resize-none"
              style={{ color: 'var(--c-text)', caretColor: 'var(--c-amber)' }}
            />

            {/* Description */}
            <div className="rounded-sm p-3" style={{ backgroundColor: 'var(--c-bg-input)', border: '1px solid var(--c-border)' }}>
              <p className="font-mono text-[9px] tracking-widest mb-1.5" style={{ color: 'var(--c-text3)' }}>// DESCRIPTION</p>
              <textarea
                value={description}
                onChange={e => setDescription(e.target.value)}
                placeholder="Add details, context, or notes..."
                rows={3}
                className="w-full bg-transparent text-[13px] outline-none resize-none leading-relaxed"
                style={{ color: 'var(--c-text2)', caretColor: 'var(--c-amber)' }}
              />
            </div>

            {/* Properties grid */}
            <div className="grid grid-cols-3 gap-3">
              {/* Status */}
              <PropertyBlock label="STATUS">
                <div className="relative">
                  <select value={status} onChange={e => setStatus(e.target.value as Status)}
                    className="w-full appearance-none rounded-sm px-2 py-1.5 text-[11px] font-mono font-semibold outline-none cursor-pointer"
                    style={{ backgroundColor: 'var(--c-bg-input)', border: `1px solid color-mix(in srgb, ${statusColor[status]} 30%, transparent)`, color: statusColor[status] }}>
                    {COLUMNS.map(c => <option key={c.id} value={c.id}>{c.title.toUpperCase()}</option>)}
                  </select>
                  <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: statusColor[status] }} />
                </div>
              </PropertyBlock>

              {/* Priority */}
              <PropertyBlock label="PRIORITY">
                <div className="relative">
                  <select value={priority} onChange={e => setPriority(e.target.value as Priority)}
                    className="w-full appearance-none rounded-sm px-2 py-1.5 text-[11px] font-mono font-semibold outline-none cursor-pointer"
                    style={{ backgroundColor: 'var(--c-bg-input)', border: `1px solid color-mix(in srgb, ${priorityColor[priority]} 30%, transparent)`, color: priorityColor[priority] }}>
                    <option value="low">.. LOW</option>
                    <option value="normal">-- NORM</option>
                    <option value="high">!! HIGH</option>
                  </select>
                  <ChevronDown size={10} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: priorityColor[priority] }} />
                </div>
              </PropertyBlock>

              {/* Due date */}
              <PropertyBlock label="DUE DATE">
                <div className="relative flex items-center">
                  <Calendar size={10} className="absolute left-2" style={{ color: 'var(--c-text3)' }} />
                  <input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)}
                    className="w-full rounded-sm pl-6 pr-2 py-1.5 text-[11px] font-mono outline-none [color-scheme:dark]"
                    style={{ backgroundColor: 'var(--c-bg-input)', border: '1px solid var(--c-border)', color: 'var(--c-text)' }} />
                </div>
              </PropertyBlock>
            </div>

            {/* Labels */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Tag size={12} style={{ color: 'var(--c-text2)' }} />
                <span className="font-mono text-[9px] tracking-widest font-semibold" style={{ color: 'var(--c-text2)' }}>LABELS</span>
              </div>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {selectedLabels.map(l => (
                  <motion.span key={l.id} layout initial={{ scale: 0.8 }} animate={{ scale: 1 }}
                    className="flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-0.5 rounded-sm cursor-pointer"
                    style={{ backgroundColor: `${l.color}18`, border: `1px solid ${l.color}50`, color: l.color }}
                    onClick={() => toggleLabel(l.id)}>
                    <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: l.color }} />
                    {l.name}
                    <X size={8} />
                  </motion.span>
                ))}
                <button onClick={() => setShowLabelPicker(v => !v)}
                  className="flex items-center gap-1 font-mono text-[10px] px-2 py-0.5 rounded-sm transition-colors"
                  style={{ border: '1px dashed var(--c-border)', color: 'var(--c-text2)' }}>
                  <Plus size={9} /> Add label
                </button>
              </div>
              <AnimatePresence>
                {showLabelPicker && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    className="rounded-sm p-3 space-y-2" style={{ backgroundColor: 'var(--c-bg-input)', border: '1px solid var(--c-border)' }}>
                    <div className="flex flex-wrap gap-1.5">
                      {labels.map(l => (
                        <button key={l.id} onClick={() => toggleLabel(l.id)}
                          className="flex items-center gap-1 font-mono text-[10px] font-semibold px-2 py-0.5 rounded-sm transition-all"
                          style={{
                            backgroundColor: taskLabelIds.includes(l.id) ? `${l.color}20` : 'transparent',
                            border: `1px solid ${taskLabelIds.includes(l.id) ? l.color : 'var(--c-border)'}`,
                            color: taskLabelIds.includes(l.id) ? l.color : 'var(--c-text2)',
                          }}>
                          {taskLabelIds.includes(l.id) && <Check size={9} />}
                          {l.name}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 pt-1" style={{ borderTop: '1px solid var(--c-border)' }}>
                      <div className="flex gap-1">
                        {LABEL_COLORS.map(c => (
                          <button key={c} onClick={() => setNewLabelColor(c)}
                            className="w-4 h-4 rounded-sm transition-transform hover:scale-110"
                            style={{ backgroundColor: c, outline: newLabelColor === c ? `2px solid white` : 'none', outlineOffset: '1px' }} />
                        ))}
                      </div>
                      <input value={newLabelName} onChange={e => setNewLabelName(e.target.value)}
                        placeholder="Label name..." onKeyDown={e => e.key === 'Enter' && handleCreateLabel()}
                        className="flex-1 bg-transparent text-[11px] font-mono outline-none"
                        style={{ color: 'var(--c-text)', borderBottom: '1px solid var(--c-border)' }} />
                      <button onClick={handleCreateLabel} disabled={creatingLabel || !newLabelName.trim()}
                        className="font-mono text-[9px] font-semibold px-2 py-1 rounded-sm disabled:opacity-30"
                        style={{ color: 'var(--c-amber)', border: '1px solid var(--c-amber-hi)', backgroundColor: 'var(--c-amber-low)' }}>
                        {creatingLabel ? '...' : 'CREATE'}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Assignees */}
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Users size={12} style={{ color: 'var(--c-text2)' }} />
                <span className="font-mono text-[9px] tracking-widest font-semibold" style={{ color: 'var(--c-text2)' }}>ASSIGNEES</span>
              </div>
              <div className="flex flex-wrap gap-2 mb-2">
                {selectedMembers.map(m => (
                  <motion.div key={m.id} layout initial={{ scale: 0.8 }} animate={{ scale: 1 }}
                    className="flex items-center gap-1.5 px-2 py-1 rounded-sm cursor-pointer"
                    style={{ backgroundColor: `${m.color}15`, border: `1px solid ${m.color}40` }}
                    onClick={() => toggleMember(m.id)}>
                    <MemberAvatar member={m} size={18} />
                    <span className="text-[11px] font-semibold" style={{ color: m.color }}>{m.name}</span>
                    <X size={9} style={{ color: m.color }} />
                  </motion.div>
                ))}
                <button onClick={() => setShowMemberPicker(v => !v)}
                  className="flex items-center gap-1 font-mono text-[10px] px-2 py-1 rounded-sm transition-colors"
                  style={{ border: '1px dashed var(--c-border)', color: 'var(--c-text2)' }}>
                  <Plus size={9} /> Assign
                </button>
              </div>
              <AnimatePresence>
                {showMemberPicker && (
                  <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                    className="rounded-sm p-3 space-y-2" style={{ backgroundColor: 'var(--c-bg-input)', border: '1px solid var(--c-border)' }}>
                    <div className="flex flex-wrap gap-2">
                      {members.map(m => (
                        <button key={m.id} onClick={() => toggleMember(m.id)}
                          className="flex items-center gap-1.5 px-2 py-1 rounded-sm transition-all"
                          style={{
                            backgroundColor: taskMemberIds.includes(m.id) ? `${m.color}18` : 'transparent',
                            border: `1px solid ${taskMemberIds.includes(m.id) ? m.color : 'var(--c-border)'}`,
                          }}>
                          <MemberAvatar member={m} size={16} />
                          <span className="text-[11px] font-semibold" style={{ color: taskMemberIds.includes(m.id) ? m.color : 'var(--c-text2)' }}>{m.name}</span>
                          {taskMemberIds.includes(m.id) && <Check size={9} style={{ color: m.color }} />}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center gap-2 pt-1" style={{ borderTop: '1px solid var(--c-border)' }}>
                      <div className="flex gap-1">
                        {LABEL_COLORS.slice(0, 6).map(c => (
                          <button key={c} onClick={() => setNewMemberColor(c)}
                            className="w-4 h-4 rounded-full transition-transform hover:scale-110"
                            style={{ backgroundColor: c, outline: newMemberColor === c ? `2px solid white` : 'none', outlineOffset: '1px' }} />
                        ))}
                      </div>
                      <input value={newMemberName} onChange={e => setNewMemberName(e.target.value)}
                        placeholder="Member name..." onKeyDown={e => e.key === 'Enter' && handleCreateMember()}
                        className="flex-1 bg-transparent text-[11px] font-mono outline-none"
                        style={{ color: 'var(--c-text)', borderBottom: '1px solid var(--c-border)' }} />
                      <button onClick={handleCreateMember} disabled={creatingMember || !newMemberName.trim()}
                        className="font-mono text-[9px] font-semibold px-2 py-1 rounded-sm disabled:opacity-30"
                        style={{ color: 'var(--c-amber)', border: '1px solid var(--c-amber-hi)', backgroundColor: 'var(--c-amber-low)' }}>
                        {creatingMember ? '...' : 'ADD'}
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Divider */}
            <div style={{ height: '1px', backgroundColor: 'var(--c-border)' }} />

            {/* Tabs */}
            <div className="flex gap-1">
              {(['activity', 'comments'] as const).map(t => (
                <button key={t} onClick={() => setTab(t)}
                  className="flex items-center gap-1.5 px-3 py-1.5 font-mono text-[10px] font-semibold tracking-widest rounded-sm transition-all"
                  style={{
                    color: tab === t ? 'var(--c-amber)' : 'var(--c-text2)',
                    backgroundColor: tab === t ? 'var(--c-amber-low)' : 'transparent',
                    border: `1px solid ${tab === t ? 'var(--c-amber-hi)' : 'transparent'}`,
                  }}>
                  {t === 'activity' ? <Activity size={11} /> : <MessageSquare size={11} />}
                  {t.toUpperCase()}
                  {t === 'comments' && comments.length > 0 && (
                    <span className="text-[9px] px-1 rounded-sm" style={{ backgroundColor: 'var(--c-border)', color: 'var(--c-text2)' }}>
                      {comments.length}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Activity Log */}
            <AnimatePresence mode="wait">
              {tab === 'activity' && (
                <motion.div key="activity" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-2">
                  {log.length === 0 ? (
                    <p className="font-mono text-[10px] text-center py-4" style={{ color: 'var(--c-text3)' }}>NO ACTIVITY YET</p>
                  ) : log.map(entry => (
                    <div key={entry.id} className="flex items-start gap-2.5">
                      <div className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0" style={{ backgroundColor: 'var(--c-border2)' }} />
                      <div>
                        <p className="text-[12px] font-medium" style={{ color: 'var(--c-text)' }}>{activityText(entry)}</p>
                        <p className="font-mono text-[9px] mt-0.5" style={{ color: 'var(--c-text3)' }}>
                          {formatDistanceToNow(parseISO(entry.created_at), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  ))}
                </motion.div>
              )}

              {/* Comments */}
              {tab === 'comments' && (
                <motion.div key="comments" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-3">
                  {comments.length === 0 && (
                    <p className="font-mono text-[10px] text-center py-4" style={{ color: 'var(--c-text3)' }}>NO COMMENTS YET</p>
                  )}
                  {comments.map(c => (
                    <motion.div key={c.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                      className="group rounded-sm p-3" style={{ backgroundColor: 'var(--c-bg-input)', border: '1px solid var(--c-border)' }}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="font-mono text-[9px]" style={{ color: 'var(--c-text2)' }}>
                          {format(parseISO(c.created_at), 'MMM d, HH:mm')}
                        </span>
                        <button onClick={() => deleteComment(c.id)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                          style={{ color: 'var(--c-danger)' }}>
                          <X size={11} />
                        </button>
                      </div>
                      <p className="text-[13px] leading-relaxed" style={{ color: 'var(--c-text)' }}>{c.content}</p>
                    </motion.div>
                  ))}
                  <div ref={commentsEndRef} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Comment input — always visible at bottom */}
        {tab === 'comments' && (
          <div className="shrink-0 p-4" style={{ borderTop: '1px solid var(--c-border)', backgroundColor: 'var(--c-bg-input)' }}>
            <div className="flex items-end gap-2">
              <textarea
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                rows={2}
                onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSendComment() }}
                className="flex-1 rounded-sm px-3 py-2 text-[12px] outline-none resize-none"
                style={{ backgroundColor: 'var(--c-bg-card)', border: '1px solid var(--c-border)', color: 'var(--c-text)' }}
              />
              <motion.button onClick={handleSendComment} disabled={sendingComment || !commentText.trim()}
                whileTap={{ scale: 0.9 }} whileHover={{ scale: 1.05 }}
                className="p-2.5 rounded-sm disabled:opacity-30"
                style={{ backgroundColor: 'var(--c-amber-low)', border: '1px solid var(--c-amber-hi)', color: 'var(--c-amber)' }}>
                <Send size={14} />
              </motion.button>
            </div>
            <p className="font-mono text-[9px] mt-1.5" style={{ color: 'var(--c-text3)' }}>⌘↵ to send</p>
          </div>
        )}

        {/* Save footer */}
        <div className="shrink-0 flex items-center justify-between px-5 py-3"
          style={{ borderTop: '1px solid var(--c-border)', backgroundColor: 'var(--c-bg-input)' }}>
          <span className="font-mono text-[9px]" style={{ color: 'var(--c-text3)' }}>
            Created {formatDistanceToNow(parseISO(task.created_at), { addSuffix: true })}
          </span>
          <motion.button onClick={handleSave} disabled={saving}
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            className="px-4 py-1.5 font-mono text-[10px] font-bold tracking-widest rounded-sm disabled:opacity-40"
            style={{ color: 'var(--c-amber)', backgroundColor: 'var(--c-amber-low)', border: '1px solid var(--c-amber-hi)' }}>
            {saving ? 'SAVING...' : 'SAVE CHANGES'}
          </motion.button>
        </div>
      </motion.div>
    </div>
  )
}

function PropertyBlock({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-mono text-[9px] tracking-widest mb-1" style={{ color: 'var(--c-text3)' }}>// {label}</p>
      {children}
    </div>
  )
}

export function MemberAvatar({ member, size = 24 }: { member: TeamMember; size?: number }) {
  const initials = member.name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
  return (
    <div className="flex items-center justify-center rounded-full font-bold shrink-0"
      style={{
        width: size, height: size, fontSize: size * 0.38,
        backgroundColor: `${member.color}25`,
        border: `1.5px solid ${member.color}60`,
        color: member.color,
        fontFamily: 'Space Grotesk, sans-serif',
      }}>
      {initials}
    </div>
  )
}
