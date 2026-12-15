import { useEffect, useId, useRef, useState } from 'react'
import styles from './MusicsheetFilterTabs.module.css'

type Props = {
  activeFilter: string
  counts: Record<string, number>
  onChange: (value: string) => void
}

const options = ['전체', 'Vocal', 'Guitar', 'Bass', 'Keyboard', 'Drum']

function MusicsheetFilterTabs({ activeFilter, counts, onChange }: Props) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return

    const closeOutside = (event: Event) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) {
        setOpen(false)
      }
    }

    root.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus()
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
    }
  }, [open])

  const close = () => {
    setOpen(false)
    trigger.current?.focus()
  }

  return (
    <div
      ref={root}
      className={styles.filter}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') close()
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={styles.trigger}
        data-filtered={activeFilter !== '전체'}
        aria-label={`세션 필터, ${activeFilter}`}
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}
      >
        {activeFilter}
      </button>
      {open && (
        <div className={styles.panel} id={id} role="group" aria-label="세션별 악보 필터">
          {options.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={activeFilter === option}
              onClick={() => {
                onChange(option)
                close()
              }}
            >
              {option}
              <span>{counts[option] ?? 0}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default MusicsheetFilterTabs
