import supabase from '@/shared/api/supabase'

export function fetchNoticeList(userId: string, isAdmin: boolean) {
  let noticeQuery = supabase
    .from('notice')
    .select('*')

  // 관리자는 전체 공지를 조회하고 일반 사용자는 자신의 공지만 조회합니다.
  if (!isAdmin) {
    noticeQuery = noticeQuery.eq('user_id', userId)
  }

  return noticeQuery
    .order('created_at', {
      ascending: false
    })
}
