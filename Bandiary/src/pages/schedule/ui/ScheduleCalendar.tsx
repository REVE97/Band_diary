import type { DayCellContentArg } from '@fullcalendar/core'
import koLocale from '@fullcalendar/core/locales/ko'
import dayGridPlugin from '@fullcalendar/daygrid'
import FullCalendar from '@fullcalendar/react'
import { memo } from 'react'
import type { ScheduleRow } from '@/shared/api/database.types'
import { formatScheduleDate, getLocalDateKey, getScheduleTypeColor } from '../model/scheduleFormat'
import styles from './ScheduleCalendar.module.css'

type Props = {
  schedulesByDate: Map<string, ScheduleRow[]>
  onSelect: (schedule: ScheduleRow) => void
  onSelectDate: (date: string) => void
}

function ScheduleCalendar({ schedulesByDate, onSelect, onSelectDate }: Props) {
  const renderDay = ({ date, isToday }: DayCellContentArg) => {
    const key = getLocalDateKey(date)
    const schedules = schedulesByDate.get(key)
    const number = <span className={styles.number}>{date.getDate()}</span>
    const current = isToday ? 'date' : undefined

    if (!schedules) {
      return <span className={styles.day} aria-current={current}>{number}</span>
    }

    const multiple = schedules.length > 1
    const first = schedules[0]
    const type = first.type === '개인연습' ? '연습' : first.type
    const count = `${schedules.length}건`

    return (
      <button
        type="button"
        className={styles.day}
        aria-current={current}
        aria-label={`${formatScheduleDate(key)} ${multiple ? '일정 ' + count : first.type + ' ' + first.title}`}
        onClick={() => multiple ? onSelectDate(key) : onSelect(first)}
      >
        {number}
        <span className={multiple ? styles.group : styles.label}>
          {schedules.slice(0, 2).map((schedule) => (
            <span
              key={schedule.id}
              className={styles.dot}
              style={{ backgroundColor: schedule.color || getScheduleTypeColor(schedule.type) }}
            />
          ))}
          {multiple ? count : type}
        </span>
      </button>
    )
  }

  return (
    <section className={styles.calendar} aria-label="월별 일정">
      <FullCalendar
        plugins={[dayGridPlugin]}
        initialView="dayGridMonth"
        locale={koLocale}
        headerToolbar={{ left: 'title', center: '', right: 'prev,next' }}
        buttonHints={{ prev: '이전 달', next: '다음 달' }}
        fixedWeekCount={false}
        showNonCurrentDates={false}
        dayCellContent={renderDay}
        height="auto"
      />
    </section>
  )
}

export default memo(ScheduleCalendar)
