import { useState } from 'react'
import { flushSync } from 'react-dom'
import { Link } from 'react-router-dom'

import logo from '@/shared/assets/images/logo.svg'
import logoutIcon from '@/shared/assets/images/logout.svg'
import { useViewTransitionNavigate } from '@/shared/lib/useViewTransitionNavigate'

import styles from '@/app/layouts/AppHeader.module.css'
import LogoutConfirmModal from '@/app/layouts/modal/LogoutConfirmModal'

function AppHeader() {
  const transitionNavigate = useViewTransitionNavigate()

  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false)

  // 로그아웃 아이콘을 눌렀을 때 확인 모달 열기
  const openLogoutModal = () => {
    setIsLogoutModalOpen(true)
  }

  // 취소 버튼 또는 모달 배경을 눌렀을 때 모달 닫기
  const closeLogoutModal = () => {
    setIsLogoutModalOpen(false)
  }

  // 확인 버튼을 눌렀을 때 실제 로그아웃 처리
  const logout = () => {
    // 전환 시작 화면에 확인 모달과 배경 블러가 남지 않도록 먼저 닫습니다.
    flushSync(closeLogoutModal)
    sessionStorage.removeItem('bandiaryLoginUser')
    transitionNavigate('/login', { replace: true })
  }

  return (
    <>
      <header className={styles.header}>
        <Link to="/home" className={styles.logo} draggable={false}>
          <img
            src={logo}
            alt="Bandiary 로고"
            aria-label="로고"
            draggable={false}
          />
        </Link>

        <button
          className={styles.logoutButton}
          type="button"
          aria-label="로그아웃 기능"
          onClick={openLogoutModal}
        >
          <img src={logoutIcon} alt="" draggable={false} />
        </button>
      </header>

      {isLogoutModalOpen && (
        <LogoutConfirmModal
          onClose={closeLogoutModal}
          onConfirm={logout}
        />
      )}
    </>
  )
}

export default AppHeader
