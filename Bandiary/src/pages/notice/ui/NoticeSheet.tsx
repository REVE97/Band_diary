import { useId, useRef, type ReactNode } from 'react'
import ModalPortal from '@/shared/ui/ModalPortal'
import NoticeIcon from './NoticeIcon'
import styles from './NoticeSheet.module.css'

type Props = {
  title: string
  category?: ReactNode
  children: ReactNode
  footer: ReactNode
  busy: boolean
  onClose: () => void
}

export default function NoticeSheet({ title, category, children, footer, busy, onClose }: Props) {
  const titleId = useId()
  const dialogRef = useRef<HTMLDivElement>(null)
  const heading = <h2 id={titleId}>{title}</h2>
  const close = busy ? undefined : onClose

  return (
    <ModalPortal
      placement="bottom"
      initialFocusRef={dialogRef}
      onBackdropMouseDown={close}
      onEscapeKey={close}
    >
      <div
        className={styles.sheet}
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        lang="ko"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={busy}
      >
        <header className={styles.header}>
          {category ?? heading}
          <button type="button" aria-label="닫기" disabled={busy} className={styles.close} onClick={close}>
            <NoticeIcon name="close" size={22} />
          </button>
        </header>
        <div className={styles.body}>
          {category && heading}
          {children}
        </div>
        <footer className={styles.footer}>{footer}</footer>
      </div>
    </ModalPortal>
  )
}
