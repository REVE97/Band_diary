import type { InputChange } from '@/shared/ui/types'
import { formatScheduleDate } from '../model/scheduleFormat'
import type { ScheduleForm } from '../model/types'
import ScheduleModal from './ScheduleModal'
import styles from './ScheduleAddModal.module.css'

type Props = {
  scheduleForm: ScheduleForm
  errorMessage: string
  onClose: () => void
  onSubmit: () => void
  onInputChange: (event: InputChange) => void
}

const scheduleTypeOptions = ['합주', '공연', '개인연습', '회의', '기타']
const scheduleColorOptions = [
  ['#6b4eff', '보라색'],
  ['#4dabf7', '하늘색'],
  ['#38b000', '초록색'],
  ['#ff9f1c', '주황색'],
  ['#ff4d4f', '빨간색'],
  ['#868e96', '회색'],
]

function ScheduleAddModal({ scheduleForm, errorMessage, onClose, onSubmit, onInputChange }: Props) {
  const renderPicker = (name: 'scheduleDate' | 'startTime' | 'endTime', label: string) => {
    const isDate = name === 'scheduleDate'
    const value = scheduleForm[name]
    return (
      <label>
        {label}
        <span className={styles.picker}>
          <span aria-hidden="true">{isDate ? formatScheduleDate(value) : value}</span>
          <input
            type={isDate ? 'date' : 'time'}
            name={name}
            value={value}
            onChange={onInputChange}
            required
          />
        </span>
      </label>
    )
  }

  return (
    <ScheduleModal
      placement="bottom"
      title="일정 추가"
      onClose={onClose}
      footer={
        <>
          {errorMessage && <p role="alert" className={styles.error}>{errorMessage}</p>}
          <div className={styles.actions}>
            <button type="button" onClick={onClose}>취소</button>
            <button type="submit" form="schedule-add-form">등록하기</button>
          </div>
        </>
      }
    >
      <form
        id="schedule-add-form"
        className={styles.fields}
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        <div className={styles.first}>
          <label>
            유형
            <select name="type" value={scheduleForm.type} onChange={onInputChange}>
              {scheduleTypeOptions.map((type) => <option key={type}>{type}</option>)}
            </select>
          </label>
          <label>
            일정 제목
            <input type="text" name="title" value={scheduleForm.title} onChange={onInputChange} required />
          </label>
        </div>
        {renderPicker('scheduleDate', '날짜')}
        <div className={styles.times}>
          {renderPicker('startTime', '시작 시간')}
          {renderPicker('endTime', '종료 시간')}
        </div>
        <label>
          장소 <small>(선택)</small>
          <input type="text" name="location" value={scheduleForm.location} onChange={onInputChange} />
        </label>
        <label>
          메모 <small>(선택)</small>
          <textarea name="description" value={scheduleForm.description} onChange={onInputChange} />
        </label>
        <fieldset>
          <legend>색상</legend>
          <div className={styles.colors}>
            {scheduleColorOptions.map(([color, name]) => (
              <label key={color}>
                <input
                  type="radio"
                  name="color"
                  value={color}
                  aria-label={name}
                  style={{ backgroundColor: color }}
                  checked={scheduleForm.color === color}
                  onChange={onInputChange}
                />
              </label>
            ))}
          </div>
        </fieldset>
      </form>
    </ScheduleModal>
  )
}

export default ScheduleAddModal
