import { useId, useRef, type ReactNode } from 'react'
import ModalPortal from '@/shared/ui/ModalPortal'
import styles from './ScheduleModal.module.css'

type Props = {
  title: string
  placement?: 'center' | 'bottom'
  category?: ReactNode
  children: ReactNode
  footer?: ReactNode
  onClose: () => void
}

function ScheduleModal({ title, placement = 'center', category, children, footer, onClose }: Props) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const heading = <h2 id={titleId}>{title}</h2>

  return (
    <ModalPortal placement={placement} initialFocusRef={dialogRef} onEscapeKey={onClose}>
      <div
        ref={dialogRef}
        className={placement === 'bottom' ? `${styles.dialog} ${styles.sheet}` : styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <header className={styles.header}>
          {category ?? heading}
          <button type="button" className={styles.close} aria-label="닫기" onClick={onClose} />
        </header>
        <div className={styles.body}>
          {category && heading}
          {children}
        </div>
        {footer && <footer className={styles.footer}>{footer}</footer>}
      </div>
    </ModalPortal>
  )
}

export default ScheduleModal
