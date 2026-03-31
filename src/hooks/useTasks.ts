import { useEffect, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Task, Status, Priority } from '../types'

async function logActivity(taskId: string, userId: string, action: string, from?: string, to?: string) {
  await supabase.from('activity_log').insert({
    task_id: taskId, user_id: userId, action,
    from_value: from ?? null, to_value: to ?? null,
  })
}

export function useTasks(userId: string | undefined) {
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchTasks = useCallback(async () => {
    if (!userId) return
    setLoading(true); setError(null)
    const { data, error } = await supabase
      .from('tasks').select('*').eq('user_id', userId)
      .order('position', { ascending: true }).order('created_at', { ascending: true })
    if (error) setError(error.message)
    else setTasks(data ?? [])
    setLoading(false)
  }, [userId])

  useEffect(() => { fetchTasks() }, [fetchTasks])

  const createTask = async (input: {
    title: string; description?: string; priority?: Priority; due_date?: string; status?: Status
  }) => {
    if (!userId) return
    const status = input.status ?? 'todo'
    const maxPos = tasks.filter(t => t.status === status).length
    const { data, error } = await supabase.from('tasks').insert({
      title: input.title, description: input.description ?? null,
      priority: input.priority ?? 'normal', due_date: input.due_date ?? null,
      status, user_id: userId, position: maxPos,
    }).select().single()
    if (error) throw error
    setTasks(prev => [...prev, data])
    await logActivity(data.id, userId, 'created')
    return data as Task
  }

  const updateTask = async (id: string, updates: Partial<Task>) => {
    const existing = tasks.find(t => t.id === id)
    const { data, error } = await supabase.from('tasks').update(updates).eq('id', id).select().single()
    if (error) throw error
    setTasks(prev => prev.map(t => t.id === id ? data : t))
    // log meaningful changes
    if (existing && userId) {
      if (updates.status && updates.status !== existing.status)
        await logActivity(id, userId, 'status_changed', existing.status, updates.status)
      if (updates.priority && updates.priority !== existing.priority)
        await logActivity(id, userId, 'priority_changed', existing.priority, updates.priority)
      if (updates.title && updates.title !== existing.title)
        await logActivity(id, userId, 'title_changed', existing.title, updates.title)
      if (updates.due_date !== undefined && updates.due_date !== existing.due_date)
        await logActivity(id, userId, 'due_date_changed', existing.due_date ?? 'none', updates.due_date ?? 'none')
    }
    return data as Task
  }

  const deleteTask = async (id: string) => {
    const { error } = await supabase.from('tasks').delete().eq('id', id)
    if (error) throw error
    setTasks(prev => prev.filter(t => t.id !== id))
  }

  const moveTask = async (id: string, newStatus: Status) => {
    const existing = tasks.find(t => t.id === id)
    if (existing?.status === newStatus) return
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status: newStatus } : t))
    await supabase.from('tasks').update({ status: newStatus }).eq('id', id)
    if (existing && userId)
      await logActivity(id, userId, 'status_changed', existing.status, newStatus)
  }

  return { tasks, loading, error, createTask, updateTask, deleteTask, moveTask, refetch: fetchTasks }
}
