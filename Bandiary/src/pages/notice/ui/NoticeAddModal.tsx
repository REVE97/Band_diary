import type { NoticeRow } from '@/shared/api/database.types'
import { errorDetails } from '@/shared/lib/error'
import type { ResultMessage } from '@/shared/ui/types'
import { useEffect, useRef, useState } from 'react'
import supabase from '@/shared/api/supabase'
import PlaceResultModal from '@/shared/ui/PlaceResultModal'
import useToast from '@/shared/ui/useToast'
import NoticeIcon from './NoticeIcon'
import NoticeSheet from './NoticeSheet'
import styles from './NoticeAddModal.module.css'

type Props = {
  userId: string
  onClose: () => void
  onAdded?: () => void
  mode?: 'add' | 'edit'
  notice?: NoticeRow | null
  onUpdated?: () => void
  onCancelEdit?: (notice: NoticeRow) => void
}

function NoticeAddModal({
  userId,
  onClose,
  onAdded,
  mode = 'add',
  notice = null,
  onUpdated,
  onCancelEdit
}: Props) {
  const { showToast } = useToast()
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  // 수정 모드 여부
  const isEditMode = mode === 'edit'

  // 공지 / 메모
  const [type, setType] = useState(
    isEditMode
      ? notice?.type ?? '공지'
      : '공지'
  )

  // 제목
  const [title, setTitle] = useState(
    isEditMode
      ? notice?.title ?? ''
      : ''
  )

  // 내용
  const [content, setContent] = useState(
    isEditMode
      ? notice?.content ?? ''
      : ''
  )

  // 중요 공지 여부
  const [important, setImportant] = useState(
    isEditMode
      ? Boolean(notice?.important)
      : false
  )

  // 이미지 파일
  const [imageFile, setImageFile] = useState<File | null>(null)

  // 이미지 미리보기 URL
  const [imagePreview, setImagePreview] = useState(
    isEditMode
      ? notice?.imageUrl ?? ''
      : ''
  )

  // 수정 시 기존 이미지 제거 여부
  const [imageRemoved, setImageRemoved] = useState(false)

  // 등록 진행 여부
  const [submitting, setSubmitting] = useState(false)

  // 결과 Modal
  const [resultModal, setResultModal] = useState<ResultMessage | null>(null)

  // 이미지 미리보기 URL 메모리 해제
  useEffect(() => {
    return () => {
      if (
        imagePreview &&
        imagePreview.startsWith('blob:')
      ) {
        URL.revokeObjectURL(imagePreview)
      }
    }
  }, [imagePreview])

  // 사진 추가 버튼
  const handleImageButtonClick = () => {
    fileInputRef.current?.click()
  }

  // 이미지 파일 선택
  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]

    if (!file) {
      return
    }

    // 이미지 파일 형식인지 확인 
    if (!file.type.startsWith('image/')) {
      event.target.value = ''

      setResultModal({
        type: 'fail',
        title: '이미지 선택 실패',
        message: '이미지 파일만 첨부할 수 있습니다.'
      })

      return
    }

    // 기존 preview URL 제거
    if (
      imagePreview &&
      imagePreview.startsWith('blob:')
    ) {
      URL.revokeObjectURL(imagePreview)
    }

    // 실제 파일 설정
    setImageFile(file)

    // 수정 시 새 이미지 선택
    setImageRemoved(false)

    // 미리보기 URL 생성
    setImagePreview(
      URL.createObjectURL(file)
    )
  }

  // 선택한 이미지 제거
  const removeImage = () => {
    if (
      imagePreview &&
      imagePreview.startsWith('blob:')
    ) {
      URL.revokeObjectURL(imagePreview)
    }

    setImageFile(null)
    setImagePreview('')

    // 수정 시 기존 이미지 제거 처리
    setImageRemoved(true)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // 이미지 업로드
  const uploadImage = async () => {
    // 이미지 업로드 하지 않은 경우
    if (!imageFile) {
      return null
    }

    // 확장자 추출
    const fileExtension =
      imageFile.name
        .split('.')
        .pop()
        ?.toLowerCase() || 'jpg'

    // 파일명 중복 방지를 위한 UUID
    const uniqueFileName =
      typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}`

    // 이미지 저장 경로
    const filePath =
      `notice/${Date.now()}-${uniqueFileName}.${fileExtension}`

    // 이미지 업로드
    const {
      error: uploadError
    } = await supabase.storage
      .from('notice-files')
      .upload(
        filePath,
        imageFile,
        {
          contentType: imageFile.type,
          cacheControl: '3600',
          upsert: false
        }
      )

    if (uploadError) {
      throw uploadError
    }

    // 업로드된 파일의 Public URL 생성
    const { data } = supabase.storage
      .from('notice-files')
      .getPublicUrl(filePath)

    return data.publicUrl
  }

  // 공지 및 메모 등록
  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    // 제목 및 내용 앞뒤 공백 제거
    const trimmedTitle =
      title.trim()

    const trimmedContent =
      content.trim()

    // 제목 검증
    if (!trimmedTitle) {
      setResultModal({
        type: 'fail',
        title: '등록할 수 없습니다',
        message: '제목을 입력해주세요.'
      })

      return
    }

    // 내용 검증
    if (!trimmedContent) {
      setResultModal({
        type: 'fail',
        title: '등록할 수 없습니다',
        message: '내용을 입력해주세요.'
      })

      return
    }

    // 사용자 아이디
    const sessionUserId =
      userId?.trim()

    // 사용자 아이디 확인
    if (!sessionUserId) {
      setResultModal({
        type: 'fail',
        title: '사용자 정보 확인 실패',
        message:
          '작성자 정보를 찾을 수 없습니다. 다시 로그인해주세요.'
      })

      return
    }

    // 수정 데이터 id 확인
    if (
      isEditMode &&
      !notice?.id
    ) {
      setResultModal({
        type: 'fail',
        title: '수정할 수 없습니다',
        message:
          '수정할 게시글 정보를 찾을 수 없습니다.'
      })

      return
    }

    try {
      setSubmitting(true)

      // 이미지 없는 경우
      let imageUrl = null

      // 수정 시 기존 이미지 URL 유지
      if (isEditMode) {
        imageUrl =
          notice?.imageUrl ?? null
      }

      // 수정 시 기존 이미지 제거
      if (imageRemoved) {
        imageUrl = null
      }

      // 이미지 존재 시 Storage 먼저 업로드
      if (imageFile) {
        imageUrl =
          await uploadImage()
      }

      // 수정 모드일 경우 notice 테이블 데이터 수정
      if (isEditMode && notice) {
        let updateQuery = supabase
          .from('notice')
          .update({
            type,
            title: trimmedTitle,
            content: trimmedContent,
            imageUrl,
            important
          })
          .eq(
            'id',
            notice.id
          )

        if (sessionUserId !== 'admin') {
          updateQuery = updateQuery.eq(
            'user_id',
            sessionUserId
          )
        }

        const {
          error
        } = await updateQuery

        if (error) {
          throw error
        }

        onClose()
        showToast(`${type}가 수정되었습니다.`)
        await onUpdated?.()

        return
      }

      // notice 테이블에 데이터 추가
      const {
        error
      } = await supabase
        .from('notice')
        .insert([
          {
            type,
            name: sessionUserId,
            title: trimmedTitle,
            content: trimmedContent,
            imageUrl,
            important,
            user_id: sessionUserId
          }
        ])

      if (error) {
        throw error
      }

      onClose()
      showToast(`${type}가 등록되었습니다.`)
      await onAdded?.()
    } catch (caught) {
      const error = errorDetails(caught) // 등록 실패
      console.error(
        isEditMode
          ? '공지 수정 실패:'
          : '공지 등록 실패:',
        error
      )

      setResultModal({
        type: 'fail',
        title:
          isEditMode
            ? '수정 실패'
            : '등록 실패',
        message:
          isEditMode
            ? '수정 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.'
            : '등록 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.'
      })
    } finally {
      setSubmitting(false)
    }
  }

  // 결과 모달 닫기
  const handleResultClose = () => {
    setResultModal(null)
  }

  // 수정 취소
  const handleModalClose = () => {
    if (isEditMode) {
      if (notice) onCancelEdit?.(notice)

      return
    }

    onClose()
  }

  return (
    <>
      <NoticeSheet
        title={isEditMode ? '글 수정' : '글쓰기'}
        busy={submitting}
        onClose={handleModalClose}
        footer={
          <div className={styles.actions}>
            <button type="button" disabled={submitting} onClick={handleModalClose}>취소</button>
            <button type="submit" form="notice-form" disabled={submitting}>
              {isEditMode
                ? submitting ? '수정 중...' : '수정'
                : submitting ? '등록 중...' : '등록'}
            </button>
          </div>
        }
      >
        <form id="notice-form" className={styles.fields} onSubmit={handleSubmit} noValidate>
          <div className={styles.types} role="group" aria-label="글 유형">
            {(['공지', '메모'] as const).map((option) => (
              <button
                type="button"
                key={option}
                aria-pressed={type === option}
                onClick={() => setType(option)}
                disabled={submitting}
              >
                <NoticeIcon name={option} />{option}
              </button>
            ))}
          </div>

          <div>
            <div className={styles.title}>
              <label htmlFor="notice-title">제목</label>
              <span id="notice-title-count">{title.length} / 100</span>
            </div>
            <input
              id="notice-title"
              type="text"
              required
              maxLength={100}
              aria-describedby="notice-title-count"
              placeholder="제목을 입력하세요"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              disabled={submitting}
            />
          </div>
          <label>
            내용
            <textarea
              required
              placeholder="내용을 입력하세요"
              value={content}
              onChange={(event) => setContent(event.target.value)}
              disabled={submitting}
            />
          </label>

          <div>
            <div className={styles.attachment}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={handleImageChange}
              />
              <button type="button" onClick={handleImageButtonClick} disabled={submitting}>
                <NoticeIcon name="picture" />
                {imagePreview ? '이미지 변경' : '이미지 첨부'}
              </button>
              {imagePreview && (
                <button type="button" className={styles.remove} onClick={removeImage} disabled={submitting}>
                  이미지 제거
                </button>
              )}
            </div>
            {imagePreview && (
              <img className={styles.preview} src={imagePreview} alt="첨부 이미지 미리보기" />
            )}
          </div>

          <label className={styles.pin}>
            <NoticeIcon name="pin" />
            중요 글로 상단에 고정
            <input
              type="checkbox"
              checked={important}
              onChange={(event) => setImportant(event.target.checked)}
              disabled={submitting}
            />
          </label>
        </form>
      </NoticeSheet>

      {/* 결과 모달 */}
      {resultModal && (
        <PlaceResultModal
          type={resultModal.type}
          title={resultModal.title}
          message={resultModal.message}
          onClose={handleResultClose}
        />
      )}
    </>
  )
}

export default NoticeAddModal
