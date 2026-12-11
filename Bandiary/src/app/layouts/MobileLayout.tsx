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
        {!isLoginPage && <Header isHome={location.pathname === '/home'} />}

        <main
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
