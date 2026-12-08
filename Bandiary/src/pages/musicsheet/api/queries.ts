import supabase from '@/shared/api/supabase'

export function fetchMusicsheetList(userId: string, isAdmin: boolean) {
  let musicsheetQuery = supabase
    .from('musicsheet')
    .select('*')

  // 관리자는 전체 악보를 조회하고 일반 사용자는 자신의 악보만 조회합니다.
  if (!isAdmin) {
    musicsheetQuery = musicsheetQuery.eq('user_id', userId)
  }

  return musicsheetQuery
    .order('created_at', { ascending: false })
}
