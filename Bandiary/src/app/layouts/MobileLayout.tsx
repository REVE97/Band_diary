type Props = {
  children: React.ReactNode
}
import { useLocation } from 'react-router-dom'

import Header from '@/app/layouts/AppHeader'
import BottomNav from '@/app/layouts/BottomNav'
import styles from '@/app/layouts/MobileLayout.module.css'

function MobileLayout({ children }: Props) {
  const location = useLocation()

  const isLoginPage = location.pathname === '/login'

  return (
    <div className={styles.appRoot}>
      <div className={`${styles.mobileShell} ${isLoginPage ? styles.loginShell : ''}`} data-mobile-shell>
        {!isLoginPage && <Header />}

        {/* 로그인 화면과 앱 화면의 스크롤 위치를 분리해 로고가 항상 보이게 합니다. */}
        <main
          key={isLoginPage ? 'login' : 'app'}
          className={`${styles.pageContent} ${isLoginPage ? styles.loginOnly : ''}`}
          data-page-scroll-container
        >
          {children}
        </main>

        {!isLoginPage && <BottomNav />}
      </div>
    </div>
  )
}

export default MobileLayout
