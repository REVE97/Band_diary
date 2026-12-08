import supabase from '@/shared/api/supabase'

export const fetchLoginUsers = () => supabase.from('users').select('*')
export const fetchProfile = (userId: string) => supabase.from('users').select('*').eq('userId', userId)
