import { useRef, useState, type ChangeEventHandler } from 'react'
import type { ProfileForm } from '@/pages/home/model/types'
import profile from '@/shared/assets/images/default_profile.svg'
import ModalPortal from '@/shared/ui/ModalPortal'
import type { InputChange } from '@/shared/ui/types'
import styles from './ProfileEditModal.module.css'

type Props = {
  bandName?: string
  profileForm: ProfileForm
  profileImagePreview: string
  profileImageFileName?: string
  errorMessage: string
  onClose: () => void
  onSubmit: () => Promise<void>
  onInputChange: (event: InputChange) => void
  onMembersChange: (members: string[]) => void
  onImageChange: ChangeEventHandler<HTMLInputElement>
}

function ProfileEditModal({
  bandName,
  profileForm,
  profileImagePreview,
  profileImageFileName,
  errorMessage,
  onClose,
  onSubmit,
  onInputChange,
  onMembersChange,
  onImageChange,
}: Props) {
  const titleRef = useRef<HTMLHeadingElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const memberInputRef = useRef<HTMLInputElement>(null)
  const memberListRef = useRef<HTMLOListElement>(null)
  const [memberName, setMemberName] = useState('')
  const [memberError, setMemberError] = useState('')
  const [saving, setSaving] = useState(false)
  const members = Array.isArray(profileForm.members) ? profileForm.members : []

  const handleMemberAdd = () => {
    const name = memberName.trim()
    if (!name || members.includes(name)) {
      setMemberError(!name ? '밴드원 이름을 입력해주세요.' : '이미 등록된 밴드원입니다.')
    } else {
      onMembersChange([...members, name])
      setMemberName('')
      setMemberError('')
    }

    // 명단 길이가 바뀐 뒤에도 입력란과 오류 메시지가 보이도록 합니다.
    memberInputRef.current?.focus({ preventScroll: true })
    requestAnimationFrame(() => memberInputRef.current?.scrollIntoView({ block: 'nearest' }))
  }

  const handleMemberDelete = (index: number) => {
    onMembersChange(members.filter((_, i) => i !== index))
    setMemberError('')
    requestAnimationFrame(() => {
      const buttons = memberListRef.current?.querySelectorAll('button')
      const next = buttons?.[index] ?? buttons?.[index - 1] ?? memberInputRef.current
      next?.focus()
    })
  }

  const handleSave = async () => {
    if (saving) return
    setSaving(true)
    try {
      await onSubmit()
    } finally {
      setSaving(false)
    }
  }

  return (
    <ModalPortal placement="bottom" initialFocusRef={titleRef} onEscapeKey={saving ? undefined : onClose}>
      <div
        className={styles.sheet}
        role="dialog"
        lang="ko"
        aria-modal="true"
        aria-labelledby="profile-edit-modal-title"
        aria-busy={saving}
      >
        <header className={styles.header}>
          <h2 id="profile-edit-modal-title" tabIndex={-1} ref={titleRef}>프로필 수정</h2>
          <button type="button" className={styles.close} aria-label="프로필 수정 닫기" onClick={onClose} disabled={saving} />
        </header>

        <div className={styles.body}>
          <div className={styles.identity}>
            <img
              className={styles.avatar}
              src={profileImagePreview || profile}
              alt="프로필 사진 미리보기"
            />
            <div className={styles.photoControls}>
              {bandName && <p className={styles.bandName}>{bandName}</p>}
              <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={onImageChange} />
              <button
                type="button"
                className={styles.changePhoto}
                aria-label="프로필 사진 변경"
                disabled={saving}
                onClick={() => fileInputRef.current?.click()}
              >
                사진 변경
              </button>
              {profileImageFileName && <p className={styles.fileName} role="status">{profileImageFileName}</p>}
            </div>
          </div>

          <div className={styles.section}>
            <div className={styles.labelRow}>
              <label htmlFor="profileDescription">밴드 소개</label>
              <span id="profile-description-count">{profileForm.description.length} / 20</span>
            </div>
            <textarea
              id="profileDescription"
              name="description"
              value={profileForm.description}
              maxLength={20}
              aria-describedby="profile-description-count"
              placeholder="밴드 소개를 입력하세요"
              disabled={saving}
              onChange={onInputChange}
            />
          </div>

          <section className={styles.section} aria-labelledby="profile-members-title">
            <div className={styles.labelRow}>
              <h3 id="profile-members-title">밴드원</h3>
              <span aria-live="polite" aria-atomic="true">{members.length}명</span>
            </div>
            {members.length ? (
              <ol className={styles.members} ref={memberListRef}>
                {members.map((member, index) => (
                  <li key={`${member}-${index}`}>
                    <span className={styles.index} aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    <span className={styles.name}>{member}</span>
                    <button
                      type="button"
                      className={styles.remove}
                      aria-label={`${member} 삭제`}
                      onClick={() => handleMemberDelete(index)}
                      disabled={saving}
                    />
                  </li>
                ))}
              </ol>
            ) : (
              <p className={styles.empty}>등록된 밴드원이 없습니다.</p>
            )}

            <div className={styles.addRow}>
              <input
                type="text"
                ref={memberInputRef}
                value={memberName}
                placeholder="밴드원 이름"
                aria-label="추가할 밴드원 이름"
                aria-invalid={Boolean(memberError)}
                aria-describedby={memberError ? 'profile-member-error' : undefined}
                autoComplete="off"
                enterKeyHint="done"
                disabled={saving}
                onChange={(event) => {
                  setMemberName(event.target.value)
                  setMemberError('')
                }}
                onKeyDown={(event) => {
                  if (event.key !== 'Enter' || event.nativeEvent.isComposing || event.keyCode === 229) return
                  event.preventDefault()
                  handleMemberAdd()
                }}
              />
              <button type="button" className={styles.add} aria-label="밴드원 추가" onClick={handleMemberAdd} disabled={saving}>
                추가
              </button>
            </div>
            {memberError && <p id="profile-member-error" className={styles.error} role="alert">{memberError}</p>}
          </section>
        </div>

        <footer className={styles.footer}>
          {errorMessage && <p className={styles.error} role="alert">{errorMessage}</p>}
          <div className={styles.actions}>
            <button type="button" onClick={onClose} disabled={saving}>취소</button>
            <button type="button" className={styles.save} onClick={handleSave} disabled={saving}>
              {saving ? '저장 중…' : '저장하기'}
            </button>
          </div>
        </footer>
      </div>
    </ModalPortal>
  )
}

export default ProfileEditModal
