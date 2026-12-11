import styles from './ContentFilterTabs.module.css'

type Props = {
  activeFilter: string
  counts: Record<string, number>
  onChange: (value: string) => void
}

const filters = ['전체', '비디오', '사진', '오디오', '유튜브']

export default function ContentFilterTabs({ activeFilter, counts, onChange }: Props) {
  return (
    <div className={styles.row} role="group" aria-label="기록 종류">
      {filters.map((filter) => {
        const count = counts[filter] ?? 0
        return (
          <button
            key={filter}
            type="button"
            className={styles.button}
            aria-pressed={filter === activeFilter}
            aria-label={`${filter} 기록 ${count}개`}
            onClick={() => onChange(filter)}
          >
            {filter}
            <span className={styles.count}>{count}</span>
          </button>
        )
      })}
    </div>
  )
}
