export const getScheduleTypeColor = (type: string) => {
  if (type === '합주') return '#4dabf7'
  if (type === '공연') return '#9b5de5'
  if (type === '개인연습') return '#38b000'
  if (type === '회의') return '#ff9f1c'

  return '#6b4eff'
}

export const getTimeValue = (value: string) => {
  if (!value) return ''
  return String(value).slice(0, 5)
}

export const getLocalDateKey = (date: Date) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

const createLocalDate = (dateValue: string) => {
  if (!dateValue) return null

  const [year, month, day] = String(dateValue).split('-').map(Number)

  if (!year || !month || !day) return null

  return new Date(year, month - 1, day)
}

const weekday = new Intl.DateTimeFormat('ko-KR', { weekday: 'short' })

export const getWeekday = (value: string) => {
  const date = createLocalDate(value)
  return date ? weekday.format(date) : ''
}

export const formatScheduleDate = (value: string) => {
  const [year, month, day] = value.split('-')
  return value ? `${year}년 ${Number(month)}월 ${Number(day)}일 (${getWeekday(value)})` : ''
}

export const getDDayLabel = (dateValue: string) => {
  const scheduleDate = createLocalDate(dateValue)

  if (!scheduleDate) return ''

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const difference = Math.round(
    (scheduleDate.getTime() - today.getTime()) / 86400000
  )

  if (difference === 0) return '오늘'
  if (difference > 0) return `D-${difference}`

  return `D+${Math.abs(difference)}`
}
