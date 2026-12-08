type Props = {
  id?: string
  activeFilter: string
  counts: Record<string, number>
  onChange: (value: string) => void
}
import styles from '@/pages/notice/ui/NoticeFilterTabs.module.css'

const noticeFilterOptions = [
  {
    label: '전체',
    value: '전체',
  },
  {
    label: '공지',
    value: '공지',
  },
  {
    label: '메모',
    value: '메모',
  },
]

function NoticeFilterTabs({ id, activeFilter, counts, onChange }: Props) {
  return (
    <div id={id} className={styles.panel}>
      <div className={styles.grid} role="group" aria-label="유형별 공지 필터">
        {noticeFilterOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            className={
              activeFilter === option.value
                ? `${styles.button} ${styles.active}`
                : styles.button
            }
            onClick={() => onChange(option.value)}
            aria-pressed={activeFilter === option.value}
          >
            <span>{option.label}</span>
            <span className={styles.count}>{counts?.[option.value] ?? 0}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

export default NoticeFilterTabs
