import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { getLoginUser } from '@/entities/session'
import type { Content } from '@/pages/home/model/types'
import type { Id, PictureCommentRow } from '@/shared/api/database.types'
import supabase from '@/shared/api/supabase'
import chevronIcon from '@/shared/assets/images/chevron-right.svg'
import closeIcon from '@/shared/assets/images/close.svg'
import commentSendIcon from '@/shared/assets/images/comment-send.svg'
import locationIcon from '@/shared/assets/images/location-pin.svg'
import trashIcon from '@/shared/assets/images/trash.svg'
import { formatDate } from '@/shared/lib/format'
import ModalPortal from '@/shared/ui/ModalPortal'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import useToast from '@/shared/ui/useToast'
import styles from './PictureDetailModal.module.css'

type Props = {
  content: Content
  members?: string[]
  onClose: () => void
}

type Point = { x: number; y: number }
type Selection = { id: Id; target: 'pin' | 'feedback' }

const fetchPictureFeedbacks = (pictureId: Id) =>
  supabase
    .from('content_picture_comment')
    .select(
      'id, content_picture_id, name, description, x, y, created_at'
    )
    .eq('content_picture_id', pictureId)
    .order('created_at', { ascending: true })

const getCoordinate = (value: number) => {
  const coordinate = Number(value)

  if (!Number.isFinite(coordinate)) return 0

  return Math.min(Math.max(coordinate, 0), 100)
}

const pinPosition = ({ x, y }: Point) => ({
  left: `clamp(14px, ${getCoordinate(x)}%, 100% - 14px)`,
  top: `clamp(14px, ${getCoordinate(y)}%, 100% - 14px)`,
})

function PictureDetailModal({ content, members = [], onClose }: Props) {
  const { showToast } = useToast()
  const photoRef = useRef<HTMLButtonElement>(null)
  const targetRef = useRef<HTMLButtonElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const memberRef = useRef<HTMLSelectElement>(null)
  const pictureFiles = Array.isArray(content.pictureFiles)
    ? [...content.pictureFiles].sort(
      (firstPicture, secondPicture) =>
        firstPicture.sort_order - secondPicture.sort_order
    )
    : []
  const activePicture = pictureFiles[0] || null
  const feedbackMembers = Array.isArray(members)
    ? members.filter(
      (member) => typeof member === 'string' && member.trim()
    )
    : []

  const [pictureFeedbacks, setPictureFeedbacks] = useState<PictureCommentRow[]>([])
  const [draftPoint, setDraftPoint] = useState<Point | null>(null)
  const [selectedMember, setSelectedMember] = useState('')
  const [feedbackText, setFeedbackText] = useState('')
  const [feedbackErrorMessage, setFeedbackErrorMessage] = useState('')
  const [isFeedbackLoading, setIsFeedbackLoading] = useState(
    Boolean(activePicture?.id)
  )
  const [isFeedbackSubmitting, setIsFeedbackSubmitting] = useState(false)
  const [selection, setSelection] = useState<Selection | null>(null)
  const [imageFailed, setImageFailed] = useState(false)
  const [deletingFeedbackId, setDeletingFeedbackId] = useState<Id | null>(null)
  const [deleteFeedbackTarget, setDeleteFeedbackTarget] = useState<PictureCommentRow | null>(null)

  const hasPicture = Boolean(activePicture?.file_url) && !imageFailed
  const canWrite = hasPicture && Boolean(activePicture?.id) && !isFeedbackSubmitting
  const storageInfo = getLoginUser()
  const isAdmin = storageInfo?.userId === 'admin'

  const getPictureFeedbacks = async (pictureId = activePicture?.id) => {
    if (!pictureId) return

    setIsFeedbackLoading(true)

    const { data, error } = await fetchPictureFeedbacks(pictureId)

    if (error) {
      console.error(error)
      setFeedbackErrorMessage('사진 피드백을 불러오지 못했습니다.')
      setIsFeedbackLoading(false)
      return
    }

    setPictureFeedbacks(data || [])
    setIsFeedbackLoading(false)
    return data
  }

  useEffect(() => {
    const pictureId = activePicture?.id

    if (!pictureId) return undefined

    let isCancelled = false

    void fetchPictureFeedbacks(pictureId).then(({ data, error }) => {
      if (isCancelled) return

      if (error) {
        console.error(error)
        setFeedbackErrorMessage('사진 피드백을 불러오지 못했습니다.')
        setIsFeedbackLoading(false)
        return
      }

      setPictureFeedbacks(data || [])
      setIsFeedbackLoading(false)
    })

    return () => {
      isCancelled = true
    }
  }, [activePicture?.id])

  useLayoutEffect(() => {
    const input = textareaRef.current
    if (!input) return

    input.style.height = 'auto'
    input.style.height = `${input.scrollHeight}px`
  }, [feedbackText])

  useEffect(() => {
    if (!selection) return
    targetRef.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'instant'
        : 'smooth',
      block: 'nearest',
    })
  }, [selection])

  const selectPoint = (x: number, y: number) => {
    setDraftPoint({
      x: Number(getCoordinate(x).toFixed(4)),
      y: Number(getCoordinate(y).toFixed(4)),
    })
    setSelection(null)
    setFeedbackErrorMessage('')
  }

  const handlePicturePointSelect = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (event.detail === 0) {
      selectPoint(draftPoint?.x ?? 50, draftPoint?.y ?? 50)
      return
    }

    const bounds = event.currentTarget.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return

    selectPoint(
      ((event.clientX - bounds.left) / bounds.width) * 100,
      ((event.clientY - bounds.top) / bounds.height) * 100,
    )
  }

  const handlePictureKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    const step = event.shiftKey ? 5 : 1
    const { x, y } = draftPoint ?? { x: 50, y: 50 }

    const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0
    const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0
    if (!dx && !dy) return

    event.preventDefault()
    selectPoint(x + dx, y + dy)
  }

  const cancelPoint = () => {
    setDraftPoint(null)
    setFeedbackErrorMessage('')
    photoRef.current?.focus()
  }

  const handleFeedbackInputChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    setFeedbackText(event.target.value)
    setFeedbackErrorMessage('')
  }

  const handleFeedbackMemberChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedMember(event.target.value)
    setFeedbackErrorMessage('')
  }

  const handleAddFeedback = async (event: React.FormEvent) => {
    event.preventDefault()

    if (!activePicture?.id || !canWrite) return

    if (!draftPoint) {
      photoRef.current?.focus()
      setFeedbackErrorMessage('사진에서 피드백을 남길 위치를 선택해주세요.')
      return
    }

    if (feedbackMembers.length === 0) {
      setFeedbackErrorMessage('프로필에 밴드 멤버를 먼저 등록해주세요.')
      return
    }

    if (!selectedMember || !feedbackMembers.includes(selectedMember)) {
      memberRef.current?.focus()
      setFeedbackErrorMessage('피드백 작성자를 선택해주세요.')
      return
    }

    if (!feedbackText.trim()) {
      textareaRef.current?.focus()
      setFeedbackErrorMessage('피드백 내용을 입력해주세요.')
      return
    }

    setIsFeedbackSubmitting(true)

    const { error } = await supabase
      .from('content_picture_comment')
      .insert([
        {
          content_picture_id: activePicture.id,
          name: selectedMember,
          description: feedbackText.trim(),
          x: draftPoint.x,
          y: draftPoint.y,
        },
      ])

    if (error) {
      console.error(error)
      setFeedbackErrorMessage('사진 피드백 등록에 실패했습니다.')
      setIsFeedbackSubmitting(false)
      return
    }

    setDraftPoint(null)
    setSelectedMember('')
    setFeedbackText('')
    setFeedbackErrorMessage('')
    setIsFeedbackSubmitting(false)

    const updated = await getPictureFeedbacks(activePicture.id)
    const latest = updated?.at(-1)
    if (
      latest &&
      latest.name === selectedMember &&
      latest.description === feedbackText.trim() &&
      latest.x === draftPoint.x &&
      latest.y === draftPoint.y
    ) {
      setSelection({ id: latest.id, target: 'feedback' })
    }
    showToast('사진 피드백이 등록되었습니다.')
  }

  const handleOpenFeedbackDeleteModal = (feedback: PictureCommentRow) => {
    if (!isAdmin) return

    setDeleteFeedbackTarget(feedback)
    setFeedbackErrorMessage('')
  }

  const handleCloseFeedbackDeleteModal = () => {
    if (deletingFeedbackId !== null) return

    setDeleteFeedbackTarget(null)
  }

  const handleDeleteFeedback = async () => {
    if (!isAdmin || !deleteFeedbackTarget || !activePicture?.id || deletingFeedbackId !== null) return

    setDeletingFeedbackId(deleteFeedbackTarget.id)
    setFeedbackErrorMessage('')

    const { error } = await supabase
      .from('content_picture_comment')
      .delete()
      .eq('id', deleteFeedbackTarget.id)
      .eq('content_picture_id', activePicture.id)

    if (error) {
      console.error(error)
      setFeedbackErrorMessage('사진 피드백 삭제에 실패했습니다.')
      setDeletingFeedbackId(null)
      setDeleteFeedbackTarget(null)
      return
    }

    setDeletingFeedbackId(null)
    setDeleteFeedbackTarget(null)
    setSelection(null)

    await getPictureFeedbacks(activePicture.id)
    showToast('사진 피드백이 삭제되었습니다.')
  }

  return (
    <>
      <ModalPortal placement="bottom" onEscapeKey={onClose}>
        <div
          className={styles.sheet}
          role="dialog"
          aria-modal="true"
          aria-labelledby="picture-detail-title"
        >
          <header className={styles.header}>
            <div>
              <h2 id="picture-detail-title">{content.title}</h2>
              <time>{formatDate(content.created_at)}</time>
            </div>
            <button
              type="button"
              className={styles.close}
              onClick={onClose}
              aria-label="사진 상세 모달 닫기"
            >
              <img src={closeIcon} alt="" />
            </button>
          </header>

          <div className={styles.body}>
            {hasPicture ? (
              <>
                <div className={styles.picture}>
                  <button
                    ref={photoRef}
                    type="button"
                    className={styles.photo}
                    onClick={handlePicturePointSelect}
                    onKeyDown={handlePictureKeyDown}
                    disabled={!canWrite}
                    aria-label="사진 피드백 위치 선택"
                    aria-describedby="picture-keys"
                  >
                    <img
                      src={activePicture?.file_url}
                      alt={content.title}
                      draggable="false"
                      onError={() => setImageFailed(true)}
                    />
                  </button>
                  <span id="picture-keys" className={styles.srOnly}>
                    Enter로 중앙을 선택하고 방향키로 위치를 조절하세요.
                  </span>

                  {pictureFeedbacks.map((feedback, index) => {
                    const selected = selection?.id === feedback.id
                    return (
                      <button
                        key={feedback.id}
                        ref={selected && selection.target === 'pin' ? targetRef : null}
                        type="button"
                        className={styles.pin}
                        style={pinPosition(feedback)}
                        onClick={() => setSelection(selected ? null : {
                          id: feedback.id, target: 'feedback',
                        })}
                        aria-pressed={selected}
                        aria-label={`${index + 1}번 사진 피드백 보기`}
                      >
                        <span>{index + 1}</span>
                      </button>
                    )
                  })}

                  {draftPoint && (
                    <span
                      className={styles.draft}
                      style={pinPosition(draftPoint)}
                      aria-hidden="true"
                    >
                      +
                    </span>
                  )}
                </div>

                <div className={styles.guide}>
                  <img src={locationIcon} alt="" />
                  <span role="status">
                    {draftPoint ? '위치를 선택했어요.' : '사진을 눌러 피드백을 남겨보세요.'}
                    {draftPoint && (
                      <span className={styles.srOnly}>
                        가로 {Math.round(draftPoint.x)}%, 세로 {Math.round(draftPoint.y)}%
                      </span>
                    )}
                  </span>
                  {draftPoint && (
                    <button type="button" onClick={cancelPoint} disabled={isFeedbackSubmitting}>
                      선택 취소
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p className={styles.empty}>
                {imageFailed ? '사진을 불러오지 못했어요.' : '등록된 이미지가 없습니다.'}
              </p>
            )}

            <h3 className={styles.heading}>
              피드백 <span>{pictureFeedbacks.length}</span>
            </h3>
            {isFeedbackLoading ? (
              <p className={styles.empty} role="status">피드백을 불러오는 중입니다.</p>
            ) : pictureFeedbacks.length > 0 ? (
              <ol className={styles.list}>
                {pictureFeedbacks.map((feedback, index) => {
                  const selected = selection?.id === feedback.id
                  return (
                    <li key={feedback.id} className={styles.row} data-selected={selected}>
                      <button
                        type="button"
                        ref={selected && selection.target === 'feedback' ? targetRef : null}
                        className={styles.feedback}
                        aria-pressed={selected}
                        disabled={!hasPicture}
                        onClick={() => setSelection({ id: feedback.id, target: 'pin' })}
                      >
                        <span className={styles.number}>{index + 1}</span>
                        <span>
                          <span className={styles.meta}>
                            {feedback.name}
                            <time>{formatDate(feedback.created_at)}</time>
                          </span>
                          <span className={styles.message}>{feedback.description}</span>
                        </span>
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          className={styles.remove}
                          onClick={() => handleOpenFeedbackDeleteModal(feedback)}
                          disabled={deletingFeedbackId === feedback.id}
                          aria-label={`${index + 1}번 사진 피드백 삭제`}
                        >
                          <img src={trashIcon} alt="" />
                        </button>
                      )}
                    </li>
                  )
                })}
              </ol>
            ) : (
              <p className={styles.empty}>아직 피드백이 없어요.</p>
            )}
          </div>

          <form className={styles.form} onSubmit={handleAddFeedback}>
            <div className={styles.editor}>
              <div className={styles.author}>
                <select
                  ref={memberRef}
                  value={selectedMember}
                  onChange={handleFeedbackMemberChange}
                  aria-label="사진 피드백 작성자"
                  disabled={!canWrite || !feedbackMembers.length}
                >
                  <option value="">{feedbackMembers.length ? '이름 선택' : '멤버 없음'}</option>
                  {feedbackMembers.map((member, index) => (
                    <option key={`${member}-${index}`} value={member}>{member}</option>
                  ))}
                </select>
                <img src={chevronIcon} alt="" />
              </div>

              <textarea
                ref={textareaRef}
                rows={1}
                value={feedbackText}
                placeholder="피드백 남기기"
                maxLength={1000}
                onChange={handleFeedbackInputChange}
                aria-label="사진 피드백 내용"
                disabled={!canWrite}
              />

              <button
                type="submit"
                className={styles.send}
                disabled={!canWrite}
                aria-label="사진 피드백 등록"
                aria-busy={isFeedbackSubmitting}
              >
                {isFeedbackSubmitting ? '…' : <img src={commentSendIcon} alt="" />}
              </button>
            </div>
            {feedbackErrorMessage && (
              <p className={styles.error} role="alert">{feedbackErrorMessage}</p>
            )}
          </form>
        </div>
      </ModalPortal>

      {deleteFeedbackTarget && (
        <PlaceResultModal
          type="confirm"
          title="삭제 확인"
          message="선택한 사진 피드백을 삭제하시겠습니까?"
          confirmText="삭제"
          cancelText="취소"
          onClose={handleCloseFeedbackDeleteModal}
          onConfirm={handleDeleteFeedback}
        />
      )}
    </>
  )
}

export default PictureDetailModal
