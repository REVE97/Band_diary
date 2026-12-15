import type { ScheduleRow } from '@/shared/api/database.types'
import { getDDayLabel, getScheduleTypeColor, getTimeValue, getWeekday } from '../model/scheduleFormat'
import styles from './ScheduleList.module.css'

type Props = {
  schedules: ScheduleRow[]
  onSelect: (schedule: ScheduleRow) => void
  showStartTime?: boolean
}

export function ScheduleType({ schedule }: { schedule: ScheduleRow }) {
  return (
    <span className={styles.type}>
      <span
        className={styles.dot}
        style={{ backgroundColor: schedule.color || getScheduleTypeColor(schedule.type) }}
        aria-hidden="true"
      />
      {schedule.type}
    </span>
  )
}

function ScheduleList({ schedules, onSelect, showStartTime = false }: Props) {
  return schedules.map((schedule) => {
    const date = schedule.schedule_date
    const start = getTimeValue(schedule.start_time)
    const countdown = showStartTime ? '' : getDDayLabel(date)

    return (
      <button
        key={schedule.id}
        type="button"
        className={showStartTime ? styles.event : styles.row}
        onClick={() => onSelect(schedule)}
      >
        {showStartTime ? (
          <time className={styles.start}>{start}</time>
        ) : (
          <time dateTime={date} className={styles.date} aria-current={countdown === '오늘' ? 'date' : undefined}>
            {date.slice(5).replace('-', '.')}
            <small>{getWeekday(date)}요일</small>
          </time>
        )}
        <span className={styles.content}>
          <span className={styles.summary}>
            <ScheduleType schedule={schedule} />
            {countdown && <span>{countdown}</span>}
          </span>
          <strong>{schedule.title}</strong>
          {(!showStartTime || schedule.location) && (
            <span className={styles.meta}>
              {!showStartTime && <span>{start} – {getTimeValue(schedule.end_time)}</span>}
              {schedule.location && <span>{schedule.location}</span>}
            </span>
          )}
        </span>
      </button>
    )
  })
}

export default ScheduleList
