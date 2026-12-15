import type { NoticeRow } from '@/shared/api/database.types'
import { errorDetails } from '@/shared/lib/error'
import type { ResultMessage } from '@/shared/ui/types'
import { useState } from 'react'
import supabase from '@/shared/api/supabase'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import useToast from '@/shared/ui/useToast'
import NoticeIcon from './NoticeIcon'
import NoticeSheet from './NoticeSheet'
import NoticeDate from './NoticeDate'
import styles from './NoticeDetailModal.module.css'

type Props = {
  notice: NoticeRow
  isAdmin: boolean
  onClose: () => void
  onDeleted: () => void
  onEdit: (notice: NoticeRow) => void
}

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
      <NoticeSheet
        title={notice.title}
        busy={deleting}
        onClose={onClose}
        category={
          <div className={styles.category}>
            <span>
              <NoticeIcon name={notice.type === '메모' ? '메모' : '공지'} />
              {notice.type}
            </span>
            {notice.important && (
              <span className={styles.pinned}><NoticeIcon name="pin" />중요 글</span>
            )}
          </div>
        }
        footer={
          <div className={styles.actions}>
            <button type="button" disabled={deleting} onClick={() => onEdit(notice)}>
              <NoticeIcon name="edit" />수정
            </button>
            {isAdmin && (
              <button type="button" disabled={deleting} onClick={openDeleteConfirm} className={styles.remove}>
                <NoticeIcon name="trash" />
                {deleting ? '삭제 중...' : '삭제'}
              </button>
            )}
          </div>
        }
      >
        <p className={styles.meta}>
          <span>{notice.name || '-'}</span>
          <span aria-hidden="true">·</span>
          <NoticeDate value={notice.created_at} />
        </p>
        <p className={styles.content}>{notice.content}</p>
        {notice.imageUrl && (
          <img
            className={styles.image}
            src={notice.imageUrl}
            alt={`${notice.title} 첨부 이미지`}
          />
        )}
      </NoticeSheet>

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
