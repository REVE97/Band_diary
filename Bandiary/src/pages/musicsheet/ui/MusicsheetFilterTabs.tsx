type Props = {
  id?: string
  activeFilter: string
  counts: Record<string, number>
  onChange: (value: string) => void
}
import styles from '@/pages/musicsheet/ui/MusicsheetFilterTabs.module.css'

const musicsheetFilterOptions = [
  {
    label: '전체',
    value: '전체',
  },
  {
    label: 'Vocal',
    value: 'Vocal',
  },
  {
    label: 'Guitar',
    value: 'Guitar',
  },
  {
    label: 'Bass',
    value: 'Bass',
  },
  {
    label: 'Keyboard',
    value: 'Keyboard',
  },
  {
    label: 'Drum',
    value: 'Drum',
  },
]

function MusicsheetFilterTabs({ id, activeFilter, counts, onChange }: Props) {
  return (
    <div id={id} className={styles.panel}>
      <div className={styles.grid} role="group" aria-label="세션별 악보 필터">
        {musicsheetFilterOptions.map((option) => (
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

export default MusicsheetFilterTabs
