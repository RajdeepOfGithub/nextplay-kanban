import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Label } from '../types'

export function useLabels(userId: string | undefined) {
  const [labels, setLabels] = useState<Label[]>([])

  const fetch = useCallback(async () => {
    if (!userId) return
    const { data } = await supabase.from('labels').select('*').eq('user_id', userId).order('created_at')
    if (data) setLabels(data)
  }, [userId])

  useEffect(() => { fetch() }, [fetch])

  const createLabel = async (name: string, color: string) => {
    if (!userId) return
    const { data, error } = await supabase.from('labels').insert({ name, color, user_id: userId }).select().single()
    if (error) throw error
    setLabels(prev => [...prev, data])
    return data as Label
  }

  const deleteLabel = async (id: string) => {
    await supabase.from('labels').delete().eq('id', id)
    setLabels(prev => prev.filter(l => l.id !== id))
  }

  const getTaskLabels = async (taskId: string): Promise<Label[]> => {
    const { data } = await supabase
      .from('task_labels')
      .select('label_id, labels(*)')
      .eq('task_id', taskId)
    return (data ?? []).map((r: any) => r.labels).filter(Boolean)
  }

  const setTaskLabels = async (taskId: string, labelIds: string[]) => {
    await supabase.from('task_labels').delete().eq('task_id', taskId)
    if (labelIds.length > 0) {
      await supabase.from('task_labels').insert(labelIds.map(lid => ({ task_id: taskId, label_id: lid })))
    }
  }

  return { labels, createLabel, deleteLabel, getTaskLabels, setTaskLabels }
}
