import styles from './NoticeFilterTabs.module.css'

type Props = {
  activeFilter: string
  counts: Record<string, number>
  onChange: (value: string) => void
}

function NoticeFilterTabs({ activeFilter, counts, onChange }: Props) {
  return (
    <div className={styles.tabs} role="group" aria-label="일반 글 유형">
      {['전체', '공지', '메모'].map((type) => (
        <button
          key={type}
          type="button"
          aria-pressed={activeFilter === type}
          onClick={() => onChange(type)}
        >
          {type}
          <span>{counts[type]}</span>
        </button>
      ))}
    </div>
  )
}

export default NoticeFilterTabs
