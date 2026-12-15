import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { getLoginUser } from '@/entities/session'
import type { Content } from '@/pages/home/model/types'
import type { Id, YoutubeChapterRow } from '@/shared/api/database.types'
import supabase from '@/shared/api/supabase'
import chevronIcon from '@/shared/assets/images/chevron-right.svg'
import closeIcon from '@/shared/assets/images/close.svg'
import trashIcon from '@/shared/assets/images/trash.svg'
import { errorDetails } from '@/shared/lib/error'
import { formatDate } from '@/shared/lib/format'
import ModalPortal from '@/shared/ui/ModalPortal'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import useToast from '@/shared/ui/useToast'
import styles from './YoutubeDetailModal.module.css'

type Props = {
  content: Content
  onClose: () => void
}

const PLAYBACK_RATES = [0.75, 1, 1.25]
const YOUTUBE_IFRAME_API_URL = 'https://www.youtube.com/iframe_api'

let youtubeIframeApiPromise: Promise<typeof YT> | null = null

const formatYoutubeTime = (seconds: number) => {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00'

  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = Math.floor(seconds % 60)

  return (
    String(minutes).padStart(2, '0') +
    ':' +
    String(remainingSeconds).padStart(2, '0')
  )
}

const formatChapterTimeInput = (value: string) => {
  const timeDigits = value.replace(/\D/g, '').slice(0, 4)

  return timeDigits.length > 2
    ? timeDigits.slice(0, 2) + ':' + timeDigits.slice(2)
    : timeDigits
}

const parseChapterTime = (timeText: string) => {
  const normalizedTime = timeText.trim()

  if (!/^\d{1,4}:[0-5]\d$/.test(normalizedTime)) return null

  const [minutes, seconds] = normalizedTime.split(':').map(Number)

  return minutes * 60 + seconds
}

const fetchYoutubeChapters = (youtubeContentId: Id) =>
  supabase
    .from('content_youtube_chapter')
    .select(
      'id, content_youtube_id, title, start_time_seconds, end_time_seconds, sort_order, created_at'
    )
    .eq('content_youtube_id', youtubeContentId)
    .order('start_time_seconds', { ascending: true })

const loadYoutubeIframeApi = () => {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  if (youtubeIframeApiPromise) return youtubeIframeApiPromise

  youtubeIframeApiPromise = new Promise<typeof YT>((resolve, reject) => {
    const previousReadyHandler = window.onYouTubeIframeAPIReady

    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousReadyHandler === 'function') {
        previousReadyHandler()
      }

      resolve(window.YT)
    }

    const existingScript = document.querySelector(
      `script[src="${YOUTUBE_IFRAME_API_URL}"]`
    )

    if (existingScript) {
      existingScript.addEventListener(
        'error',
        () => {
          youtubeIframeApiPromise = null
          reject(new Error('유튜브 플레이어 API를 불러오지 못했습니다.'))
        },
        { once: true }
      )
      return
    }

    const script = document.createElement('script')

    script.src = YOUTUBE_IFRAME_API_URL
    script.async = true
    script.addEventListener(
      'error',
      () => {
        youtubeIframeApiPromise = null
        reject(new Error('유튜브 플레이어 API를 불러오지 못했습니다.'))
      },
      { once: true }
    )
    document.head.appendChild(script)
  })

  return youtubeIframeApiPromise
}

function YoutubeDetailModal({ content, onClose }: Props) {
  const { showToast } = useToast()
  const youtubePlayerHostRef = useRef<HTMLDivElement | null>(null)
  const youtubePlayerRef = useRef<YT.Player | null>(null)
  const isSeekingRef = useRef(false)
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const addedStartRef = useRef<number | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const youtubeContent = content.youtubeContent
  const videoId = youtubeContent?.video_id || ''

  const [isPlayerReady, setIsPlayerReady] = useState(false)
  const [playerErrorMessage, setPlayerErrorMessage] = useState('')
  const [chapters, setChapters] = useState<YoutubeChapterRow[]>([])
  const [chapterErrorMessage, setChapterErrorMessage] = useState('')
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(
    Number(youtubeContent?.duration_seconds) || 0
  )
  const [activeChapterIndex, setActiveChapterIndex] = useState(0)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [isChapterTesting, setIsChapterTesting] = useState(false)
  const [isChapterLooping, setIsChapterLooping] = useState(false)
  const [chapterTitle, setChapterTitle] = useState('')
  const [chapterStartTime, setChapterStartTime] = useState('')
  const [chapterEndTime, setChapterEndTime] = useState('')
  const [chapterFormErrorMessage, setChapterFormErrorMessage] = useState('')
  const [isChapterSubmitting, setIsChapterSubmitting] = useState(false)
  const [deletingChapterId, setDeletingChapterId] = useState<Id | null>(null)
  const [deleteChapterTarget, setDeleteChapterTarget] = useState<Pick<YoutubeChapterRow, 'id' | 'title'> | null>(null)

  const storageInfo = getLoginUser()
  const isAdmin = storageInfo?.userId === 'admin'

  const navigationChapters = useMemo(() => {
    if (chapters.length > 0) return chapters

    return [
      {
        id: 'whole-youtube',
        title: '전체 영상',
        start_time_seconds: 0,
        end_time_seconds: duration,
      },
    ]
  }, [chapters, duration])

  const activeChapter =
    navigationChapters[activeChapterIndex] || navigationChapters[0]
  const activeChapterStart = Number(activeChapter?.start_time_seconds) || 0
  const activeChapterEnd = Number(activeChapter?.end_time_seconds) || duration
  const canPlay = isPlayerReady && !playerErrorMessage
  const chapterBoundaries = useMemo(() => {
    const points = chapters.flatMap(chapter => [
      Number(chapter.start_time_seconds),
      Number(chapter.end_time_seconds),
    ])
    return [...new Set(points)].filter(point => point > 0 && point < duration)
  }, [chapters, duration])

  const currentProgress = duration
    ? Math.min(Math.max((currentTime / duration) * 100, 0), 100)
    : 0
  const activeChapterStartPercent = duration
    ? Math.min(Math.max((activeChapterStart / duration) * 100, 0), 100)
    : 0
  const activeChapterEndPercent = duration
    ? Math.min(Math.max((activeChapterEnd / duration) * 100, 0), 100)
    : 0

  useEffect(() => {
    if (!youtubeContent?.id) return undefined

    let isCancelled = false

    void fetchYoutubeChapters(youtubeContent.id).then(({ data, error }) => {
      if (isCancelled) return

      if (error) {
        console.error('유튜브 구간 조회 실패:', error)
        setChapterErrorMessage('등록된 곡 구간을 불러오지 못했습니다.')
        return
      }

      setChapters(data || [])
    })

    return () => {
      isCancelled = true
    }
  }, [youtubeContent?.id])

  useEffect(() => {
    if (!videoId || !youtubePlayerHostRef.current) return undefined

    let isCancelled = false
    let createdPlayer: YT.Player | null = null

    setIsPlayerReady(false)
    setPlayerErrorMessage('')

    void loadYoutubeIframeApi()
      .then((youtubeApi) => {
        if (isCancelled || !youtubePlayerHostRef.current) return

        createdPlayer = new youtubeApi.Player(youtubePlayerHostRef.current, {
          width: '100%',
          height: '100%',
          videoId,
          host: 'https://www.youtube-nocookie.com',
          playerVars: {
            playsinline: 1,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event: YT.PlayerEvent) => {
              if (isCancelled) {
                event.target.destroy()
                return
              }

              youtubePlayerRef.current = event.target
              const nextDuration = Number(event.target.getDuration())

              if (Number.isFinite(nextDuration) && nextDuration > 0) {
                setDuration(nextDuration)
              }

              setIsPlayerReady(true)
            },
            onPlaybackRateChange: (event: YT.OnPlaybackRateChangeEvent) => {
              const nextPlaybackRate = Number(event.data)

              if (Number.isFinite(nextPlaybackRate)) {
                setPlaybackRate(nextPlaybackRate)
              }
            },
            onError: (event: YT.OnErrorEvent) => {
              console.error('유튜브 플레이어 오류:', event.data)
              setPlayerErrorMessage(
                '유튜브 영상을 재생하지 못했습니다. 영상 공개 설정을 확인해주세요.'
              )
            },
          },
        })
      })
      .catch((error: unknown) => {
        if (isCancelled) return

        console.error('유튜브 플레이어 초기화 실패:', error)
        setPlayerErrorMessage('유튜브 플레이어를 불러오지 못했습니다.')
      })

    return () => {
      isCancelled = true
      setIsPlayerReady(false)
      youtubePlayerRef.current = null

      if (createdPlayer?.destroy) {
        createdPlayer.destroy()
      }
    }
  }, [videoId])

  useEffect(() => {
    if (!isPlayerReady) return undefined

    const updatePlaybackState = () => {
      const player = youtubePlayerRef.current

      if (!player?.getCurrentTime || isSeekingRef.current) return

      try {
        const nextTime = Number(player.getCurrentTime()) || 0
        const nextDuration = Number(player.getDuration()) || 0

        if (nextDuration > 0 && Math.abs(nextDuration - duration) > 0.5) {
          setDuration(nextDuration)
        }

        if (
          isChapterLooping &&
          activeChapterEnd > activeChapterStart &&
          nextTime >= activeChapterEnd - 0.1
        ) {
          player.seekTo(activeChapterStart, true)
          player.playVideo()
          setCurrentTime(activeChapterStart)
          return
        }

        if (
          isChapterTesting &&
          activeChapterEnd > activeChapterStart &&
          nextTime >= activeChapterEnd - 0.1
        ) {
          player.pauseVideo()
          player.seekTo(activeChapterEnd, true)
          setCurrentTime(activeChapterEnd)
          setIsChapterTesting(false)
          return
        }

        setCurrentTime(nextTime)
        // 종료 지점과 다음 곡의 시작이 같아도 멈춘 구간을 그대로 표시합니다.
        if (nextTime === activeChapterEnd && player.getPlayerState() === window.YT.PlayerState.PAUSED) {
          return
        }

        let nextActiveChapterIndex = 0

        navigationChapters.forEach((chapter, index) => {
          if (nextTime >= Number(chapter.start_time_seconds || 0)) {
            nextActiveChapterIndex = index
          }
        })

        setActiveChapterIndex(nextActiveChapterIndex)
      } catch (caught) {
        const error = errorDetails(caught)
        console.warn('유튜브 재생 상태 조회 실패:', error)
      }
    }

    const playbackTimer = window.setInterval(updatePlaybackState, 200)

    return () => {
      window.clearInterval(playbackTimer)
    }
  }, [
    activeChapterEnd,
    activeChapterStart,
    duration,
    isChapterLooping,
    isChapterTesting,
    isPlayerReady,
    navigationChapters,
  ])

  useLayoutEffect(() => {
    if (isEditing) {
      titleRef.current?.focus()
      titleRef.current?.form?.scrollIntoView({ block: 'nearest' })
    } else if (addedStartRef.current !== null) {
      const button = listRef.current?.querySelector<HTMLButtonElement>(
        `button[data-start="${addedStartRef.current}"]`
      )
      addedStartRef.current = null
      button?.focus({ preventScroll: true })
      button?.scrollIntoView({ block: 'nearest' })
    }
  }, [isEditing])

  const toggleEditor = () => {
    if (isChapterSubmitting) return
    setChapterFormErrorMessage('')
    setIsEditing(!isEditing)
    if (isEditing) addButtonRef.current?.focus()
  }

  const seekYoutube = (time: number, shouldPlay = false) => {
    const player = youtubePlayerRef.current

    if (!isPlayerReady || !player?.seekTo || !Number.isFinite(time)) return

    const safeTime = duration ? Math.min(Math.max(time, 0), duration) : time

    player.seekTo(safeTime, true)
    setCurrentTime(safeTime)

    let nextActiveChapterIndex = 0

    navigationChapters.forEach((chapter, index) => {
      if (safeTime >= Number(chapter.start_time_seconds || 0)) {
        nextActiveChapterIndex = index
      }
    })

    setActiveChapterIndex(nextActiveChapterIndex)

    if (shouldPlay) player.playVideo()
  }

  const handleTimelineSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const time = event.currentTarget.valueAsNumber
    if (isSeekingRef.current) {
      // 드래그 중에는 시간만 미리 표시하고, 놓을 때 한 번만 영상을 이동합니다.
      setCurrentTime(time)
      return
    }
    seekTimeline(time)
  }

  const seekTimeline = (time: number) => {
    const playing = youtubePlayerRef.current?.getPlayerState() === window.YT.PlayerState.PLAYING
    seekYoutube(time, playing)
  }

  const handleChapterSelect = (chapterIndex: number) => {
    const chapter = navigationChapters[chapterIndex]

    if (!chapter || !isPlayerReady) return

    youtubePlayerRef.current?.pauseVideo?.()
    setIsChapterTesting(false)
    setIsChapterLooping(false)
    setActiveChapterIndex(chapterIndex)
    seekYoutube(Number(chapter.start_time_seconds) || 0)
  }

  const handlePlaybackRateSelect = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const nextPlaybackRate = Number(event.target.value)

    youtubePlayerRef.current?.setPlaybackRate?.(nextPlaybackRate)
    setPlaybackRate(nextPlaybackRate)
  }

  const handleChapterTest = () => {
    const player = youtubePlayerRef.current

    if (
      !isPlayerReady ||
      !player ||
      activeChapterEnd <= activeChapterStart
    ) {
      return
    }

    if (isChapterTesting) {
      player.pauseVideo()
      setIsChapterTesting(false)
      return
    }

    setIsChapterLooping(false)
    setIsChapterTesting(true)
    seekYoutube(activeChapterStart, true)
  }

  const handleChapterLoopToggle = () => {
    if (!isPlayerReady) return

    if (isChapterLooping) {
      youtubePlayerRef.current?.pauseVideo?.()
      setIsChapterLooping(false)
      return
    }

    if (activeChapterEnd <= activeChapterStart) return

    setIsChapterTesting(false)
    setIsChapterLooping(true)
    seekYoutube(activeChapterStart, true)
  }

  const handleChapterTitleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setChapterTitle(event.target.value)
    setChapterFormErrorMessage('')
  }

  const handleChapterStartTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setChapterStartTime(formatChapterTimeInput(event.target.value))
    setChapterFormErrorMessage('')
  }

  const handleChapterEndTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setChapterEndTime(formatChapterTimeInput(event.target.value))
    setChapterFormErrorMessage('')
  }

  const handleAddChapter = async (event: React.FormEvent) => {
    event.preventDefault()
    if (isChapterSubmitting || !canPlay) return

    if (!youtubeContent?.id) {
      setChapterFormErrorMessage('유튜브 데이터를 찾을 수 없습니다.')
      return
    }

    const normalizedTitle = chapterTitle.trim()
    const startTimeInSeconds = parseChapterTime(chapterStartTime)
    const endTimeInSeconds = parseChapterTime(chapterEndTime)

    if (!normalizedTitle) {
      setChapterFormErrorMessage('곡 구간 제목을 입력해주세요.')
      return
    }

    if (normalizedTitle.length > 100) {
      setChapterFormErrorMessage('곡 구간 제목은 100자 이하로 입력해주세요.')
      return
    }

    if (startTimeInSeconds === null || endTimeInSeconds === null) {
      setChapterFormErrorMessage(
        '시작과 종료 시간을 MM:SS 형식으로 입력해주세요.'
      )
      return
    }

    if (endTimeInSeconds <= startTimeInSeconds) {
      setChapterFormErrorMessage(
        '종료 시간은 시작 시간보다 뒤여야 합니다.'
      )
      return
    }

    if (duration && endTimeInSeconds > duration) {
      setChapterFormErrorMessage(
        '종료 시간은 유튜브 영상 전체 길이를 넘을 수 없습니다.'
      )
      return
    }

    const hasOverlappingChapter = chapters.some((chapter) => {
      const savedStartTime = Number(chapter.start_time_seconds)
      const savedEndTime = Number(chapter.end_time_seconds)

      return (
        startTimeInSeconds < savedEndTime &&
        endTimeInSeconds > savedStartTime
      )
    })

    if (hasOverlappingChapter) {
      setChapterFormErrorMessage(
        '이미 등록된 곡 구간과 시간이 겹칩니다.'
      )
      return
    }

    setIsChapterSubmitting(true)
    setChapterFormErrorMessage('')

    const nextSortOrder =
      Math.max(
        -1,
        ...chapters.map((chapter) => Number(chapter.sort_order) || 0)
      ) + 1
    const { error } = await supabase
      .from('content_youtube_chapter')
      .insert([
        {
          content_youtube_id: youtubeContent.id,
          title: normalizedTitle,
          start_time_seconds: startTimeInSeconds,
          end_time_seconds: endTimeInSeconds,
          sort_order: nextSortOrder,
        },
      ])

    if (error) {
      console.error('유튜브 곡 구간 등록 실패:', error)
      setChapterFormErrorMessage(
        '곡 구간 등록에 실패했습니다. 테이블 설정을 확인해주세요.'
      )
      setIsChapterSubmitting(false)
      return
    }

    const { data, error: chapterRefreshError } =
      await fetchYoutubeChapters(youtubeContent.id)

    if (chapterRefreshError) {
      console.error('유튜브 곡 구간 새로고침 실패:', chapterRefreshError)
      setChapterFormErrorMessage(
        '곡 구간은 등록됐지만 목록을 새로고침하지 못했습니다.'
      )
      setIsChapterSubmitting(false)
      return
    }

    setChapters(data || [])
    addedStartRef.current = startTimeInSeconds
    setIsEditing(false)
    setChapterTitle('')
    setChapterStartTime('')
    setChapterEndTime('')
    setIsChapterSubmitting(false)
    showToast('곡 구간이 등록되었습니다.')
  }

  const handleOpenChapterDeleteModal = (chapter: Pick<YoutubeChapterRow, 'id' | 'title'>) => {
    if (!isAdmin) return

    setDeleteChapterTarget(chapter)
    setChapterErrorMessage('')
  }

  const handleCloseChapterDeleteModal = () => {
    if (deletingChapterId !== null) return

    setDeleteChapterTarget(null)
  }

  const handleDeleteChapter = async () => {
    if (!isAdmin || !deleteChapterTarget || !youtubeContent?.id || deletingChapterId !== null) return

    setDeletingChapterId(deleteChapterTarget.id)
    setChapterErrorMessage('')

    const { error } = await supabase
      .from('content_youtube_chapter')
      .delete()
      .eq('id', deleteChapterTarget.id)
      .eq('content_youtube_id', youtubeContent.id)

    if (error) {
      console.error('유튜브 곡 구간 삭제 실패:', error)
      setChapterErrorMessage('곡 구간 삭제에 실패했습니다.')
      setDeletingChapterId(null)
      setDeleteChapterTarget(null)
      return
    }

    const deletedChapterId = deleteChapterTarget.id

    setChapters((currentChapters) =>
      currentChapters.filter((chapter) => chapter.id !== deletedChapterId)
    )
    youtubePlayerRef.current?.pauseVideo?.()
    setActiveChapterIndex(0)
    setIsChapterTesting(false)
    setIsChapterLooping(false)
    setDeletingChapterId(null)
    setDeleteChapterTarget(null)
    showToast('곡 구간이 삭제되었습니다.')
  }

  return (
    <>
      <ModalPortal placement="bottom" onEscapeKey={isEditing ? toggleEditor : onClose}>
        <div
          className={styles.sheet}
          data-editing={isEditing}
          role="dialog"
          aria-modal="true"
          aria-labelledby="youtube-detail-title"
        >
          <header className={styles.header}>
            <div>
              <h2 id="youtube-detail-title">{content.title}</h2>
              <time>{formatDate(content.created_at)}</time>
            </div>
            <button type="button" className={styles.close} onClick={onClose} aria-label="유튜브 상세 모달 닫기">
              <img src={closeIcon} alt="" />
            </button>
          </header>

          {videoId ? (
            <>
              <section className={styles.player} aria-label="유튜브 플레이어">
                <div className={styles.screen}>
                  <div ref={youtubePlayerHostRef} />
                </div>
                {playerErrorMessage && <p className={styles.error} role="alert">{playerErrorMessage}</p>}

                <div className={styles.readout}>
                  <strong>{activeChapter.title}</strong>
                  <span className={styles.clock}>
                    <time>{formatYoutubeTime(currentTime)}</time>
                    {' / '}
                    <time>{formatYoutubeTime(duration)}</time>
                  </span>
                </div>
                <div className={styles.timeline} style={{ '--progress': `${currentProgress}%` }}>
                  <div className={styles.track} aria-hidden="true">
                    <span className={styles.progress} />
                    {chapters.length > 0 && (
                      <span
                        className={styles.range}
                        style={{
                          left: `${activeChapterStartPercent}%`,
                          width: `${Math.max(activeChapterEndPercent - activeChapterStartPercent, 0)}%`,
                        }}
                      />
                    )}
                    {chapterBoundaries.map(point => (
                      <span
                        key={point}
                        className={styles.marker}
                        style={{ left: `${point / duration * 100}%` }}
                      />
                    ))}
                  </div>
                  <span className={styles.needle} aria-hidden="true" />
                  <input
                    type="range"
                    min="0"
                    max={duration || 1}
                    step="0.1"
                    disabled={!canPlay || !duration}
                    value={currentTime}
                    onChange={handleTimelineSelect}
                    onPointerDown={event => {
                      if (!event.isPrimary || event.button !== 0) return
                      event.currentTarget.setPointerCapture(event.pointerId)
                      isSeekingRef.current = true
                    }}
                    onPointerUp={event => {
                      if (!event.isPrimary || !isSeekingRef.current) return
                      isSeekingRef.current = false
                      seekTimeline(event.currentTarget.valueAsNumber)
                    }}
                    onLostPointerCapture={() => { isSeekingRef.current = false }}
                    aria-label="유튜브 재생 위치"
                    aria-valuetext={`${formatYoutubeTime(currentTime)} / ${formatYoutubeTime(duration)}`}
                  />
                </div>
              </section>

              {!isEditing && (
                <div className={styles.practice} role="group" aria-label="선택 구간 연습">
                  <button
                    type="button"
                    onClick={handleChapterLoopToggle}
                    aria-pressed={isChapterLooping}
                    disabled={!canPlay || activeChapterEnd <= activeChapterStart}
                  >
                    <span className={styles.loopIcon} aria-hidden="true" />
                    {isChapterLooping ? '반복 중' : '구간 반복'}
                  </button>
                  <label className={styles.speed}>
                    <select disabled={!canPlay} value={playbackRate} onChange={handlePlaybackRateSelect} aria-label="재생 속도">
                      {PLAYBACK_RATES.map(rate => (
                        <option key={rate} value={rate}>{rate}×</option>
                      ))}
                    </select>
                    <img src={chevronIcon} alt="" />
                  </label>
                  <button
                    type="button"
                    onClick={handleChapterTest}
                    aria-pressed={isChapterTesting}
                    disabled={!canPlay || activeChapterEnd <= activeChapterStart}
                  >
                    <span className={styles.runIcon} aria-hidden="true" />
                    {isChapterTesting ? '재생 중지' : '구간 재생'}
                  </button>
                </div>
              )}

              <section className={styles.chapters} aria-labelledby="youtube-chapter-heading">
                <div className={styles.heading}>
                  <h3 id="youtube-chapter-heading">
                    {isEditing ? '구간 추가' : '곡 구간'}
                    {!isEditing && chapters.length > 0 && <span> {chapters.length}</span>}
                  </h3>
                  <button
                    ref={addButtonRef}
                    type="button"
                    className={styles.add}
                    aria-expanded={isEditing}
                    aria-controls="youtube-chapter-body"
                    onClick={toggleEditor}
                    disabled={isChapterSubmitting}
                  >
                    {!isEditing && <span className={styles.plus} aria-hidden="true" />}
                    {isEditing ? '취소' : '구간 추가'}
                  </button>
                </div>

                <div id="youtube-chapter-body" className={styles.body} key={isEditing ? 'editor' : 'list'}>
                  {isEditing ? (
                    <form className={styles.editor} onSubmit={handleAddChapter}>
                      <label>
                        구간 제목
                        <input
                          id="youtube-chapter-title"
                          ref={titleRef}
                          type="text"
                          value={chapterTitle}
                          placeholder="예) 마지막 후렴"
                          maxLength={100}
                          onChange={handleChapterTitleChange}
                          disabled={isChapterSubmitting}
                        />
                      </label>
                      <div className={styles.fields}>
                        <label>
                          시작 시간
                          <input
                            inputMode="numeric"
                            id="youtube-chapter-start-time"
                            value={chapterStartTime}
                            placeholder="MM:SS"
                            maxLength={5}
                            onChange={handleChapterStartTimeChange}
                            disabled={isChapterSubmitting}
                          />
                        </label>
                        <label>
                          종료 시간
                          <input
                            inputMode="numeric"
                            id="youtube-chapter-end-time"
                            value={chapterEndTime}
                            placeholder="MM:SS"
                            maxLength={5}
                            onChange={handleChapterEndTimeChange}
                            disabled={isChapterSubmitting}
                          />
                        </label>
                      </div>
                      {chapterFormErrorMessage ? (
                        <p className={styles.error} role="alert">{chapterFormErrorMessage}</p>
                      ) : (
                        <p>숫자 네 자리를 입력하면 0130이 01:30으로 바뀝니다.</p>
                      )}
                      <button type="submit" disabled={isChapterSubmitting || !canPlay}>
                        {isChapterSubmitting ? '등록 중…' : '구간 추가'}
                      </button>
                    </form>
                  ) : (
                    <ol className={styles.list} ref={listRef}>
                      {navigationChapters.map((chapter, index) => (
                        <li key={chapter.id} data-selected={chapter.id === activeChapter.id}>
                          <button
                            type="button"
                            className={styles.chapter}
                            disabled={!canPlay}
                            data-start={chapter.start_time_seconds}
                            onClick={() => handleChapterSelect(index)}
                            aria-current={chapter.id === activeChapter.id ? 'true' : undefined}
                          >
                            <span className={styles.number}>{String(index + 1).padStart(2, '0')}</span>
                            <span>{chapter.title}</span>
                            <time>
                              {formatYoutubeTime(Number(chapter.start_time_seconds))}
                              {' – '}
                              {formatYoutubeTime(Number(chapter.end_time_seconds))}
                            </time>
                          </button>
                          {isAdmin && chapter.id !== 'whole-youtube' && (
                            <button
                              type="button"
                              className={styles.remove}
                              onClick={() => handleOpenChapterDeleteModal(chapter)}
                              disabled={deletingChapterId === chapter.id}
                              aria-label={`${chapter.title} 곡 구간 삭제`}
                            >
                              <img src={trashIcon} alt="" />
                            </button>
                          )}
                        </li>
                      ))}
                    </ol>
                  )}
                  {chapterErrorMessage && <p className={styles.error} role="alert">{chapterErrorMessage}</p>}
                </div>
              </section>
            </>
          ) : (
            <p className={styles.empty}>재생할 유튜브 영상을 찾을 수 없습니다.</p>
          )}
        </div>
      </ModalPortal>

      {deleteChapterTarget && (
        <PlaceResultModal
          type="confirm"
          title="삭제 확인"
          message="선택한 곡 구간을 삭제하시겠습니까?"
          confirmText="삭제"
          cancelText="취소"
          onClose={handleCloseChapterDeleteModal}
          onConfirm={handleDeleteChapter}
        />
      )}
    </>
  )
}

export default YoutubeDetailModal
