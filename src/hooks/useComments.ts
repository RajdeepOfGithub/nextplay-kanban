import { useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Comment } from '../types'

export function useComments() {
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(false)

  const fetchComments = useCallback(async (taskId: string) => {
    setLoading(true)
    const { data } = await supabase
      .from('comments')
      .select('*')
      .eq('task_id', taskId)
      .order('created_at', { ascending: true })
    setComments(data ?? [])
    setLoading(false)
  }, [])

  const addComment = async (taskId: string, content: string, userId: string) => {
    const { data, error } = await supabase
      .from('comments')
      .insert({ task_id: taskId, content, user_id: userId })
      .select()
      .single()
    if (error) throw error
    setComments(prev => [...prev, data])
    return data as Comment
  }

  const deleteComment = async (id: string) => {
    await supabase.from('comments').delete().eq('id', id)
    setComments(prev => prev.filter(c => c.id !== id))
  }

  return { comments, loading, fetchComments, addComment, deleteComment }
}
