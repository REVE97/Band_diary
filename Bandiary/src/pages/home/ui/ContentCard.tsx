import type { Content } from '@/pages/home/model/types'
import styles from '@/pages/home/ui/ContentCard.module.css'
import audioIcon from '@/shared/assets/images/audio.svg'
import pictureIcon from '@/shared/assets/images/picture.svg'
import videoIcon from '@/shared/assets/images/video.svg'
import youtubeIcon from '@/shared/assets/images/youtube.svg'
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

  // 콘텐츠 타입 아이콘
  const getContentIcon = () => {
    if (isPicture) return pictureIcon
    if (isVideo) return videoIcon
    if (isYoutube) return youtubeIcon
    return audioIcon
  }

  return (
    <div className={styles.record}>
      <button
        type="button"
        className={styles.openRecord}
        data-selected={isActive || undefined}
        onClick={() => onClick(item)}
      >
        <span className={styles.fileIcon}><img src={getContentIcon()} alt="" /></span>
        <span className={styles.recordText}>
          <span className={styles.meta}>
            {item.type}{isAudio && item.audioFiles?.length > 0 ? ` · ${item.audioFiles.length}개` : ''}
          </span>
          <strong>{item.title}</strong>
          <time dateTime={item.created_at}>{formatDate(item.created_at)}</time>
        </span>
        <span className={styles.chevron} aria-hidden="true">›</span>
      </button>
      {isAdmin && onDeleteClick && (
        <button
          type="button"
          className={styles.remove}
          onClick={(event) => onDeleteClick(event, item)}
          aria-label={`${item.title} 삭제`}
        >
          삭제
        </button>
      )}
    </div>
  )
}

export default ContentCard
