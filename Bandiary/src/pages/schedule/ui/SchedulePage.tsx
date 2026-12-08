import type { EventContentArg } from '@fullcalendar/core'
import type { ScheduleRow } from '@/shared/api/database.types'
import ScheduleAddModal from '@/pages/schedule/ui/ScheduleAddModal'
import ScheduleDetailModal from '@/pages/schedule/ui/ScheduleDetailModal'
import styles from '@/pages/schedule/ui/SchedulePage.module.css'
import addIcon from '@/shared/assets/images/add.svg'
import floatingAddButtonStyles from '@/shared/ui/FloatingAddButton.module.css'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import koLocale from '@fullcalendar/core/locales/ko'
import dayGridPlugin from '@fullcalendar/daygrid'
import FullCalendar from '@fullcalendar/react'
import { useSchedulePage } from '../model/useSchedulePage'

function SchedulePage() {
  const {
    selectedSchedule,
    setSelectedSchedule,
    isScheduleModalOpen,
    scheduleForm,
    errorMessage,
    deleteScheduleTarget,
    resultModal,
    upcomingSchedules,
    calendarEvents,
    handleOpenScheduleModal,
    handleCloseScheduleModal,
    handleCloseResultModal,
    handleScheduleInputChange,
    handleAddSchedule,
    handleEventClick,
    handleCloseDetailModal,
    handleOpenDeleteModal,
    handleCloseDeleteModal,
    handleDeleteSchedule,
    getScheduleTypeColor,
    getTimeValue,
    getScheduleDateParts,
    getDDayLabel,
  } = useSchedulePage()

  const renderCalendarEvent = (eventInfo: EventContentArg) => {
    return (
      <span className={styles.calendarEventContent}>
        <i
          style={{
            backgroundColor: typeof eventInfo.event.extendedProps.eventColor === 'string'
              ? eventInfo.event.extendedProps.eventColor : undefined,
          }}
        />
        <span>{eventInfo.event.title}</span>
      </span>
    )
  }

  const renderScheduleCard = (schedule: ScheduleRow) => {
    const dateParts = getScheduleDateParts(schedule.schedule_date)
    const scheduleColor =
      schedule.color || getScheduleTypeColor(schedule.type)

    return (
      <button
        key={schedule.id}
        type="button"
        className={styles.scheduleCard}
        onClick={() => setSelectedSchedule(schedule)}
      >
        <span className={styles.scheduleDateBox}>
          <small>{dateParts.month}</small>
          <strong>{dateParts.day}</strong>
          <span>{dateParts.weekday}</span>
        </span>

        <span className={styles.scheduleCardContent}>
          <span className={styles.scheduleTypeRow}>
            <i style={{ backgroundColor: scheduleColor }} />
            <span>{schedule.type}</span>
            <small>{getDDayLabel(schedule.schedule_date)}</small>
          </span>

          <strong>{schedule.title}</strong>

          <span className={styles.scheduleMeta}>
            {getTimeValue(schedule.start_time)} ~{' '}
            {getTimeValue(schedule.end_time)}
            {schedule.location && ` · ${schedule.location}`}
          </span>
        </span>

        <span className={styles.scheduleChevron} aria-hidden="true" />
      </button>
    )
  }

  return (
    <div className={styles.page}>
      <button
        type="button"
        className={`${styles.contentAddButton} ${floatingAddButtonStyles.button}`}
        data-floating-add-button
        onClick={() => handleOpenScheduleModal()}
        aria-label="일정 추가"
      >
        <img src={addIcon} alt="" aria-hidden="true" />
      </button>

      <section className={styles.upcomingSection} aria-label="다가오는 일정">
        {upcomingSchedules.length > 0 ? (
          <div className={styles.scheduleList}>
            {upcomingSchedules.map(renderScheduleCard)}
          </div>
        ) : (
          <div className={styles.emptyState}>
            예정된 일정이 없습니다.
          </div>
        )}
      </section>

      <section className={styles.scheduleCalendarCard}>
        <FullCalendar
          plugins={[dayGridPlugin]}
          initialView="dayGridMonth"
          locale={koLocale}
          events={calendarEvents}
          eventClick={handleEventClick}
          eventContent={renderCalendarEvent}
          headerToolbar={{
            left: 'prev',
            center: 'title',
            right: 'next',
          }}
          fixedWeekCount={false}
          showNonCurrentDates={false}
          dayMaxEvents={2}
          height="auto"
        />
      </section>

      {isScheduleModalOpen && (
        <ScheduleAddModal
          scheduleForm={scheduleForm}
          errorMessage={errorMessage}
          onClose={handleCloseScheduleModal}
          onSubmit={handleAddSchedule}
          onInputChange={handleScheduleInputChange}
        />
      )}

      {selectedSchedule && (
        <ScheduleDetailModal
          schedule={selectedSchedule}
          onClose={handleCloseDetailModal}
          onDelete={handleOpenDeleteModal}
        />
      )}

      {deleteScheduleTarget && (
        <PlaceResultModal
          type="confirm"
          title="삭제 확인"
          message={`${deleteScheduleTarget.title} 일정을 삭제하시겠습니까?`}
          confirmText="삭제"
          cancelText="취소"
          onClose={handleCloseDeleteModal}
          onConfirm={handleDeleteSchedule}
        />
      )}

      {resultModal.isOpen && (
        <PlaceResultModal
          type={resultModal.type}
          title={resultModal.title}
          message={resultModal.message}
          onClose={handleCloseResultModal}
        />
      )}
    </div>
  )
}

export default SchedulePage
