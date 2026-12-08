import { getLoginUser } from '@/entities/session'
import type { Content } from '@/pages/home/model/types'
import type { Id, PictureCommentRow } from '@/shared/api/database.types'
import { useEffect, useRef, useState } from 'react'
type Props = {
  content: Content
  members?: string[]
  onClose: () => void
}

import ModalPortal from '@/shared/ui/ModalPortal'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import useToast from '@/shared/ui/useToast'

import supabase from '@/shared/api/supabase'
import { formatDate } from '@/shared/lib/format'

import styles from '@/pages/home/ui/PictureDetailModal.module.css'
import commentSendIcon from '@/shared/assets/images/comment-send.svg'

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

const getPinColorClass = (index: number) => {
  const colorClasses = [
    styles.pinPurple,
    styles.pinGreen,
    styles.pinOrange,
  ]

  return colorClasses[index % colorClasses.length]
}

function PictureDetailModal({ content, members = [], onClose }: Props) {
  const { showToast } = useToast()
  const feedbackItemRefs = useRef(new Map<Id, HTMLDivElement>())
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
  const [draftPoint, setDraftPoint] = useState<{ x: number; y: number } | null>(null)
  const [selectedMember, setSelectedMember] = useState('')
  const [feedbackText, setFeedbackText] = useState('')
  const [feedbackErrorMessage, setFeedbackErrorMessage] = useState('')
  const [isFeedbackLoading, setIsFeedbackLoading] = useState(
    Boolean(activePicture?.id)
  )
  const [isFeedbackSubmitting, setIsFeedbackSubmitting] = useState(false)
  const [selectedFeedbackId, setSelectedFeedbackId] = useState<Id | null>(null)
  const [deletingFeedbackId, setDeletingFeedbackId] = useState<Id | null>(null)
  const [deleteFeedbackTarget, setDeleteFeedbackTarget] = useState<PictureCommentRow | null>(null)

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

  const handlePicturePointSelect = (event: React.MouseEvent<HTMLElement>) => {
    if (!activePicture?.id || isFeedbackSubmitting) return
    if (event.target instanceof Element && event.target.closest('button')) return

    const imageBounds = event.currentTarget.getBoundingClientRect()

    if (!imageBounds.width || !imageBounds.height) return

    const nextX = getCoordinate(
      ((event.clientX - imageBounds.left) / imageBounds.width) * 100
    )
    const nextY = getCoordinate(
      ((event.clientY - imageBounds.top) / imageBounds.height) * 100
    )

    setDraftPoint({
      x: Number(nextX.toFixed(4)),
      y: Number(nextY.toFixed(4)),
    })
    setSelectedFeedbackId(null)
    setFeedbackErrorMessage('')
  }

  const handleFeedbackInputChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFeedbackText(event.target.value)
    setFeedbackErrorMessage('')
  }

  const handleFeedbackMemberChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setSelectedMember(event.target.value)
    setFeedbackErrorMessage('')
  }

  const handleSelectFeedback = (event: React.MouseEvent<HTMLElement>, feedbackId: Id, shouldToggle = false) => {
    event.stopPropagation()

    if (shouldToggle && selectedFeedbackId === feedbackId) {
      setSelectedFeedbackId(null)
      event.currentTarget.blur()
      return
    }

    setSelectedFeedbackId(feedbackId)

    feedbackItemRefs.current.get(feedbackId)?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest',
    })
  }

  const handleAddFeedback = async (event: React.FormEvent) => {
    event.preventDefault()

    if (!activePicture?.id) {
      setFeedbackErrorMessage(
        '사진 데이터를 찾을 수 없습니다. Supabase 사진 테이블을 확인해주세요.'
      )
      return
    }

    if (!draftPoint) {
      setFeedbackErrorMessage('사진에서 피드백을 남길 위치를 선택해주세요.')
      return
    }

    if (feedbackMembers.length === 0) {
      setFeedbackErrorMessage('프로필에 밴드 멤버를 먼저 등록해주세요.')
      return
    }

    if (!selectedMember || !feedbackMembers.includes(selectedMember)) {
      setFeedbackErrorMessage('피드백 작성자를 선택해주세요.')
      return
    }

    if (!feedbackText.trim()) {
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

    await getPictureFeedbacks(activePicture.id)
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
    if (!isAdmin || !deleteFeedbackTarget || !activePicture?.id) return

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
    setSelectedFeedbackId(null)

    await getPictureFeedbacks(activePicture.id)
    showToast('사진 피드백이 삭제되었습니다.')
  }

  return (
    <>
      <ModalPortal onEscapeKey={onClose}>
        <div
          className={`${styles.placeModalCard} ${styles.pictureDetailCard}`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="picture-detail-title"
        >
          <div className={styles.pictureDetailHeader}>
            <div className={styles.pictureDetailHeading}>
              <h2 id="picture-detail-title">{content.title}</h2>
              <time>{formatDate(content.created_at)}</time>
            </div>

            <button
              type="button"
              className={styles.placeModalClose}
              onClick={onClose}
              aria-label="사진 상세 모달 닫기"
            >
              <span className={styles.closeIcon} aria-hidden="true" />
            </button>
          </div>

          <div className={styles.pictureDetailMedia}>
            {activePicture?.file_url ? (
              <>
                <div
                  className={styles.pictureImageLayer}
                  onClick={handlePicturePointSelect}
                  aria-label="사진 피드백 위치 선택 영역"
                >
                  <img
                    src={activePicture.file_url}
                    alt={content.title}
                    draggable="false"
                  />

                  {pictureFeedbacks.map((feedback, index) => {
                    const pinNumber = index + 1
                    const pinColorClass = getPinColorClass(index)

                    return (
                      <button
                        key={feedback.id}
                        type="button"
                        className={`${styles.picturePin} ${pinColorClass} ${selectedFeedbackId === feedback.id
                            ? styles.picturePinActive
                            : ''
                          }`}
                        style={{
                          left: `${getCoordinate(feedback.x)}%`,
                          top: `${getCoordinate(feedback.y)}%`,
                        }}
                        onClick={(event) =>
                          handleSelectFeedback(event, feedback.id, true)
                        }
                        aria-label={`${pinNumber}번 사진 피드백 보기`}
                      >
                        <span>{pinNumber}</span>
                      </button>
                    )
                  })}

                  {draftPoint && (
                    <span
                      className={`${styles.picturePin} ${styles.pictureDraftPin} ${styles.pinPurple}`}
                      style={{
                        left: `${draftPoint.x}%`,
                        top: `${draftPoint.y}%`,
                      }}
                      aria-hidden="true"
                    >
                      <span>+</span>
                    </span>
                  )}
                </div>

                <p className={styles.picturePointGuide}>
                  {draftPoint
                    ? '선택한 위치에 남길 피드백을 입력해주세요.'
                    : '사진을 눌러 피드백 위치를 선택해주세요.'}
                </p>
              </>
            ) : (
              <div className={styles.pictureDetailEmpty}>
                등록된 이미지가 없습니다.
              </div>
            )}
          </div>

          <section
            className={styles.pictureFeedbackSection}
            aria-labelledby="picture-feedback-title"
          >
            <div className={styles.pictureFeedbackHeader}>
              <h3 id="picture-feedback-title">피드백</h3>
              <span>{pictureFeedbacks.length}개</span>
            </div>

            <div className={styles.pictureFeedbackList}>
              {isFeedbackLoading ? (
                <div className={styles.pictureFeedbackEmpty}>
                  사진 피드백을 불러오는 중입니다.
                </div>
              ) : pictureFeedbacks.length > 0 ? (
                pictureFeedbacks.map((feedback, index) => {
                  const pinNumber = index + 1
                  const pinColorClass = getPinColorClass(index)

                  return (
                    <div
                      key={feedback.id}
                      ref={(feedbackItem) => {
                        if (feedbackItem) {
                          feedbackItemRefs.current.set(
                            feedback.id,
                            feedbackItem
                          )
                        } else {
                          feedbackItemRefs.current.delete(feedback.id)
                        }
                      }}
                      className={`${styles.pictureFeedbackItem} ${selectedFeedbackId === feedback.id
                          ? styles.pictureFeedbackItemActive
                          : ''
                        }`}
                    >
                      <button
                        type="button"
                        className={`${styles.pictureFeedbackNumber} ${pinColorClass}`}
                        onClick={(event) =>
                          handleSelectFeedback(event, feedback.id)
                        }
                        aria-label={`${pinNumber}번 위치 강조`}
                      >
                        {pinNumber}
                      </button>

                      <div className={styles.pictureFeedbackBody}>
                        <div className={styles.pictureFeedbackMeta}>
                          <strong>{feedback.name}</strong>
                          <time>{formatDate(feedback.created_at)}</time>
                        </div>
                        <p>{feedback.description}</p>
                      </div>

                      {isAdmin && (
                        <button
                          type="button"
                          className={styles.pictureFeedbackDeleteButton}
                          onClick={() =>
                            handleOpenFeedbackDeleteModal(feedback)
                          }
                          disabled={deletingFeedbackId === feedback.id}
                          aria-label="사진 피드백 삭제"
                        >
                          {deletingFeedbackId === feedback.id ? '...' : '삭제'}
                        </button>
                      )}
                    </div>
                  )
                })
              ) : (
                <div className={styles.pictureFeedbackEmpty}>
                  아직 등록된 사진 피드백이 없습니다.
                </div>
              )}
            </div>

            <form
              className={styles.pictureFeedbackForm}
              onSubmit={handleAddFeedback}
            >
              <div className={styles.pictureFeedbackInputRow}>
                <select
                  value={selectedMember}
                  onChange={handleFeedbackMemberChange}
                  aria-label="사진 피드백 작성자"
                  disabled={
                    isFeedbackSubmitting || feedbackMembers.length === 0
                  }
                >
                  <option value="">
                    {feedbackMembers.length > 0
                      ? '이름 선택'
                      : '등록된 멤버 없음'}
                  </option>

                  {feedbackMembers.map((member, index) => (
                    <option key={`${member}-${index}`} value={member}>
                      {member}
                    </option>
                  ))}
                </select>

                <textarea
                  value={feedbackText}
                  placeholder="피드백 남기기"
                  maxLength={1000}
                  onChange={handleFeedbackInputChange}
                  aria-label="사진 피드백 내용"
                />

                <button
                  type="submit"
                  className={styles.pictureFeedbackSendButton}
                  disabled={isFeedbackSubmitting || !activePicture?.id}
                  aria-label="사진 피드백 등록"
                >
                  {isFeedbackSubmitting ? (
                    <span className={styles.pictureFeedbackSendLoading}>
                      ...
                    </span>
                  ) : (
                    <img
                      src={commentSendIcon}
                      alt=""
                      aria-hidden="true"
                    />
                  )}
                </button>
              </div>

              {feedbackErrorMessage && (
                <p className={styles.pictureFeedbackError}>
                  {feedbackErrorMessage}
                </p>
              )}
            </form>
          </section>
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
