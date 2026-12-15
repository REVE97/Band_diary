import type { PlaceFilter } from '../model/types'
import styles from './PlaceFilterTabs.module.css'

type Props = {
  activeFilter: PlaceFilter
  counts: Record<PlaceFilter, number>
  onChange: (value: PlaceFilter) => void
}

const placeFilters = [
  { value: 'all', label: '전체' },
  { value: 'studio', label: '합주실' },
  { value: 'restaurant', label: '맛집' },
  { value: 'parking', label: '주차장' },
] as const

function PlaceFilterTabs({ activeFilter, counts, onChange }: Props) {
  return (
    <div className={styles.filters} role="group" aria-label="장소 유형 필터">
      {placeFilters.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={activeFilter === value}
          onClick={() => onChange(value)}
        >
          {label}
          <span>{counts[value]}</span>
        </button>
      ))}
    </div>
  )
}

export default PlaceFilterTabs
