import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  DndContext, DragOverlay, closestCorners,
  KeyboardSensor, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core'
import type { DragStartEvent, DragOverEvent, DragEndEvent } from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type { Task, Status, Priority, Label, TeamMember } from '../types'
import { COLUMNS } from '../types'
import { Column } from './Column'
import { TaskCardOverlay } from './TaskCard'
import { TaskModal } from './TaskModal'
import { TaskDetailPanel } from './TaskDetailPanel'
import { Header } from './Header'
import { BoardBar } from './BoardBar'
import { useComments } from '../hooks/useComments'
import { useActivityLog } from '../hooks/useActivityLog'

interface LabelsData {
  labels: Label[]
  getTaskLabels: (id: string) => Promise<Label[]>
  setTaskLabels: (id: string, ids: string[]) => Promise<void>
  createLabel: (name: string, color: string) => Promise<Label | undefined>
}
interface MembersData {
  members: TeamMember[]
  getTaskAssignees: (id: string) => Promise<TeamMember[]>
  setTaskAssignees: (id: string, ids: string[]) => Promise<void>
  createMember: (name: string, color: string) => Promise<TeamMember | undefined>
}

interface Props {
  tasks: Task[]
  loading: boolean
  error: string | null
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  userId: string
  labelsData: LabelsData
  membersData: MembersData
  onCreate: (data: { title: string; description?: string; priority?: Priority; due_date?: string; status?: Status }) => Promise<unknown>
  onUpdate: (id: string, data: Partial<Task>) => Promise<unknown>
  onDelete: (id: string) => Promise<unknown>
  onMove: (id: string, status: Status) => Promise<unknown>
}

export function Board({ tasks, loading, error, theme, onToggleTheme, userId, labelsData, membersData, onCreate, onUpdate, onDelete, onMove }: Props) {
  const [activeTaskId, setActiveTaskId]   = useState<string | null>(null)
  const [showCreateModal, setShowCreate]  = useState(false)
  const [createStatus, setCreateStatus]  = useState<Status>('todo')
  const [detailTask, setDetailTask]       = useState<Task | null>(null)
  const [search, setSearch]               = useState('')
  const [filterPriority, setFilterPriority] = useState('')

  // Per-task label/assignee cache
  const [taskLabelsMap, setTaskLabelsMap] = useState<Record<string, Label[]>>({})
  const [taskAssigneesMap, setTaskAssigneesMap] = useState<Record<string, TeamMember[]>>({})

  const { comments, fetchComments, addComment, deleteComment } = useComments()
  const { log, fetchLog, addEntry: _addEntry } = useActivityLog()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const activeTask = tasks.find(t => t.id === activeTaskId)

  // Load labels/assignees for all tasks
  useEffect(() => {
    tasks.forEach(task => {
      labelsData.getTaskLabels(task.id).then(ls =>
        setTaskLabelsMap(prev => ({ ...prev, [task.id]: ls }))
      )
      membersData.getTaskAssignees(task.id).then(ms =>
        setTaskAssigneesMap(prev => ({ ...prev, [task.id]: ms }))
      )
    })
  }, [tasks.length])

  // When detail panel opens, fetch comments + activity
  useEffect(() => {
    if (detailTask) {
      fetchComments(detailTask.id)
      fetchLog(detailTask.id)
    }
  }, [detailTask?.id])

  const filteredTasks = useMemo(() => tasks.filter(task => {
    if (search && !task.title.toLowerCase().includes(search.toLowerCase())) return false
    if (filterPriority && task.priority !== filterPriority) return false
    return true
  }), [tasks, search, filterPriority])

  const tasksByStatus = useMemo(() => {
    const map: Record<Status, Task[]> = { todo: [], in_progress: [], in_review: [], done: [] }
    filteredTasks.forEach(task => map[task.status].push(task))
    return map
  }, [filteredTasks])

  function handleDragStart({ active }: DragStartEvent) { setActiveTaskId(active.id as string) }
  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over) return
    const activeTask = tasks.find(t => t.id === active.id)
    if (!activeTask) return
    const overId = over.id as string
    const overCol = COLUMNS.find(c => c.id === overId)
    if (overCol && activeTask.status !== overCol.id) onMove(activeTask.id, overCol.id)
    else {
      const overTask = tasks.find(t => t.id === overId)
      if (overTask && overTask.status !== activeTask.status) onMove(activeTask.id, overTask.status)
    }
  }
  function handleDragEnd({ active, over }: DragEndEvent) {
    setActiveTaskId(null)
    if (!over) return
    const activeTask = tasks.find(t => t.id === active.id)
    if (!activeTask) return
    const overCol = COLUMNS.find(c => c.id === over.id)
    if (overCol) onMove(activeTask.id, overCol.id)
  }

  const openCreate = (status: Status) => { setCreateStatus(status); setShowCreate(true) }

  const handleSaveDetail = async (id: string, data: Partial<Task>) => {
    await onUpdate(id, data)
    // Refresh label/assignee maps
    labelsData.getTaskLabels(id).then(ls => setTaskLabelsMap(prev => ({ ...prev, [id]: ls })))
    membersData.getTaskAssignees(id).then(ms => setTaskAssigneesMap(prev => ({ ...prev, [id]: ms })))
  }

  const handleDeleteDetail = async (id: string) => {
    await onDelete(id)
    setDetailTask(null)
  }

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-3">
          <div className="flex gap-1">
            {[0,1,2,3].map(i => (
              <span key={i} className="w-1 h-5 rounded-sm animate-pulse"
                style={{ backgroundColor: 'var(--c-amber)', opacity: 0.5, animationDelay: `${i * 0.1}s` }} />
            ))}
          </div>
          <p className="font-mono text-[10px] tracking-widest" style={{ color: 'var(--c-text3)' }}>LOADING BOARD...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-screen">
        <div className="rounded-sm px-6 py-4 text-center"
          style={{ backgroundColor: 'color-mix(in srgb, var(--c-danger) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--c-danger) 20%, transparent)' }}>
          <p className="font-mono text-[10px] tracking-widest mb-1" style={{ color: 'var(--c-danger)' }}>ERR: FETCH_FAILED</p>
          <p className="font-mono text-[10px]" style={{ color: 'var(--c-text2)' }}>{error}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Header
        tasks={tasks}
        search={search} onSearchChange={setSearch}
        filterPriority={filterPriority} onFilterPriority={setFilterPriority}
        theme={theme} onToggleTheme={onToggleTheme}
      />
      <BoardBar totalTasks={tasks.length} onNewTask={openCreate} />

      <main className="flex-1 overflow-x-auto px-5 py-5">
        <DndContext sensors={sensors} collisionDetection={closestCorners}
          onDragStart={handleDragStart} onDragOver={handleDragOver} onDragEnd={handleDragEnd}>
          <div className="flex gap-4 w-max min-w-full pb-4">
            {COLUMNS.map((col, i) => (
              <motion.div key={col.id}
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.07, duration: 0.3, ease: 'easeOut' }}>
                <Column
                  column={col}
                  tasks={tasksByStatus[col.id]}
                  allTasksInColumn={tasks.filter(t => t.status === col.id).length}
                  onAddTask={() => openCreate(col.id)}
                  onTaskClick={task => setDetailTask(task)}
                  taskLabelsMap={taskLabelsMap}
                  taskAssigneesMap={taskAssigneesMap}
                />
              </motion.div>
            ))}
          </div>
          <DragOverlay dropAnimation={{ duration: 200, easing: 'ease' }}>
            {activeTask && <TaskCardOverlay task={activeTask} />}
          </DragOverlay>
        </DndContext>
      </main>

      {/* Create modal */}
      <AnimatePresence>
        {showCreateModal && (
          <TaskModal
            defaultStatus={createStatus}
            onSave={data => onCreate(data)}
            onClose={() => setShowCreate(false)}
          />
        )}
      </AnimatePresence>

      {/* Detail panel */}
      <AnimatePresence>
        {detailTask && (
          <TaskDetailPanel
            key={detailTask.id}
            task={detailTask}
            labels={labelsData.labels}
            members={membersData.members}
            onSave={handleSaveDetail}
            onDelete={handleDeleteDetail}
            onClose={() => setDetailTask(null)}
            userId={userId}
            getTaskLabels={labelsData.getTaskLabels}
            setTaskLabels={async (id, ids) => {
              await labelsData.setTaskLabels(id, ids)
              labelsData.getTaskLabels(id).then(ls => setTaskLabelsMap(prev => ({ ...prev, [id]: ls })))
            }}
            createLabel={labelsData.createLabel}
            getTaskAssignees={membersData.getTaskAssignees}
            setTaskAssignees={async (id, ids) => {
              await membersData.setTaskAssignees(id, ids)
              membersData.getTaskAssignees(id).then(ms => setTaskAssigneesMap(prev => ({ ...prev, [id]: ms })))
            }}
            createMember={membersData.createMember}
            comments={comments}
            addComment={addComment}
            deleteComment={deleteComment}
            log={log}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
