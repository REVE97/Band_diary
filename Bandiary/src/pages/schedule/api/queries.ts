import supabase from '@/shared/api/supabase'

export function fetchScheduleList(userId: string, isAdmin: boolean) {
  let scheduleQuery = supabase
    .from('schedule')
    .select('*')

  // 관리자는 전체 일정을 조회하고 일반 사용자는 자신의 일정만 조회합니다.
  if (!isAdmin) {
    scheduleQuery = scheduleQuery.eq('user_id', userId)
  }

  return scheduleQuery
    .order('schedule_date', { ascending: true })
    .order('start_time', { ascending: true })
}
