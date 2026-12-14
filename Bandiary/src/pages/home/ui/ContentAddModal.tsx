import { useLayoutEffect, useRef, useState } from 'react'
import type { AudioDraft, ContentForm } from '@/pages/home/model/types'
import audioIcon from '@/shared/assets/images/audio.svg'
import pictureIcon from '@/shared/assets/images/picture.svg'
import videoIcon from '@/shared/assets/images/video.svg'
import youtubeIcon from '@/shared/assets/images/youtube.svg'
import closeIcon from '@/shared/assets/images/close.svg'
import checkIcon from '@/shared/assets/images/toast-check.svg'
import trashIcon from '@/shared/assets/images/trash.svg'
import { extractYoutubeVideoId } from '@/shared/lib/format'
import ModalPortal from '@/shared/ui/ModalPortal'
import type { InputChange } from '@/shared/ui/types'
import styles from './ContentAddModal.module.css'

type Props = {
  contentType: string
  contentForm: ContentForm
  contentFile: File | null
  contentAudioFiles: AudioDraft[]
  contentPreview: string
  errorMessage: string
  convertMessage: string
  isContentUploading: boolean
  onClose: () => void
  onSubmit: () => void
  onContentTypeChange: React.ChangeEventHandler<HTMLInputElement>
  onInputChange: (event: InputChange) => void
  onFileChange: React.ChangeEventHandler<HTMLInputElement>
  onAudioTitleChange: (id: string, title: string) => void
  onAudioFileRemove: (id: string) => void
}

const videoAccept = 'video/mp4,video/quicktime,video/webm,video/x-m4v'
const types = [
  {
    name: '사진',
    icon: pictureIcon,
    accept: 'image/*',
    help: '사진 한 장 · 최대 10MB',
  },
  {
    name: '비디오',
    icon: videoIcon,
    accept: videoAccept,
    help: '원본은 최대 200MB까지 선택할 수 있어요. 540p MP4로 압축한 파일이 48MB 이하여야 저장돼요.',
  },
  {
    name: '오디오',
    icon: audioIcon,
    accept: `audio/mpeg,audio/mp4,audio/aac,audio/wav,audio/webm,audio/ogg,${videoAccept},.mp3,.m4a,.aac,.wav,.webm,.ogg,.mp4,.mov,.m4v`,
    help: '여러 파일을 함께 선택할 수 있어요. 파일당 오디오는 20MB, 영상은 200MB까지 가능해요. 영상은 M4A 음원으로 저장돼요.',
  },
  {
    name: '유튜브',
    icon: youtubeIcon,
    help: '일반 영상, Shorts, 공유 링크를 지원해요. 외부 재생이 허용된 영상만 볼 수 있어요.',
  },
]

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes}B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`
}

function totalAudioSize(files: AudioDraft[]) {
  return formatSize(files.reduce((sum, item) => sum + item.file.size, 0))
}

function Icon({ src }: { src: string }) {
  return (
    <span
      aria-hidden="true"
      className={styles.icon}
      style={{ maskImage: `url("${src}")`, WebkitMaskImage: `url("${src}")` }}
    />
  )
}

function MediaPreview({ src, video }: { src: string; video: boolean }) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return <p className={styles.help}>이 기기에서는 미리보기를 표시할 수 없어요.</p>
  }
  return video ? (
    <video
      className={styles.media}
      src={src}
      controls
      playsInline
      aria-label="선택한 비디오 미리보기"
      onError={() => setFailed(true)}
    />
  ) : (
    <img
      className={styles.media}
      src={src}
      alt="선택한 사진 미리보기"
      onError={() => setFailed(true)}
    />
  )
}

type AudioEditorProps = Pick<Props,
  'contentAudioFiles' | 'onAudioTitleChange' | 'onAudioFileRemove'
>

function AudioEditor({ contentAudioFiles, onAudioTitleChange, onAudioFileRemove }: AudioEditorProps) {
  return (
    <>
      <div className={styles.trackSummary} aria-live="polite">
        <span>오디오 {contentAudioFiles.length}개</span>
        <span>총 {totalAudioSize(contentAudioFiles)}</span>
      </div>
      {contentAudioFiles.map((item, index) => {
        const id = `contentAudioTitle-${item.id}`
        const invalid = !item.title.trim() || item.title.trim().length > 100
        return (
          <div key={item.id} className={styles.track}>
            <label htmlFor={id}>{index + 1}번 오디오 제목</label>
            <input
              id={id}
              className={styles.textField}
              type="text"
              value={item.title}
              required
              maxLength={100}
              aria-invalid={invalid}
              aria-describedby={invalid ? `${id}-file content-error` : `${id}-file`}
              onChange={(event) => onAudioTitleChange(item.id, event.target.value)}
            />
            <button
              type="button"
              aria-label={`${item.title || item.originalFileName} 제거`}
              onClick={() => {
                const neighbor = contentAudioFiles[index + 1] ?? contentAudioFiles[index - 1]
                const target = neighbor ? `contentAudioTitle-${neighbor.id}` : 'content-file-picker'
                document.getElementById(target)?.focus()
                onAudioFileRemove(item.id)
              }}
            >
              <Icon src={trashIcon} />
            </button>
            <small id={`${id}-file`}>
              {item.originalFileName} · {formatSize(item.file.size)}
              {item.isSourceVideo && ' · M4A 변환'}
            </small>
          </div>
        )
      })}
    </>
  )
}

type ReviewProps = Pick<Props, 'contentType' | 'contentForm' | 'contentFile' | 'contentAudioFiles'>

function Review({ contentType, contentForm, contentFile, contentAudioFiles }: ReviewProps) {
  return (
    <dl className={styles.review}>
      {contentFile && (
        <div>
          <dt>파일명</dt>
          <dd>{contentFile.name}<small>{formatSize(contentFile.size)}</small></dd>
        </div>
      )}
      {contentType === '비디오' && (
        <div>
          <dt>저장 방식</dt>
          <dd>540p MP4로 압축<small>영상 650kbps · 음성 96kbps · 최대 48MB</small></dd>
        </div>
      )}
      {contentType === '유튜브' && (
        <>
          <div><dt>링크</dt><dd>{contentForm.youtubeUrl.trim()}</dd></div>
          <div><dt>재생</dt><dd>유튜브 플레이어에서 재생</dd></div>
        </>
      )}
      {contentType === '오디오' && (
        <>
          <div>
            <dt>선택 파일</dt>
            <dd>
              {contentAudioFiles.length}개 · 총 {totalAudioSize(contentAudioFiles)}
            </dd>
          </div>
          {contentAudioFiles.map((item, index) => (
            <div key={item.id}>
              <dt>{index + 1}번</dt>
              <dd>
                {item.title}
                <small>{item.originalFileName}{item.isSourceVideo && ' · M4A 변환'}</small>
              </dd>
            </div>
          ))}
          <div>
            <dt>저장 방식</dt>
            <dd>오디오는 원본으로, 영상은 M4A 음원으로 저장해요.</dd>
          </div>
        </>
      )}
    </dl>
  )
}

function ContentAddModal({
  contentType,
  contentForm,
  contentFile,
  contentAudioFiles,
  contentPreview,
  errorMessage,
  convertMessage,
  isContentUploading,
  onClose,
  onSubmit,
  onContentTypeChange,
  onInputChange,
  onFileChange,
  onAudioTitleChange,
  onAudioFileRemove,
}: Props) {
  const [step, setStep] = useState(1)
  const [showTypes, setShowTypes] = useState(false)
  const [urlTouched, setUrlTouched] = useState(false)
  const bodyRef = useRef<HTMLDivElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const type = types.find((item) => item.name === contentType) ?? types[0]
  const isAudio = contentType === '오디오'
  const isYoutube = contentType === '유튜브'
  const steps = ['기본 정보', isYoutube ? '링크 입력' : '파일 첨부', '등록 확인']
  const hasAttachment = Boolean(contentFile || contentAudioFiles.length || contentForm.youtubeUrl)
  const validUrl = isYoutube && Boolean(extractYoutubeVideoId(contentForm.youtubeUrl))
  const audioError = contentAudioFiles.some((item) => !item.title.trim())
    ? '모든 오디오 제목을 입력해 주세요.'
    : contentAudioFiles.some((item) => item.title.trim().length > 100)
      ? '오디오 제목은 100자 이하로 입력해 주세요.'
      : ''
  const validAttachment = isYoutube
    ? validUrl
    : isAudio ? contentAudioFiles.length > 0 && !audioError : Boolean(contentFile)
  const valid = Boolean(contentForm.title.trim()) && (step === 1 || validAttachment)
  const invalidUrl = step === 2 && isYoutube && urlTouched && !validUrl
  const feedback = invalidUrl
    ? '올바른 유튜브 영상 링크를 입력해 주세요.'
    : errorMessage || (step === 2 ? audioError : '')

  useLayoutEffect(() => {
    const body = bodyRef.current
    if (!body) return
    body.scrollTop = 0
    if (!body.contains(document.activeElement)) body.focus({ preventScroll: true })
  }, [step])

  const goToStep = (value: number) => {
    setStep(value)
    setShowTypes(false)
    setUrlTouched(false)
  }

  return (
    <ModalPortal placement="bottom" onEscapeKey={isContentUploading ? undefined : onClose}>
      <form
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-labelledby="content-add-modal-title"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          if (isContentUploading || !valid) return
          if (step < 3) goToStep(step + 1)
          else onSubmit()
        }}
      >
        <header className={styles.header}>
          <div className={styles.heading}>
            <h2 id="content-add-modal-title">기록 추가</h2>
            <button
              className={styles.close}
              type="button"
              aria-label="기록 추가 닫기"
              onClick={onClose}
              disabled={isContentUploading}
            >
              <Icon src={closeIcon} />
            </button>
          </div>
          <ol className={styles.steps} aria-label="기록 추가 단계">
            {steps.map((label, index) => (
              <li
                key={index}
                className={index + 1 < step ? styles.complete : undefined}
                aria-current={step === index + 1 ? 'step' : undefined}
              >
                <span>{index + 1 < step ? <Icon src={checkIcon} /> : index + 1}</span>
                {label}
              </li>
            ))}
          </ol>
        </header>

        <div
          ref={bodyRef}
          className={styles.body}
          role="group"
          aria-label={`${step}단계 ${steps[step - 1]}`}
          tabIndex={-1}
          inert={isContentUploading}
        >
          {step > 1 && (
            <div className={styles.info}>
              <span className={styles.thumb}><Icon src={type.icon} /></span>
              <div className={styles.title}>
                <small>{contentType}</small>
                {contentForm.title.trim()}
              </div>
              <button
                type="button"
                className={styles.link}
                aria-expanded={showTypes}
                aria-controls="content-types"
                onClick={() => setShowTypes(!showTypes)}
              >
                유형 변경
              </button>
            </div>
          )}

          <fieldset id="content-types" hidden={step !== 1 && !showTypes}>
            <legend>기록 유형</legend>
            <div className={styles.types}>
              {types.map(({ name, icon }) => (
                <label key={name} className={contentType === name ? styles.selected : undefined}>
                  <input
                    type="radio"
                    name="contentType"
                    value={name}
                    checked={contentType === name}
                    onChange={(event) => {
                      onContentTypeChange(event)
                      goToStep(1)
                    }}
                  />
                  <Icon src={icon} />
                  {name}
                </label>
              ))}
            </div>
            {hasAttachment && (
              <p className={styles.help}>
                유형을 바꾸면 제목만 유지되고 첨부한 파일이나 링크는 지워집니다.
              </p>
            )}
          </fieldset>

          {step === 1 && (
            <div className={styles.field}>
              <label htmlFor="contentTitle">제목</label>
              <input
                id="contentTitle"
                className={styles.textField}
                type="text"
                name="title"
                value={contentForm.title}
                placeholder="예) 12월 정기 합주"
                required
                onChange={onInputChange}
              />
            </div>
          )}

          {step > 1 && contentPreview && (
            <MediaPreview key={`${step}-${contentPreview}`} src={contentPreview} video={contentType === '비디오'} />
          )}

          {step === 2 && (
            <>
              {isYoutube ? (
                <>
                  <label htmlFor="contentYoutubeUrl">유튜브 링크</label>
                  <input
                    id="contentYoutubeUrl"
                    className={styles.textField}
                    type="url"
                    name="youtubeUrl"
                    value={contentForm.youtubeUrl}
                    placeholder="https://youtu.be/…"
                    required
                    aria-invalid={invalidUrl}
                    aria-describedby="content-help content-error"
                    onBlur={() => setUrlTouched(true)}
                    onChange={onInputChange}
                  />
                </>
              ) : (
                <div className={styles.fileRow}>
                  {contentFile && <span>{contentFile.name}</span>}
                  <button
                    id="content-file-picker"
                    type="button"
                    className={contentFile ? styles.link : styles.picker}
                    onClick={() => fileRef.current?.click()}
                    aria-describedby="content-help content-error"
                  >
                    {!contentFile && <Icon src={type.icon} />}
                    {contentFile ? '파일 변경' : isAudio ? '오디오 파일 추가' : `${contentType} 선택`}
                  </button>
                  <input
                    hidden
                    id="contentFile"
                    ref={fileRef}
                    type="file"
                    accept={type.accept}
                    multiple={isAudio}
                    onChange={onFileChange}
                  />
                </div>
              )}
              <p id="content-help" className={styles.help}>{type.help}</p>
              {isAudio && contentAudioFiles.length > 0 && (
                <AudioEditor
                  contentAudioFiles={contentAudioFiles}
                  onAudioTitleChange={onAudioTitleChange}
                  onAudioFileRemove={onAudioFileRemove}
                />
              )}
            </>
          )}

          {step === 3 && (
            <Review
              contentType={contentType}
              contentForm={contentForm}
              contentFile={contentFile}
              contentAudioFiles={contentAudioFiles}
            />
          )}
        </div>

        <p className={styles.notice} id="content-error" role="alert">{feedback}</p>
        <p className={styles.notice} role="status">{convertMessage}</p>
        <footer className={styles.footer}>
          {step > 1 && (
            <button type="button" disabled={isContentUploading} onClick={() => goToStep(step - 1)}>
              이전
            </button>
          )}
          <button type="submit" disabled={!valid || isContentUploading}>
            {isContentUploading ? '처리 중…' : ['다음', '등록 전 확인', '등록하기'][step - 1]}
          </button>
        </footer>
      </form>
    </ModalPortal>
  )
}

export default ContentAddModal
