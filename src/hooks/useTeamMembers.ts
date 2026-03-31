import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { TeamMember } from '../types'

export function useTeamMembers(userId: string | undefined) {
  const [members, setMembers] = useState<TeamMember[]>([])

  const fetch = useCallback(async () => {
    if (!userId) return
    const { data } = await supabase.from('team_members').select('*').eq('user_id', userId).order('created_at')
    if (data) setMembers(data)
  }, [userId])

  useEffect(() => { fetch() }, [fetch])

  const createMember = async (name: string, color: string) => {
    if (!userId) return
    const { data, error } = await supabase.from('team_members').insert({ name, color, user_id: userId }).select().single()
    if (error) throw error
    setMembers(prev => [...prev, data])
    return data as TeamMember
  }

  const deleteMember = async (id: string) => {
    await supabase.from('team_members').delete().eq('id', id)
    setMembers(prev => prev.filter(m => m.id !== id))
  }

  const getTaskAssignees = async (taskId: string): Promise<TeamMember[]> => {
    const { data } = await supabase
      .from('task_assignees')
      .select('member_id, team_members(*)')
      .eq('task_id', taskId)
    return (data ?? []).map((r: any) => r.team_members).filter(Boolean)
  }

  const setTaskAssignees = async (taskId: string, memberIds: string[]) => {
    await supabase.from('task_assignees').delete().eq('task_id', taskId)
    if (memberIds.length > 0) {
      await supabase.from('task_assignees').insert(memberIds.map(mid => ({ task_id: taskId, member_id: mid })))
    }
  }

  return { members, createMember, deleteMember, getTaskAssignees, setTaskAssignees }
}
