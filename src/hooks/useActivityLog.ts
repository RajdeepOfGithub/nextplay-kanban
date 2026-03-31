import { useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { ActivityEntry } from '../types'

export function useActivityLog() {
  const [log, setLog] = useState<ActivityEntry[]>([])

  const fetchLog = useCallback(async (taskId: string) => {
    const { data } = await supabase
      .from('activity_log')
      .select('*')
      .eq('task_id', taskId)
      .order('created_at', { ascending: false })
    setLog(data ?? [])
  }, [])

  const addEntry = async (
    taskId: string,
    userId: string,
    action: string,
    fromValue?: string,
    toValue?: string,
  ) => {
    await supabase.from('activity_log').insert({
      task_id: taskId,
      user_id: userId,
      action,
      from_value: fromValue ?? null,
      to_value: toValue ?? null,
    })
  }

  return { log, fetchLog, addEntry }
}
