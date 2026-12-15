import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { getLoginUser } from '@/entities/session'
import type { Content } from '@/pages/home/model/types'
import { useAudioWaveform } from '@/pages/home/model/useAudioWaveform'
import type { AudioCommentRow, Id } from '@/shared/api/database.types'
import supabase from '@/shared/api/supabase'
import audioNextIcon from '@/shared/assets/images/audio-next.svg'
import audioPauseIcon from '@/shared/assets/images/audio-pause.svg'
import audioPlayIcon from '@/shared/assets/images/audio-play.svg'
import audioPreviousIcon from '@/shared/assets/images/audio-previous.svg'
import closeIcon from '@/shared/assets/images/close.svg'
import commentSendIcon from '@/shared/assets/images/comment-send.svg'
import trashIcon from '@/shared/assets/images/trash.svg'
import { formatDate } from '@/shared/lib/format'
import ModalPortal from '@/shared/ui/ModalPortal'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import useToast from '@/shared/ui/useToast'
import styles from './AudioDetailModal.module.css'

type Props = {
  content: Content
  onClose: () => void
}

const fetchAudioFeedbacks = (audioId: Id) =>
  supabase
    .from('content_audio_comment')
    .select(
      'id, content_audio_id, feedback_time, description, created_at'
    )
    .eq('content_audio_id', audioId)
    .order('feedback_time', { ascending: true })

const formatAudioTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00'

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.floor(seconds % 60)

  return `${String(minutes).padStart(2, '0')}:${String(
    remainingSeconds
  ).padStart(2, '0')}`
}

const parseAudioTime = (timeText: string) => {
  const normalizedTime = timeText.trim()

  if (!/^\d{1,4}:[0-5]\d$/.test(normalizedTime)) return null

  const [minutes, seconds] = normalizedTime.split(':').map(Number)

  return minutes * 60 + seconds
}

function AudioDetailModal({ content, onClose }: Props) {
  const { showToast } = useToast()
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null)
  const shouldAutoPlayAudioRef = useRef(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const timeRef = useRef<HTMLInputElement>(null)
  const textRef = useRef<HTMLTextAreaElement>(null)
  const trackVersion = useRef(0)
  const audioFiles = useMemo(
    () => [...(content.audioFiles ?? [])].sort((a, b) => a.sort_order - b.sort_order),
    [content.audioFiles],
  )

  const [activeAudioIndex, setActiveAudioIndex] = useState(0)
  const [isAudioPlaying, setIsAudioPlaying] = useState(false)
  const [audioCurrentTime, setAudioCurrentTime] = useState(0)
  const [audioDuration, setAudioDuration] = useState(0)
  const [audioFeedbacks, setAudioFeedbacks] = useState<AudioCommentRow[]>([])
  const [feedbackTime, setFeedbackTime] = useState('')
  const [feedbackText, setFeedbackText] = useState('')
  const [feedbackErrorMessage, setFeedbackErrorMessage] = useState('')
  const [isFeedbackLoading, setIsFeedbackLoading] = useState(true)
  const [isFeedbackSubmitting, setIsFeedbackSubmitting] = useState(false)
  const [deletingFeedbackId, setDeletingFeedbackId] = useState<Id | null>(null)
  const [deleteFeedbackTarget, setDeleteFeedbackTarget] = useState<AudioCommentRow | null>(null)
  const [isFeedbackGuideOpen, setIsFeedbackGuideOpen] = useState(false)

  const [selectedId, setSelectedId] = useState<Id | null>(null)
  const [playbackError, setPlaybackError] = useState('')
  const activeAudio = audioFiles[activeAudioIndex] || audioFiles[0]
  const waveform = useAudioWaveform(activeAudio, audioDuration)
  const bars = useMemo(() => waveform?.map((level, index) => (
    <span key={index} style={{ height: `${level}%` }} />
  )), [waveform])
  const audioProgress = audioDuration
    ? Math.min((audioCurrentTime / audioDuration) * 100, 100)
    : 0

  const storageInfo = getLoginUser()
  const isAdmin = storageInfo?.userId === 'admin'
  const [revision, setRevision] = useState(0)
  const addedFeedback = useRef<{ time: number; text: string } | null>(null)

  useLayoutEffect(() => {
    const input = textRef.current
    if (!input) return

    input.style.height = 'auto'
    input.style.height = `${input.scrollHeight}px`
  }, [feedbackText])

  useEffect(() => {
    const audioId = activeAudio?.id

    if (!audioId) return undefined

    let isCancelled = false

    void fetchAudioFeedbacks(audioId).then(({ data, error }) => {
      if (isCancelled) return

      const added = addedFeedback.current
      addedFeedback.current = null
      if (error) {
        console.error(error)
        setFeedbackErrorMessage('구간 피드백을 불러오지 못했습니다.')
        setIsFeedbackLoading(false)
        return
      }

      setAudioFeedbacks(data || [])
      setIsFeedbackLoading(false)
      if (added) {
        const match = data?.filter(item =>
          item.feedback_time === added.time && item.description === added.text
        ).at(-1)
        if (match) setSelectedId(match.id)
      }
    })

    return () => {
      isCancelled = true
    }
  }, [activeAudio?.id, revision])

  useEffect(() => {
    if (selectedId === null || isFeedbackLoading) return
    scrollRef.current?.querySelector('[aria-current="time"]')?.scrollIntoView({
      block: 'nearest',
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
    })
  }, [selectedId, isFeedbackLoading])

  useLayoutEffect(() => {
    if (!shouldAutoPlayAudioRef.current) return

    shouldAutoPlayAudioRef.current = false

    if (audioPlayerRef.current) playAudio(audioPlayerRef.current)
  }, [activeAudioIndex])

  const handleFeedbackTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const timeDigits = event.target.value.replace(/\D/g, '').slice(0, 4)
    const formattedTime =
      timeDigits.length > 2
        ? `${timeDigits.slice(0, 2)}:${timeDigits.slice(2)}`
        : timeDigits

    setFeedbackTime(formattedTime)
    setFeedbackErrorMessage('')
  }

  const handleFeedbackTextChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setFeedbackText(event.target.value)
    setFeedbackErrorMessage('')
  }

  // 선택한 오디오를 단일 플레이어에 연결합니다.
  const changeActiveAudio = (nextAudioIndex: number, shouldPlay = true) => {
    const nextAudio = audioFiles[nextAudioIndex]

    if (!nextAudio) return

    trackVersion.current += 1
    addedFeedback.current = null
    scrollRef.current?.scrollTo({ top: 0 })
    setSelectedId(null)
    setPlaybackError('')
    setIsFeedbackSubmitting(false)
    shouldAutoPlayAudioRef.current = shouldPlay
    setActiveAudioIndex(nextAudioIndex)
    setAudioCurrentTime(0)
    setAudioDuration(0)
    setIsAudioPlaying(false)
    setAudioFeedbacks([])
    setFeedbackTime('')
    setFeedbackText('')
    setFeedbackErrorMessage('')
    setIsFeedbackLoading(true)
    setIsFeedbackGuideOpen(false)
  }

  function playAudio(player: HTMLAudioElement) {
    void player.play().catch(error => {
      if (error.name === 'AbortError' || player !== audioPlayerRef.current) return
      setPlaybackError('오디오를 재생할 수 없어요. 다시 시도해 주세요.')
      setIsAudioPlaying(false)
    })
  }

  const handleAudioPlayPause = () => {
    const audioPlayer = audioPlayerRef.current

    if (!audioPlayer) return

    if (audioPlayer.paused) {
      playAudio(audioPlayer)
      return
    }

    audioPlayer.pause()
  }

  const handleSelectAudio = (audioIndex: number) => {
    if (audioIndex === activeAudioIndex) return

    changeActiveAudio(audioIndex, false)
  }

  const handlePreviousAudio = () => {
    const audioPlayer = audioPlayerRef.current

    if (!audioPlayer) return

    if (audioPlayer.currentTime > 3 || activeAudioIndex === 0) {
      setSelectedId(null)
      audioPlayer.currentTime = 0
      setAudioCurrentTime(0)
      return
    }

    changeActiveAudio(activeAudioIndex - 1, !audioPlayer.paused)
  }

  const handleNextAudio = () => {
    const audioPlayer = audioPlayerRef.current

    if (!audioPlayer || activeAudioIndex >= audioFiles.length - 1) return

    changeActiveAudio(activeAudioIndex + 1, !audioPlayer.paused)
  }

  const handleAudioSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    const audioPlayer = audioPlayerRef.current
    const nextTime = Number(event.target.value)

    if (!audioPlayer || !Number.isFinite(nextTime)) return

    setSelectedId(null)
    audioPlayer.currentTime = nextTime
    setAudioCurrentTime(nextTime)
  }

  const handleAudioMetadataLoaded = () => {
    const duration = (audioPlayerRef.current?.duration ?? 0)

    setAudioDuration(Number.isFinite(duration) ? duration : 0)
  }

  const handleAudioTimeUpdate = () => {
    const currentTime = (audioPlayerRef.current?.currentTime ?? 0)

    setAudioCurrentTime(Number.isFinite(currentTime) ? currentTime : 0)
  }

  const handleAudioEnded = () => {
    setIsAudioPlaying(false)
  }

  // 피드백 시간부터 오디오 재생
  const handlePlayFeedback = (feedback: AudioCommentRow) => {
    const audioPlayer = audioPlayerRef.current
    const nextTime = Number(feedback.feedback_time)

    if (!audioPlayer || !Number.isFinite(nextTime)) return

    const safeTime = audioDuration ? Math.min(nextTime, audioDuration) : nextTime

    setSelectedId(feedback.id)
    audioPlayer.currentTime = safeTime
    setAudioCurrentTime(safeTime)

    playAudio(audioPlayer)
  }

  // 구간 피드백 추가 기능
  const handleAddFeedback = async (event: React.FormEvent) => {
    event.preventDefault()
    if (isFeedbackSubmitting) return

    if (!storageInfo?.userId) {
      setFeedbackErrorMessage('로그인 사용자 정보를 찾을 수 없습니다.')
      return
    }

    if (!activeAudio?.id) {
      setFeedbackErrorMessage('피드백을 등록할 오디오를 찾을 수 없습니다.')
      return
    }

    const feedbackTimeInSeconds = parseAudioTime(feedbackTime)

    if (feedbackTimeInSeconds === null) {
      timeRef.current?.focus()
      setFeedbackErrorMessage('피드백 시간을 MM:SS 형식으로 입력해주세요.')
      return
    }

    if (audioDuration && feedbackTimeInSeconds > audioDuration) {
      timeRef.current?.focus()
      setFeedbackErrorMessage('오디오 재생 시간 안의 구간을 입력해주세요.')
      return
    }

    if (!feedbackText.trim()) {
      textRef.current?.focus()
      setFeedbackErrorMessage('피드백 내용을 입력해주세요.')
      return
    }

    const version = trackVersion.current
    setIsFeedbackSubmitting(true)

    const { error } = await supabase.from('content_audio_comment').insert([
      {
        content_audio_id: activeAudio.id,
        feedback_time: feedbackTimeInSeconds,
        description: feedbackText.trim(),
      },
    ])

    if (version !== trackVersion.current) return
    if (error) {
      console.error(error)
      setFeedbackErrorMessage('구간 피드백 등록에 실패했습니다.')
      setIsFeedbackSubmitting(false)
      return
    }

    setFeedbackTime('')
    setFeedbackText('')
    setFeedbackErrorMessage('')
    setIsFeedbackSubmitting(false)

    addedFeedback.current = { time: feedbackTimeInSeconds, text: feedbackText.trim() }
    setRevision(value => value + 1)
  }

  const handleOpenFeedbackDeleteModal = (feedback: AudioCommentRow) => {
    if (!isAdmin) return

    setDeleteFeedbackTarget(feedback)
    setFeedbackErrorMessage('')
  }

  const handleCloseFeedbackDeleteModal = () => {
    if (deletingFeedbackId !== null) return

    setDeleteFeedbackTarget(null)
  }

  // 구간 피드백 삭제 기능 (관리자용)
  const handleDeleteFeedback = async () => {
    if (!isAdmin || !deleteFeedbackTarget || deletingFeedbackId !== null) return

    setDeletingFeedbackId(deleteFeedbackTarget.id)
    setFeedbackErrorMessage('')

    const { error } = await supabase
      .from('content_audio_comment')
      .delete()
      .eq('id', deleteFeedbackTarget.id)
      .eq('content_audio_id', activeAudio.id)

    if (error) {
      console.error(error)
      setFeedbackErrorMessage('구간 피드백 삭제에 실패했습니다.')
      setDeletingFeedbackId(null)
      setDeleteFeedbackTarget(null)
      return
    }

    setDeletingFeedbackId(null)
    setDeleteFeedbackTarget(null)
    setIsFeedbackGuideOpen(false)

    if (selectedId === deleteFeedbackTarget.id) setSelectedId(null)
    setRevision(value => value + 1)

    showToast('구간 피드백이 삭제되었습니다.')
  }

  return (
    <>
      <ModalPortal placement="bottom" onEscapeKey={onClose}>
        <div
          className={styles.sheet}
          role="dialog"
          aria-modal="true"
          aria-labelledby="audio-detail-title"
        >
          <header className={styles.header}>
            <div>
              <h2 id="audio-detail-title">{content.title}</h2>
              <time>{formatDate(content.created_at)}</time>
            </div>
            <button
              type="button"
              className={styles.close}
              onClick={onClose}
              aria-label="오디오 상세 모달 닫기"
            >
              <img src={closeIcon} alt="" />
            </button>
          </header>

          {activeAudio ? (
            <>
              <section className={styles.player} aria-label="현재 재생 오디오">
                <audio
                  key={activeAudio.id}
                  ref={audioPlayerRef}
                  preload="metadata"
                  src={activeAudio.file_url}
                  onLoadedMetadata={handleAudioMetadataLoaded}
                  onDurationChange={handleAudioMetadataLoaded}
                  onTimeUpdate={handleAudioTimeUpdate}
                  onPlay={() => {
                    setIsAudioPlaying(true)
                    setPlaybackError('')
                  }}
                  onPause={() => setIsAudioPlaying(false)}
                  onEnded={handleAudioEnded}
                  onError={() => {
                    setIsAudioPlaying(false)
                    setPlaybackError('오디오를 불러오지 못했어요.')
                  }}
                />
                <div className={styles.track}>
                  <strong aria-live="polite">{activeAudio.title}</strong>
                  <span>{activeAudioIndex + 1} / {audioFiles.length}</span>
                </div>

                <div
                  className={styles.timeline}
                  style={{ '--audio-progress': `${audioProgress}%` }}
                >
                  <div className={styles.signal} aria-hidden="true">
                    {bars}
                  </div>
                  <div className={styles.played} aria-hidden="true">
                    {bars}
                  </div>
                  {audioDuration > 0 && audioFeedbacks.map(feedback => (
                    <span
                      key={feedback.id}
                      className={styles.marker}
                      style={{ left: `${Math.min(100, feedback.feedback_time / audioDuration * 100)}%` }}
                      aria-hidden="true"
                    />
                  ))}
                  <span className={styles.needle} aria-hidden="true" />
                  <input
                    type="range"
                    min="0"
                    max={audioDuration || 1}
                    step="0.1"
                    value={audioCurrentTime}
                    disabled={!audioDuration}
                    onChange={handleAudioSeek}
                    aria-label={`${activeAudio.title} 재생 위치`}
                    aria-valuetext={`${formatAudioTime(audioCurrentTime)} / ${formatAudioTime(audioDuration)}`}
                  />
                </div>
                <div className={styles.times}>
                  <time>{formatAudioTime(audioCurrentTime)}</time>
                  <time>{formatAudioTime(audioDuration)}</time>
                </div>
                <div className={styles.transport}>
                  <button
                    type="button"
                    onClick={handlePreviousAudio}
                    aria-label="이전 오디오 또는 처음으로 이동"
                  >
                    <img src={audioPreviousIcon} alt="" />
                  </button>
                  <button
                    type="button"
                    className={styles.play}
                    onClick={handleAudioPlayPause}
                    aria-label={isAudioPlaying ? '오디오 일시정지' : '오디오 재생'}
                  >
                    <img src={isAudioPlaying ? audioPauseIcon : audioPlayIcon} alt="" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextAudio}
                    disabled={activeAudioIndex >= audioFiles.length - 1}
                    aria-label="다음 오디오"
                  >
                    <img src={audioNextIcon} alt="" />
                  </button>
                </div>
                {playbackError && <p className={styles.error} role="alert">{playbackError}</p>}
              </section>

              <div className={styles.body} ref={scrollRef}>
                <section aria-labelledby="audio-feedback-title">
                  <div className={styles.subhead}>
                    <h3 id="audio-feedback-title">
                      구간 피드백 <span>{audioFeedbacks.length}</span>
                    </h3>
                    <button
                      type="button"
                      className={styles.help}
                      onClick={() => setIsFeedbackGuideOpen(open => !open)}
                      aria-label="구간 피드백 사용법"
                      aria-expanded={isFeedbackGuideOpen}
                      aria-controls="audio-feedback-play-guide"
                    >
                      사용법
                    </button>
                  </div>
                  <p
                    className={styles.guide}
                    id="audio-feedback-play-guide"
                    hidden={!isFeedbackGuideOpen}
                  >
                    피드백을 누르면 그 시점부터 재생돼요. 아래에 숫자 네 자리를 입력하면
                    분과 초로 바뀝니다. 0130 → 01:30
                  </p>
                  {isFeedbackLoading ? (
                    <p role="status" className={styles.empty}>구간 피드백을 불러오는 중입니다.</p>
                  ) : audioFeedbacks.length ? (
                    <ol className={styles.list}>
                      {audioFeedbacks.map(feedback => {
                        const time = formatAudioTime(Number(feedback.feedback_time))
                        const selected = selectedId === feedback.id
                        return (
                          <li key={feedback.id} className={styles.row} data-selected={selected}>
                            <button
                              type="button"
                              className={styles.jump}
                              onClick={() => handlePlayFeedback(feedback)}
                              aria-current={selected ? 'time' : undefined}
                              aria-label={`${time}부터 재생. ${feedback.description}`}
                            >
                              <time>{time}</time>
                              <span>{feedback.description}</span>
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                className={styles.remove}
                                onClick={() => handleOpenFeedbackDeleteModal(feedback)}
                                disabled={deletingFeedbackId === feedback.id}
                                aria-label={`${time} 구간 피드백 삭제`}
                              >
                                <img src={trashIcon} alt="" />
                              </button>
                            )}
                          </li>
                        )
                      })}
                    </ol>
                  ) : (
                    <p className={styles.empty}>아직 이 곡에 남긴 피드백이 없어요.</p>
                  )}
                </section>

                <section className={styles.tracks} aria-labelledby="audio-list-title">
                  <div className={styles.subhead}>
                    <h3 id="audio-list-title">오디오 목록 <span>{audioFiles.length}</span></h3>
                  </div>
                  <ol className={styles.list}>
                    {audioFiles.map((file, index) => {
                      const current = index === activeAudioIndex
                      return (
                        <li key={file.id}>
                          <button
                            type="button"
                            className={styles.item}
                            onClick={() => handleSelectAudio(index)}
                            aria-current={current ? 'true' : undefined}
                          >
                            <span className={styles.index}>{String(index + 1).padStart(2, '0')}</span>
                            <span>{file.title}</span>
                            {current && (
                              <span className={styles.state}>
                                {isAudioPlaying ? '재생 중' : '선택됨'}
                              </span>
                            )}
                          </button>
                        </li>
                      )
                    })}
                  </ol>
                </section>
              </div>

              <form className={styles.form} onSubmit={handleAddFeedback}>
                <div className={styles.editor}>
                  <input
                    ref={timeRef}
                    type="text"
                    inputMode="numeric"
                    value={feedbackTime}
                    placeholder="MM:SS"
                    maxLength={5}
                    onChange={handleFeedbackTimeChange}
                    aria-label="피드백 시간"
                    aria-describedby="audio-feedback-play-guide"
                    disabled={isFeedbackSubmitting}
                  />
                  <textarea
                    ref={textRef}
                    rows={1}
                    value={feedbackText}
                    placeholder="피드백 남기기"
                    onChange={handleFeedbackTextChange}
                    aria-label="피드백 내용"
                    disabled={isFeedbackSubmitting}
                  />
                  <button
                    type="submit"
                    className={styles.send}
                    disabled={isFeedbackSubmitting}
                    aria-label="구간 피드백 등록"
                    aria-busy={isFeedbackSubmitting}
                  >
                    {isFeedbackSubmitting ? '…' : <img src={commentSendIcon} alt="" />}
                  </button>
                </div>
                {feedbackErrorMessage && (
                  <p className={styles.error} role="alert">{feedbackErrorMessage}</p>
                )}
              </form>
            </>
          ) : (
            <p className={styles.empty}>등록된 오디오가 없습니다.</p>
          )}
        </div>
      </ModalPortal>

      {deleteFeedbackTarget && (
        <PlaceResultModal
          type="confirm"
          title="삭제 확인"
          message="선택한 구간 피드백을 삭제하시겠습니까?"
          confirmText="삭제"
          cancelText="취소"
          onClose={handleCloseFeedbackDeleteModal}
          onConfirm={handleDeleteFeedback}
        />
      )}
    </>
  )
}

export default AudioDetailModal
