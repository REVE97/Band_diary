type Props = {
  onClose: () => void
  onConfirm: () => void
}
import ModalPortal from '@/shared/ui/ModalPortal'

import styles from '@/app/layouts/modal/LogoutConfirmModal.module.css'

function LogoutConfirmModal({ onClose, onConfirm }: Props) {
  return (
    <ModalPortal onBackdropClick={onClose} onEscapeKey={onClose}>
      <div
        className={styles.card}
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-modal-title"
        aria-describedby="logout-modal-description"
      >
        <h2 id="logout-modal-title">로그아웃</h2>

        <p id="logout-modal-description">
          정말 로그아웃하시겠습니까?
        </p>

        <div className={styles.buttonRow}>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={onClose}
          >
            취소
          </button>

          <button
            type="button"
            className={styles.confirmButton}
            onClick={onConfirm}
          >
            확인
          </button>
        </div>
      </div>
    </ModalPortal>
  )
}

export default LogoutConfirmModal
