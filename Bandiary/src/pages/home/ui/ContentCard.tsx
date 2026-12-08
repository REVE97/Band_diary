import type { Content } from '@/pages/home/model/types'
import styles from '@/pages/home/ui/ContentCard.module.css'
import audioIcon from '@/shared/assets/images/audio_white.svg'
import pictureIcon from '@/shared/assets/images/picture_white.svg'
import videoIcon from '@/shared/assets/images/video_white.svg'
import youtubeIcon from '@/shared/assets/images/youtube_white.svg'
import { formatDate } from '@/shared/lib/format'
type Props = {
  item: Content
  isActive: boolean
  isAdmin: boolean
  onClick: (item: Content) => void
  onDeleteClick?: (event: React.MouseEvent<HTMLElement>, item: Content) => void
}

function ContentCard({ item, isActive, isAdmin, onClick, onDeleteClick }: Props) {
  const isPicture = item.type === '사진'
  const isVideo = item.type === '비디오'
  const isAudio = item.type === '오디오'
  const isYoutube = item.type === '유튜브'

  const handleDeleteClick = (event: React.MouseEvent<HTMLElement>) => {
    event.stopPropagation()

    if (!isAdmin) return
    if (!onDeleteClick) return

    onDeleteClick(event, item)
  }

  // 콘텐츠 타입 아이콘
  const getContentIcon = () => {
    if (isPicture) return pictureIcon
    if (isVideo) return videoIcon
    if (isYoutube) return youtubeIcon
    return audioIcon
  }

  return (
    <div
      role="button"
      tabIndex={0}
      className={[
        styles.card,
        isActive ? styles.active : '',
        isPicture ? styles.picture : '',
        isVideo ? styles.video : '',
        isAudio ? styles.audio : '',
        isYoutube ? styles.youtube : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={() => onClick(item)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          onClick(item)
        }
      }}
    >
      {/* 콘텐츠 타입 미리보기 */}
      <div className={styles.preview}>
        <div className={styles.placeholder}>
          <img
            src={getContentIcon()}
            alt={`${item.type} 콘텐츠`}
            className={styles.previewIcon}
          />
        </div>
      </div>

      {/* 콘텐츠 정보 */}
      <div className={styles.info}>
        <div className={styles.top}>
          <p className={styles.title}>
            {item.type}
            {isAudio && item.audioFiles?.length > 0
              ? ` · ${item.audioFiles.length}개`
              : ''}
          </p>

          {isAdmin && (
            <button
              type="button"
              className={styles.deleteButton}
              onClick={handleDeleteClick}
              aria-label={`${item.title} 삭제`}
            >
              삭제
            </button>
          )}
        </div>

        <strong>{item.title}</strong>
        <span>{formatDate(item.created_at)}</span>
      </div>

      <span
        className={styles.arrow}
        aria-hidden="true"
      />
    </div>
  )
}

export default ContentCard
