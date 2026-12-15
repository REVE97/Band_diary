import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { getLoginUser } from '@/entities/session'
import type { Content } from '@/pages/home/model/types'
import type { Id, VideoChapterRow } from '@/shared/api/database.types'
import supabase from '@/shared/api/supabase'
import playIcon from '@/shared/assets/images/audio-play.svg'
import pauseIcon from '@/shared/assets/images/audio-pause.svg'
import chevronIcon from '@/shared/assets/images/chevron-right.svg'
import closeIcon from '@/shared/assets/images/close.svg'
import seekBackward10Icon from '@/shared/assets/images/seek-backward-10.svg'
import seekForward10Icon from '@/shared/assets/images/seek-forward-10.svg'
import trashIcon from '@/shared/assets/images/trash.svg'
import { formatDate } from '@/shared/lib/format'
import ModalPortal from '@/shared/ui/ModalPortal'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import useToast from '@/shared/ui/useToast'
import styles from './VideoDetailModal.module.css'

type Props = {
  content: Content
  onClose: () => void
}

const THUMBNAIL_COUNT = 5
const PLAYBACK_RATES = [0.75, 1, 1.25]

const formatVideoTime = (seconds: number) => {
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

const fetchVideoChapters = (videoId: Id) =>
  supabase
    .from('content_video_chapter')
    .select(
      'id, content_video_id, title, start_time_seconds, end_time_seconds, sort_order, created_at'
    )
    .eq('content_video_id', videoId)
    .order('start_time_seconds', { ascending: true })

const getThumbnailTimes = (duration: number) => {
  if (!Number.isFinite(duration) || duration <= 0) {
    return Array.from({ length: THUMBNAIL_COUNT }, () => 0)
  }

  return Array.from(
    { length: THUMBNAIL_COUNT },
    (_, index) => (duration * index) / (THUMBNAIL_COUNT - 1)
  )
}

const waitForVideoEvent = (video: HTMLVideoElement, eventName: string) =>
  new Promise<void>((resolve, reject) => {
    const handleEvent = () => {
      cleanup()
      resolve()
    }
    const handleError = () => {
      cleanup()
      reject(new Error('비디오 장면을 불러오지 못했습니다.'))
    }
    const cleanup = () => {
      video.removeEventListener(eventName, handleEvent)
      video.removeEventListener('error', handleError)
      video.removeEventListener('abort', handleError)
    }

    video.addEventListener(eventName, handleEvent, { once: true })
    video.addEventListener('error', handleError, { once: true })
    video.addEventListener('abort', handleError, { once: true })
  })

const createVideoThumbnails = async (
  video: HTMLVideoElement,
  fileUrl: string,
  knownDuration: number,
) => {
  video.crossOrigin = 'anonymous'
  video.muted = true
  video.preload = 'auto'
  video.src = fileUrl

  if (video.readyState < 2) {
    await waitForVideoEvent(video, 'loadeddata')
  }

  const duration =
    Number.isFinite(knownDuration) && knownDuration > 0
      ? knownDuration
      : video.duration
  const thumbnailTimes = getThumbnailTimes(duration)
  const thumbnails = []
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')

  canvas.width = 160
  canvas.height = 90

  if (!context) {
    throw new Error('비디오 썸네일을 만들 수 없습니다.')
  }

  for (const time of thumbnailTimes) {
    const safeTime = Math.min(
      Math.max(time, 0),
      Math.max((video.duration || duration) - 0.05, 0)
    )

    if (Math.abs(video.currentTime - safeTime) > 0.05) {
      video.currentTime = safeTime
      await waitForVideoEvent(video, 'seeked')
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    thumbnails.push(canvas.toDataURL('image/jpeg', 0.72))
  }

  return thumbnails
}

function VideoDetailModal({ content, onClose }: Props) {
  const { showToast } = useToast()
  const videoPlayerRef = useRef<HTMLVideoElement | null>(null)
  const videoPlayerSectionRef = useRef<HTMLElement>(null)
  const addButtonRef = useRef<HTMLButtonElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const addedStartRef = useRef<number | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [playerError, setPlayerError] = useState('')
  const videoFiles = Array.isArray(content.videoFiles)
    ? [...content.videoFiles].sort(
      (firstVideo, secondVideo) =>
        firstVideo.sort_order - secondVideo.sort_order
    )
    : []
  const activeVideo = videoFiles[0] || null

  const [chapters, setChapters] = useState<VideoChapterRow[]>([])
  const [chapterErrorMessage, setChapterErrorMessage] = useState('')
  const [currentTime, setCurrentTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [volume, setVolume] = useState(1)
  const [isMuted, setIsMuted] = useState(false)
  const [duration, setDuration] = useState(
    Number(activeVideo?.duration) || 0
  )
  const [activeChapterIndex, setActiveChapterIndex] = useState(0)
  const [playbackRate, setPlaybackRate] = useState(1)
  const [isChapterTesting, setIsChapterTesting] = useState(false)
  const [isChapterLooping, setIsChapterLooping] = useState(false)
  const [thumbnails, setThumbnails] = useState<string[]>([])
  const [chapterTitle, setChapterTitle] = useState('')
  const [chapterStartTime, setChapterStartTime] = useState('')
  const [chapterEndTime, setChapterEndTime] = useState('')
  const [chapterFormErrorMessage, setChapterFormErrorMessage] = useState('')
  const [isChapterSubmitting, setIsChapterSubmitting] = useState(false)
  const [deletingChapterId, setDeletingChapterId] = useState<Id | null>(null)
  const [deleteChapterTarget, setDeleteChapterTarget] = useState<Pick<VideoChapterRow, 'id' | 'title'> | null>(null)

  const storageInfo = getLoginUser()
  const isAdmin = storageInfo?.userId === 'admin'

  const navigationChapters = useMemo(() => {
    if (chapters.length > 0) return chapters

    return [
      {
        id: 'whole-video',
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
  const thumbnailTimes = getThumbnailTimes(duration)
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
    if (!activeVideo?.id) {
      return undefined
    }

    let isCancelled = false

    void fetchVideoChapters(activeVideo.id).then(({ data, error }) => {
      if (isCancelled) return

      if (error) {
        console.error('비디오 구간 조회 실패:', error)
        setChapterErrorMessage('등록된 곡 구간을 불러오지 못했습니다.')
        return
      }

      setChapters(data || [])
    })

    return () => {
      isCancelled = true
    }
  }, [activeVideo?.id])

  useEffect(() => {
    if (!activeVideo?.file_url) {
      return undefined
    }

    let isCancelled = false

    const preview = document.createElement('video')
    const release = () => {
      if (!preview.hasAttribute('src')) return
      preview.removeAttribute('src')
      preview.load()
    }
    void createVideoThumbnails(
      preview,
      activeVideo.file_url,
      Number(activeVideo.duration)
    )
      .then((nextThumbnails) => {
        if (!isCancelled) setThumbnails(nextThumbnails)
      })
      .catch((error) => {
        if (isCancelled) return
        console.warn('비디오 탐색 썸네일 생성 실패:', error)
        setThumbnails([])
      })
      .finally(release)

    return () => {
      isCancelled = true
      release()
    }
  }, [activeVideo?.duration, activeVideo?.file_url])

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === videoPlayerSectionRef.current)
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  useLayoutEffect(() => {
    if (isEditing) {
      titleRef.current?.focus()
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

  const seekVideo = (time: number, shouldPlay = false) => {
    const player = videoPlayerRef.current

    if (!player || !Number.isFinite(time)) return

    const safeTime = duration ? Math.min(Math.max(time, 0), duration) : time

    player.currentTime = safeTime
    setCurrentTime(safeTime)

    let nextActiveChapterIndex = 0

    navigationChapters.forEach((chapter, index) => {
      if (safeTime >= Number(chapter.start_time_seconds || 0)) {
        nextActiveChapterIndex = index
      }
    })

    setActiveChapterIndex(nextActiveChapterIndex)

    if (shouldPlay) {
      void player.play().catch((error) => {
        console.error('비디오 재생 실패:', error)
      })
    }
  }

  const handleTimeUpdate = () => {
    const player = videoPlayerRef.current

    if (!player) return

    const nextTime = Number.isFinite(player.currentTime)
      ? player.currentTime
      : 0

    if (
      isChapterLooping &&
      activeChapterEnd > activeChapterStart &&
      nextTime >= activeChapterEnd
    ) {
      player.currentTime = activeChapterStart
      setCurrentTime(activeChapterStart)
      void player.play().catch((error) => {
        console.error('구간 반복 재생 실패:', error)
      })
      return
    }

    if (
      isChapterTesting &&
      activeChapterEnd > activeChapterStart &&
      nextTime >= activeChapterEnd
    ) {
      player.pause()
      player.currentTime = activeChapterEnd
      setCurrentTime(activeChapterEnd)
      setIsChapterTesting(false)
      return
    }

    setCurrentTime(nextTime)
    // 구간 재생 직후 종료 시점이 다음 곡의 시작과 같아도 선택을 유지합니다.
    if (player.paused && nextTime === activeChapterEnd) return

    let nextActiveChapterIndex = 0
    navigationChapters.forEach((chapter, index) => {
      if (nextTime >= Number(chapter.start_time_seconds || 0)) {
        nextActiveChapterIndex = index
      }
    })
    setActiveChapterIndex(nextActiveChapterIndex)
  }

  const handleMetadataLoaded = () => {
    const nextDuration = (videoPlayerRef.current?.duration ?? 0)

    if (Number.isFinite(nextDuration)) {
      setDuration(nextDuration)
    }
  }

  const handlePlaybackToggle = () => {
    const player = videoPlayerRef.current

    if (!player) return

    if (player.paused) {
      void player.play().catch((error) => {
        console.error('비디오 재생 실패:', error)
      })
      return
    }

    player.pause()
  }

  const handleSeekBy = (seconds: number) => {
    const player = videoPlayerRef.current

    if (!player) return

    seekVideo(player.currentTime + seconds, !player.paused)
  }

  const handleTimelineSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    seekVideo(event.currentTarget.valueAsNumber)
  }

  const handleVolumeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const nextVolume = Number(event.target.value)
    const player = videoPlayerRef.current

    if (!player) return

    player.volume = nextVolume
    player.muted = nextVolume === 0
    if (nextVolume > 0) setVolume(nextVolume)
    setIsMuted(nextVolume === 0)
  }

  const handleMuteToggle = () => {
    const player = videoPlayerRef.current

    if (!player) return

    const nextMuted = !player.muted

    if (!nextMuted && player.volume === 0) player.volume = volume
    player.muted = nextMuted
    setIsMuted(nextMuted)
  }

  const handleFullscreenToggle = async () => {
    const section = videoPlayerSectionRef.current
    if (!section) return

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else if (section.requestFullscreen) {
        await section.requestFullscreen()
      } else if (videoPlayerRef.current?.webkitEnterFullscreen) {
        videoPlayerRef.current.webkitEnterFullscreen()
      } else {
        setPlayerError('이 브라우저에서는 전체 화면을 지원하지 않아요.')
      }
    } catch {
      setPlayerError('전체 화면으로 전환하지 못했어요.')
    }
  }

  const handleEscape = () => {
    if (document.fullscreenElement) {
      void handleFullscreenToggle()
    } else if (isEditing) {
      toggleEditor()
    } else {
      onClose()
    }
  }

  const handleChapterSelect = (chapterIndex: number) => {
    const chapter = navigationChapters[chapterIndex]

    if (!chapter) return

    videoPlayerRef.current?.pause()
    setIsChapterTesting(false)
    setIsChapterLooping(false)
    setActiveChapterIndex(chapterIndex)
    seekVideo(Number(chapter.start_time_seconds) || 0)
  }

  const handlePlaybackRateChange = (nextRate: number) => {
    if (videoPlayerRef.current) {
      videoPlayerRef.current.playbackRate = nextRate
    }

    setPlaybackRate(nextRate)
  }

  const handlePlaybackRateSelect = (event: React.ChangeEvent<HTMLSelectElement>) => {
    handlePlaybackRateChange(Number(event.target.value))
  }

  const handleChapterTest = () => {
    const player = videoPlayerRef.current

    if (!player || activeChapterEnd <= activeChapterStart) return

    if (isChapterTesting) {
      player.pause()
      setIsChapterTesting(false)
      return
    }

    setIsChapterLooping(false)
    setIsChapterTesting(true)
    seekVideo(activeChapterStart, true)
  }

  const handleChapterLoopToggle = () => {
    if (isChapterLooping) {
      videoPlayerRef.current?.pause()
      setIsChapterLooping(false)
      return
    }

    if (activeChapterEnd <= activeChapterStart) return

    setIsChapterTesting(false)
    setIsChapterLooping(true)
    seekVideo(activeChapterStart, true)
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
    if (isChapterSubmitting) return

    if (!activeVideo?.id) {
      setChapterFormErrorMessage('비디오 데이터를 찾을 수 없습니다.')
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
        '종료 시간은 비디오 전체 길이를 넘을 수 없습니다.'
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

    const { error } = await supabase
      .from('content_video_chapter')
      .insert([
        {
          content_video_id: activeVideo.id,
          title: normalizedTitle,
          start_time_seconds: startTimeInSeconds,
          end_time_seconds: endTimeInSeconds,
          sort_order: chapters.length,
        },
      ])

    if (error) {
      console.error('곡 구간 등록 실패:', error)
      setChapterFormErrorMessage(
        '곡 구간 등록에 실패했습니다. 테이블 설정을 확인해주세요.'
      )
      setIsChapterSubmitting(false)
      return
    }

    const { data, error: chapterRefreshError } =
      await fetchVideoChapters(activeVideo.id)

    if (chapterRefreshError) {
      console.error('곡 구간 새로고침 실패:', chapterRefreshError)
      setChapterFormErrorMessage(
        '곡 구간은 등록됐지만 목록을 새로고침하지 못했습니다.'
      )
      setIsChapterSubmitting(false)
      return
    }

    const updated = data || []
    setChapters(updated)
    // 앞쪽에 구간을 추가해도 기존에 선택한 곡을 유지합니다.
    const previousIndex = updated.findIndex(chapter => chapter.id === activeChapter.id)
    setActiveChapterIndex(Math.max(0, previousIndex))
    addedStartRef.current = startTimeInSeconds
    setIsEditing(false)
    setChapterTitle('')
    setChapterStartTime('')
    setChapterEndTime('')
    setIsChapterSubmitting(false)
    showToast('곡 구간이 등록되었습니다.')
  }

  const handleOpenChapterDeleteModal = (chapter: Pick<VideoChapterRow, 'id' | 'title'>) => {
    if (!isAdmin) return

    setDeleteChapterTarget(chapter)
    setChapterErrorMessage('')
  }

  const handleCloseChapterDeleteModal = () => {
    if (deletingChapterId !== null) return

    setDeleteChapterTarget(null)
  }

  const handleDeleteChapter = async () => {
    if (!isAdmin || !deleteChapterTarget || !activeVideo?.id || deletingChapterId !== null) return

    setDeletingChapterId(deleteChapterTarget.id)
    setChapterErrorMessage('')

    const { error } = await supabase
      .from('content_video_chapter')
      .delete()
      .eq('id', deleteChapterTarget.id)
      .eq('content_video_id', activeVideo.id)

    if (error) {
      console.error('곡 구간 삭제 실패:', error)
      setChapterErrorMessage('곡 구간 삭제에 실패했습니다.')
      setDeletingChapterId(null)
      setDeleteChapterTarget(null)
      return
    }

    const deletedChapterId = deleteChapterTarget.id

    setChapters((currentChapters) =>
      currentChapters.filter((chapter) => chapter.id !== deletedChapterId)
    )
    videoPlayerRef.current?.pause()
    setActiveChapterIndex(0)
    setIsChapterTesting(false)
    setIsChapterLooping(false)
    setDeletingChapterId(null)
    setDeleteChapterTarget(null)
    showToast('곡 구간이 삭제되었습니다.')
  }

  return (
    <>
      <ModalPortal placement="bottom" onEscapeKey={handleEscape}>
        <div
          className={styles.sheet}
          data-editing={isEditing}
          role="dialog"
          aria-modal="true"
          aria-labelledby="video-detail-title"
        >
          <header className={styles.header}>
            <div>
              <h2 id="video-detail-title">{content.title}</h2>
              <time>{formatDate(content.created_at)}</time>
            </div>
            <button type="button" className={styles.close} onClick={onClose} aria-label="비디오 상세 모달 닫기">
              <img src={closeIcon} alt="" />
            </button>
          </header>

          {activeVideo?.file_url ? (
            <>
              <section ref={videoPlayerSectionRef} className={styles.player} aria-label="영상 플레이어">
                <button
                  type="button"
                  className={styles.screen}
                  onClick={handlePlaybackToggle}
                  aria-label={isPlaying ? '영상 일시정지' : '영상 재생'}
                >
                  <video
                    ref={videoPlayerRef}
                    src={activeVideo.file_url}
                    playsInline
                    preload="metadata"
                    onLoadedMetadata={handleMetadataLoaded}
                    onTimeUpdate={handleTimeUpdate}
                    onPlay={() => {
                      setIsPlaying(true)
                      setPlayerError('')
                    }}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                    onError={() => setPlayerError('영상을 불러오지 못했어요.')}
                  />
                </button>

                <div className={styles.timeline} style={{ '--progress': `${currentProgress}%` }}>
                  <div className={styles.film} aria-hidden="true">
                    {thumbnailTimes.map((_, index) => (
                      <span key={index}>
                        {thumbnails[index] && <img src={thumbnails[index]} alt="" />}
                      </span>
                    ))}
                  </div>
                  {chapters.length > 0 && (
                    <span
                      className={styles.range}
                      style={{
                        left: `${activeChapterStartPercent}%`,
                        width: `${Math.max(activeChapterEndPercent - activeChapterStartPercent, 0)}%`,
                      }}
                      aria-hidden="true"
                    />
                  )}
                  {duration > 0 && chapters.slice(1).map(chapter => (
                    <span
                      key={chapter.id}
                      className={styles.marker}
                      style={{ left: `${Math.min(100, chapter.start_time_seconds / duration * 100)}%` }}
                      aria-hidden="true"
                    />
                  ))}
                  <span className={styles.progress} aria-hidden="true" />
                  <span className={styles.needle} aria-hidden="true" />
                  <input
                    type="range"
                    min="0"
                    max={duration || 1}
                    step="0.1"
                    disabled={!duration}
                    value={currentTime}
                    onChange={handleTimelineSelect}
                    aria-label="비디오 재생 위치"
                    aria-valuetext={`${formatVideoTime(currentTime)} / ${formatVideoTime(duration)}`}
                  />
                </div>

                <div className={styles.meta}>
                  <span className={styles.clock}>
                    <time>{formatVideoTime(currentTime)}</time> / <time>{formatVideoTime(duration)}</time>
                  </span>
                  <button
                    type="button"
                    onClick={handleMuteToggle}
                    aria-label={isMuted ? '음소거 해제' : '음소거'}
                    aria-pressed={isMuted}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M3 9h4l5-4v14l-5-4H3Z" />
                      <path d={isMuted ? 'm16 10 5 5m0-5-5 5' : 'M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14'} />
                    </svg>
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={isMuted ? 0 : volume}
                    onChange={handleVolumeChange}
                    aria-label="비디오 음량"
                    aria-valuetext={`${Math.round((isMuted ? 0 : volume) * 100)}%`}
                  />
                  <button
                    type="button"
                    onClick={handleFullscreenToggle}
                    aria-label={isFullscreen ? '전체 화면 종료' : '전체 화면으로 보기'}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d={isFullscreen
                        ? 'M8 3v5H3m13-5v5h5M3 16h5v5m8 0v-5h5'
                        : 'M3 8V4h5m8 0h5v4M3 16v4h5m8 0h5v-4'} />
                    </svg>
                  </button>
                </div>

                <div className={styles.transport}>
                  <button type="button" onClick={() => handleSeekBy(-10)} aria-label="10초 뒤로 이동">
                    <img src={seekBackward10Icon} alt="" />
                  </button>
                  <button
                    type="button"
                    className={styles.play}
                    onClick={handlePlaybackToggle}
                    aria-label={isPlaying ? '비디오 일시정지' : '비디오 재생'}
                  >
                    <img src={isPlaying ? pauseIcon : playIcon} alt="" />
                  </button>
                  <button type="button" onClick={() => handleSeekBy(10)} aria-label="10초 앞으로 이동">
                    <img src={seekForward10Icon} alt="" />
                  </button>
                </div>
                {playerError && <p className={styles.error} role="alert">{playerError}</p>}
              </section>

              {!isEditing && (
                <div className={styles.practice} role="group" aria-label="선택 구간 연습">
                  <button
                    type="button"
                    onClick={handleChapterLoopToggle}
                    aria-pressed={isChapterLooping}
                    disabled={activeChapterEnd <= activeChapterStart}
                  >
                    <span className={styles.loopIcon} aria-hidden="true" />
                    {isChapterLooping ? '반복 중' : '구간 반복'}
                  </button>
                  <label className={styles.speed}>
                    <select value={playbackRate} onChange={handlePlaybackRateSelect} aria-label="재생 속도">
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
                    disabled={activeChapterEnd <= activeChapterStart}
                  >
                    <span className={styles.runIcon} aria-hidden="true" />
                    {isChapterTesting ? '재생 중지' : '구간 재생'}
                  </button>
                </div>
              )}

              <section className={styles.chapters} aria-labelledby="chapter-title">
                <div className={styles.heading}>
                  <h3 id="chapter-title">
                    {isEditing ? '구간 추가' : '곡 구간'}
                    {!isEditing && chapters.length > 0 && <span> {chapters.length}</span>}
                  </h3>
                  <button
                    ref={addButtonRef}
                    type="button"
                    className={styles.add}
                    aria-expanded={isEditing}
                    aria-controls="chapter-body"
                    onClick={toggleEditor}
                    disabled={isChapterSubmitting}
                  >
                    {!isEditing && <span className={styles.plus} aria-hidden="true" />}
                    {isEditing ? '취소' : '구간 추가'}
                  </button>
                </div>

                <div id="chapter-body" className={styles.body} key={isEditing ? 'editor' : 'list'}>
                  {isEditing ? (
                    <form className={styles.editor} onSubmit={handleAddChapter}>
                      <label>
                        구간 제목
                        <input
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
                      <button type="submit" disabled={isChapterSubmitting}>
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
                            data-start={chapter.start_time_seconds}
                            onClick={() => handleChapterSelect(index)}
                            aria-current={chapter.id === activeChapter.id ? 'true' : undefined}
                          >
                            <span className={styles.number}>{String(index + 1).padStart(2, '0')}</span>
                            <span>{chapter.title}</span>
                            <time>
                              {formatVideoTime(Number(chapter.start_time_seconds))}
                              {' – '}
                              {formatVideoTime(Number(chapter.end_time_seconds))}
                            </time>
                          </button>
                          {isAdmin && chapter.id !== 'whole-video' && (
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
            <p className={styles.empty}>등록된 비디오가 없습니다.</p>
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

export default VideoDetailModal
