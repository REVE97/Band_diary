import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import { formatScheduleDate } from '../model/scheduleFormat'
import { useSchedulePage } from '../model/useSchedulePage'
import ScheduleAddModal from './ScheduleAddModal'
import ScheduleCalendar from './ScheduleCalendar'
import ScheduleDetailModal from './ScheduleDetailModal'
import ScheduleList from './ScheduleList'
import ScheduleModal from './ScheduleModal'
import styles from './SchedulePage.module.css'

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
    schedulesByDate,
    selectedDate,
    setSelectedDate,
    handleOpenScheduleModal,
    handleCloseScheduleModal,
    handleCloseResultModal,
    handleScheduleInputChange,
    handleAddSchedule,
    handleCloseDetailModal,
    handleOpenDeleteModal,
    handleCloseDeleteModal,
    handleDeleteSchedule,
  } = useSchedulePage()

  const daySchedules = selectedDate && schedulesByDate.get(selectedDate)

  return (
    <div className={styles.page}>
      <section aria-labelledby="upcoming-title">
        <div className={styles.heading}>
          <h1 id="upcoming-title">다가오는 일정</h1>
          <button type="button" className={styles.add} onClick={handleOpenScheduleModal}>
            일정 추가
          </button>
        </div>
        {upcomingSchedules.length ? (
          <ScheduleList schedules={upcomingSchedules} onSelect={setSelectedSchedule} />
        ) : (
          <p className={styles.empty}>예정된 일정이 없습니다.</p>
        )}
      </section>

      <ScheduleCalendar
        schedulesByDate={schedulesByDate}
        onSelect={setSelectedSchedule}
        onSelectDate={setSelectedDate}
      />

      {selectedDate && daySchedules && (
        <ScheduleModal title={formatScheduleDate(selectedDate)} onClose={() => setSelectedDate(null)}>
          <ScheduleList schedules={daySchedules} onSelect={setSelectedSchedule} showStartTime />
        </ScheduleModal>
      )}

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
