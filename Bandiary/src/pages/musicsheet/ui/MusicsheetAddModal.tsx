import type { MusicsheetForm } from '@/pages/musicsheet/model/types'
import type { InputChange } from '@/shared/ui/types'
import { useEffect, useRef, useState } from 'react'
type Props = {
  musicsheetForm: MusicsheetForm
  musicsheetFileName: string
  errorMessage: string
  currentStep: number
  onStepChange: (step: number) => void
  onOpenConverter: () => void
  onClose: () => void
  onSubmit: () => void
  onSessionChange: React.ChangeEventHandler<HTMLSelectElement>
  onInputChange: (event: InputChange) => void
  onFileChange: React.ChangeEventHandler<HTMLInputElement>
}

import ModalPortal from '@/shared/ui/ModalPortal'

import styles from '@/pages/musicsheet/ui/MusicsheetAddModal.module.css'

const sessionOptions = ['Vocal', 'Guitar', 'Bass', 'Keyboard', 'Drum']

function MusicsheetAddModal({
  musicsheetForm,
  musicsheetFileName,
  errorMessage,
  currentStep,
  onStepChange,
  onOpenConverter,
  onClose,
  onSubmit,
  onSessionChange,
  onInputChange,
  onFileChange,
}: Props) {
  const hasFile = musicsheetFileName !== '선택된 파일 없음'
  const [stepErrorMessage, setStepErrorMessage] = useState('')

  const stepRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    stepRef.current?.focus()
  }, [currentStep])

  const getStepErrorMessage = () => {
    if (currentStep === 1) {
      if (!musicsheetForm.session.trim()) return '세션을 선택해주세요.'
      if (!musicsheetForm.title.trim()) return '제목을 입력해주세요.'
      if (!musicsheetForm.description.trim()) return '설명을 입력해주세요.'
    }

    if (
      currentStep === 2 &&
      musicsheetFileName === '선택된 파일 없음'
    ) {
      return 'PDF 파일을 첨부해주세요.'
    }

    return ''
  }

  const isCurrentStepValid = () => {
    if (currentStep === 1) {
      return Boolean(
        musicsheetForm.session.trim() &&
        musicsheetForm.title.trim() &&
        musicsheetForm.description.trim()
      )
    }

    if (currentStep === 2) {
      return musicsheetFileName !== '선택된 파일 없음'
    }

    return true
  }

  const handleNextStep = () => {
    const validationMessage = getStepErrorMessage()

    if (validationMessage) {
      setStepErrorMessage(validationMessage)
      return
    }

    setStepErrorMessage('')
    onStepChange(Math.min(currentStep + 1, 3))
  }

  const handlePrevStep = () => {
    setStepErrorMessage('')
    onStepChange(Math.max(currentStep - 1, 1))
  }

  const handleChangeSession = (event: React.ChangeEvent<HTMLSelectElement>) => {
    onSessionChange(event)
    setStepErrorMessage('')
  }

  const handleChangeInput = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    onInputChange(event)
    setStepErrorMessage('')
  }

  const handleChangeFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    onFileChange(event)
    setStepErrorMessage('')
  }

  return (
    <ModalPortal onEscapeKey={onClose}>
      <section
        className={styles.modalCard}
        role="dialog"
        aria-modal="true"
        aria-labelledby="musicsheet-add-title"
      >
        <header className={styles.modalHeader}>
          <h2 id="musicsheet-add-title">악보 추가</h2>

          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="악보 추가 모달 닫기"
          >
            <span className={styles.closeIcon} aria-hidden="true" />
          </button>
        </header>

        <div className={styles.stepRow} role="group" aria-label="악보 등록 단계">
          {['1 정보', '2 PDF 선택', '3 확인'].map((label, index) => (
            <span
              key={label}
              ref={currentStep === index + 1 ? stepRef : undefined}
              tabIndex={-1}
              aria-current={currentStep === index + 1 ? 'step' : undefined}
              data-complete={currentStep > index + 1}
            >
              {label}
            </span>
          ))}
        </div>

        {currentStep === 1 && (
          <div className={styles.fieldGroup}>
            <label className={styles.field}>
              <span className={styles.fieldLabel}>세션</span>
              <select
                name="session"
                value={musicsheetForm.session}
                onChange={handleChangeSession}
              >
                {sessionOptions.map((session) => (
                  <option key={session} value={session}>
                    {session}
                  </option>
                ))}
              </select>
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>제목</span>
              <input
                type="text"
                name="title"
                value={musicsheetForm.title}
                placeholder="곡명 입력"
                onChange={handleChangeInput}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.fieldLabel}>설명</span>
              <input
                type="text"
                name="description"
                value={musicsheetForm.description}
                placeholder="아티스트, 편곡 정보 등"
                onChange={handleChangeInput}
              />
            </label>
          </div>
        )}

        {currentStep === 2 && (
          <div className={styles.uploadStep}>
            <div className={styles.filePanel}>
              <p aria-live="polite">
                {hasFile ? musicsheetFileName : '선택한 PDF 파일이 없습니다'}
              </p>
              <div className={styles.filePicker}>
                <input
                  id="musicsheetFile"
                  className={styles.fileInput}
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleChangeFile}
                />
                <label htmlFor="musicsheetFile" className={styles.fileButton}>
                  {hasFile ? '파일 다시 선택' : 'PDF 파일 선택'}
                </label>
              </div>
            </div>

            <aside className={styles.converterCard} aria-labelledby="musicsheet-converter-title">
              <h3 id="musicsheet-converter-title">이미지로 된 악보인가요?</h3>
              <a
                className={styles.converterLink}
                href="https://reve-log.vercel.app/labs/imagestopdf"
                target="_blank"
                rel="noopener noreferrer"
                onClick={onOpenConverter}
                aria-describedby="musicsheet-converter-help"
              >
                이미지를 PDF로 변환
                <span className={styles.externalLinkIcon} aria-hidden="true" />
              </a>
              <p id="musicsheet-converter-help">
                외부 페이지에서 변환한 뒤 여기서 PDF를 선택하세요.
              </p>
            </aside>
          </div>
        )}

        {currentStep === 3 && (
          <div className={styles.submitSummary}>
            <dl>
              <div>
                <dt>세션</dt>
                <dd>{musicsheetForm.session}</dd>
              </div>
              <div>
                <dt>제목</dt>
                <dd>{musicsheetForm.title}</dd>
              </div>
              <div>
                <dt>설명</dt>
                <dd>{musicsheetForm.description}</dd>
              </div>
              <div>
                <dt>파일명</dt>
                <dd>{musicsheetFileName}</dd>
              </div>
            </dl>
          </div>
        )}

        {(stepErrorMessage || errorMessage) && (
          <p className={styles.errorMessage} role="alert">
            {stepErrorMessage || errorMessage}
          </p>
        )}

        <div className={styles.buttonRow}>
          {currentStep > 1 && (
            <button
              type="button"
              className={styles.previousButton}
              onClick={handlePrevStep}
            >
              이전
            </button>
          )}

          {currentStep < 3 && (
            <button
              type="button"
              className={styles.primaryButton}
              onClick={handleNextStep}
              disabled={!isCurrentStepValid()}
            >
              다음
            </button>
          )}

          {currentStep === 3 && (
            <button
              type="button"
              className={styles.primaryButton}
              onClick={onSubmit}
            >
              등록하기
            </button>
          )}
        </div>
      </section>
    </ModalPortal>
  )
}

export default MusicsheetAddModal
