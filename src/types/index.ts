export type Status = 'todo' | 'in_progress' | 'in_review' | 'done'
export type Priority = 'low' | 'normal' | 'high'

export interface Task {
  id: string
  title: string
  description: string | null
  status: Status
  priority: Priority
  due_date: string | null
  user_id: string
  created_at: string
  position: number
}

export interface Label {
  id: string
  name: string
  color: string
  user_id: string
  created_at: string
}

export interface TeamMember {
  id: string
  name: string
  color: string
  user_id: string
  created_at: string
}

export interface Comment {
  id: string
  task_id: string
  content: string
  user_id: string
  created_at: string
}

export interface ActivityEntry {
  id: string
  task_id: string
  action: string
  from_value: string | null
  to_value: string | null
  user_id: string
  created_at: string
}

export interface Column {
  id: Status
  title: string
  color: string
  dotColor: string
}

export const COLUMNS: Column[] = [
  { id: 'todo',        title: 'To Do',       color: '#64748b', dotColor: '#94a3b8' },
  { id: 'in_progress', title: 'In Progress', color: '#3b82f6', dotColor: '#60a5fa' },
  { id: 'in_review',   title: 'In Review',   color: '#f59e0b', dotColor: '#fbbf24' },
  { id: 'done',        title: 'Done',        color: '#10b981', dotColor: '#34d399' },
]

export const LABEL_COLORS = [
  '#f87171', '#fb923c', '#fbbf24', '#a3e635',
  '#34d399', '#22d3ee', '#60a5fa', '#a78bfa',
  '#f472b6', '#94a3b8',
]
