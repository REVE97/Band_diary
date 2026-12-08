import type { NoticeRow } from '@/shared/api/database.types'
import { errorDetails } from '@/shared/lib/error'
import type { ResultMessage } from '@/shared/ui/types'
import { useState } from 'react'
type Props = {
  notice: NoticeRow
  isAdmin: boolean
  onClose: () => void
  onDeleted: () => void
  onEdit: (notice: NoticeRow) => void
}

import ModalPortal from '@/shared/ui/ModalPortal'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import useToast from '@/shared/ui/useToast'

import styles from '@/pages/notice/ui/NoticeDetailModal.module.css'
import supabase from '@/shared/api/supabase'

function NoticeDetailModal({
  notice,
  isAdmin,
  onClose,
  onDeleted,
  onEdit
}: Props) {
  const { showToast } = useToast()
  const [deleting, setDeleting] =
    useState(false)

  const [resultModal, setResultModal] =
    useState<ResultMessage | null>(null)

  // created_at 날짜 출력
  const formatDateTime = (createdAt: string) => {
    if (!createdAt) {
      return '-'
    }

    const date =
      new Date(createdAt)

    if (
      Number.isNaN(date.getTime())
    ) {
      return '-'
    }

    return new Intl.DateTimeFormat(
      'ko-KR',
      {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }
    ).format(date)
  }

  // 수정 Modal 열기
  const openEditModal = () => {
    onEdit?.(notice)
  }

  // 삭제 확인 Modal
  const openDeleteConfirm = () => {
    // 관리자만 삭제 가능
    if (!isAdmin) return

    setResultModal({
      type: 'confirm',
      title: '게시글 삭제',
      message:
        '삭제한 공지 또는 메모는 다시 복구할 수 없습니다.'
    })
  }

  // 실제 삭제
  const deleteNotice = async () => {
    // 관리자만 삭제 가능
    if (!isAdmin) return

    try {
      setDeleting(true)

      const {
        error
      } = await supabase
        .from('notice')
        .delete()
        .eq(
          'id',
          notice.id
        )

      if (error) {
        throw error
      }

      showToast(`${notice.type}가 삭제되었습니다.`)
      onClose()
      await onDeleted?.()
    } catch (caught) {
      const error = errorDetails(caught)
      console.error(
        '공지 삭제 실패:',
        error
      )

      setResultModal({
        type: 'fail',
        title: '삭제 실패',
        message:
          '삭제 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.'
      })
    } finally {
      setDeleting(false)
    }
  }

  // 결과 Modal 닫기
  const closeResultModal = () => {
    setResultModal(null)
  }

  return (
    <>
      <ModalPortal
        onBackdropMouseDown={() => {
          if (!deleting) onClose()
        }}
        onEscapeKey={deleting ? undefined : onClose}
      >
        <article
          className={`${styles.placeModalCard} ${styles.noticeDetailCard}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="notice-detail-modal-title"
        >

          <header className={styles.placeModalHeader}>
            <div className={styles.noticeDetailBadges}>
              <span className={styles.noticeTypeBadge} aria-label={`유형: ${notice.type}`}>
                <span className={styles.typeDot} aria-hidden="true" />
                {notice.type}
              </span>
              {notice.important && (
                <span className={styles.noticeImportantBadge}>
                  <span className={styles.pinIcon} aria-hidden="true" />
                  중요 공지
                </span>
              )}
            </div>
            <button type="button" className={styles.placeModalClose} aria-label="닫기" onClick={onClose}>
              <span className={styles.closeIcon} aria-hidden="true" />
            </button>
          </header>

          <div className={styles.noticeDetailBody}>
            <h2 id="notice-detail-modal-title" className={styles.noticeDetailTitle}>
              {notice.title}
            </h2>

            <div className={styles.noticeDetailMeta}>
              <span className={styles.userIcon} aria-hidden="true" />
              <span>작성자</span>
              <strong>{notice.name || '-'}</strong>
              <span className={styles.metaDivider} aria-hidden="true">·</span>
              <span aria-label={`등록 날짜: ${formatDateTime(notice.created_at)}`}>
                {formatDateTime(notice.created_at)}
              </span>
            </div>

            {/* 내용 */}
            <section className={styles.noticeDetailContentSection}>
              <span>내용</span>
              <p>
                {notice.content}
              </p>
            </section>

            {/* 이미지 */}
            {notice.imageUrl && (
              <section className={styles.noticeDetailImageSection}>
                <span className={styles.imageLabel}><span className={styles.imageIcon} aria-hidden="true" />첨부 이미지</span>

                <div className={styles.noticeDetailImage}>
                  <img
                    src={notice.imageUrl}
                    alt={`${notice.title} 첨부 이미지`}
                  />
                </div>
              </section>
            )}

          </div>

          {/* 수정 및 삭제 버튼 */}
          <div className={styles.noticeDetailActionRow}>

            {/* 수정 */}
            <button
              type="button"
              className={styles.noticeEditButton}
              disabled={deleting}
              onClick={openEditModal}
            >
              <span className={styles.editIcon} aria-hidden="true" />
              수정
            </button>

            {/* 삭제 */}
            {isAdmin && (
              <button
                type="button"
                className={styles.noticeDeleteButton}
                disabled={deleting}
                onClick={openDeleteConfirm}
              >
                <span className={styles.deleteIcon} aria-hidden="true" />
                {deleting
                  ? '삭제 중...'
                  : '삭제'}
              </button>
            )}

          </div>

        </article>
      </ModalPortal>

      {/* 삭제 확인 / 결과 */}
      {isAdmin && resultModal && (
        <PlaceResultModal
          type={resultModal.type}
          title={resultModal.title}
          message={resultModal.message}
          confirmText="삭제"
          cancelText="취소"
          onClose={closeResultModal}
          onConfirm={deleteNotice}
        />
      )}
    </>
  )
}

export default NoticeDetailModal
