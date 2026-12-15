import type { ScheduleRow } from '@/shared/api/database.types'
import { formatScheduleDate, getTimeValue } from '../model/scheduleFormat'
import { ScheduleType } from './ScheduleList'
import ScheduleModal from './ScheduleModal'
import styles from './ScheduleDetailModal.module.css'

type Props = {
  schedule: ScheduleRow
  onClose: () => void
  onDelete: (schedule: ScheduleRow) => void
}

function ScheduleDetailModal({ schedule, onClose, onDelete }: Props) {
  return (
    <ScheduleModal
      placement="bottom"
      category={<ScheduleType schedule={schedule} />}
      title={schedule.title}
      onClose={onClose}
    >
      <dl className={styles.details}>
        <div>
          <dt className={styles.date}>날짜</dt>
          <dd>{formatScheduleDate(schedule.schedule_date)}</dd>
        </div>
        <div>
          <dt className={styles.time}>시간</dt>
          <dd>{getTimeValue(schedule.start_time)} – {getTimeValue(schedule.end_time)}</dd>
        </div>
        <div>
          <dt className={styles.location}>장소</dt>
          <dd>{schedule.location || '등록된 장소가 없습니다.'}</dd>
        </div>
      </dl>
      <section className={styles.memo}>
        <h3>메모</h3>
        <p>{schedule.description || '등록된 메모가 없습니다.'}</p>
      </section>
      <button type="button" className={styles.remove} onClick={() => onDelete(schedule)}>
        일정 삭제
      </button>
    </ScheduleModal>
  )
}

export default ScheduleDetailModal
