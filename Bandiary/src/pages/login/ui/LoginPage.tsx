import styles from '@/pages/login/ui/LoginPage.module.css'
import clearIcon from '@/shared/assets/images/clear_input.svg'
import logo from '@/shared/assets/images/logo.svg'
import welcomeHandwriting from '@/shared/assets/images/welcome-handwriting.svg'
import { useLoginPage } from '../model/useLoginPage'

function LoginPage() {
  const {
    userIdInputRef,
    passwordInputRef,
    loginForm,
    loadError,
    isUsersLoading,
    isLoginSplashVisible,
    isLoginSplashLeaving,
    errorMessage,
    isUserIdInvalid,
    isPasswordInvalid,
    handleInputChange,
    handleClearInput,
    handleLogin,
    handleSignupContact,
    APP_VERSION,
    BUG_REPORT_EMAIL,
  } = useLoginPage()

  return (
    <div className={`${styles.page} ${styles.loginPage}`}>
      {isLoginSplashVisible && (
        <div
          className={`${styles.loginSplash} ${isLoginSplashLeaving ? styles.leaving : ''
            }`}
          aria-hidden="true"
        >
          <div className={styles.loginSplashContent}>
            <img
              src={welcomeHandwriting}
              alt=""
              className={styles.loginSplashWelcome}
            />
          </div>
        </div>
      )}

      <div
        className={styles.loginCard}
        aria-hidden={isLoginSplashVisible || undefined}
        inert={isLoginSplashVisible || undefined}
      >
        <h1 className={styles.srOnly}>Bandiary 로그인</h1>
        <div className={styles.brandMark}>
          <img src={logo} alt="Bandiary" className={styles.loginLogo} />
        </div>
        <p>밴드를 위한 다이어리 서비스</p>

        <form onSubmit={handleLogin} noValidate>
          <div className={styles.loginForm}>
            <div className={styles.loginField}>
              <label htmlFor="loginUserId" className={styles.loginLabel}>
                아이디
              </label>
              <div className={styles.loginInputWrap}>
                <input
                  id="loginUserId"
                  ref={userIdInputRef}
                  type="text"
                  name="loginUserId"
                  value={loginForm.loginUserId}
                  onChange={handleInputChange}
                  aria-describedby={errorMessage ? 'login-feedback' : undefined}
                  aria-invalid={isUserIdInvalid || undefined}
                  autoComplete="username"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />

                {loginForm.loginUserId && (
                  <button
                    type="button"
                    className={styles.loginClearButton}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => handleClearInput('loginUserId', userIdInputRef)}
                    aria-label="아이디 입력값 지우기"
                  >
                    <img src={clearIcon} alt="" />
                  </button>
                )}
              </div>
            </div>

            <div className={styles.loginField}>
              <label htmlFor="loginPassword" className={styles.loginLabel}>
                비밀번호
              </label>
              <div className={styles.loginInputWrap}>
                <input
                  id="loginPassword"
                  ref={passwordInputRef}
                  type="password"
                  name="loginPassword"
                  value={loginForm.loginPassword}
                  onChange={handleInputChange}
                  aria-describedby={errorMessage ? 'login-feedback' : undefined}
                  aria-invalid={isPasswordInvalid || undefined}
                  autoComplete="current-password"
                  inputMode="numeric"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                />

                {loginForm.loginPassword && (
                  <button
                    type="button"
                    className={styles.loginClearButton}
                    onPointerDown={(event) => event.preventDefault()}
                    onClick={() => handleClearInput('loginPassword', passwordInputRef)}
                    aria-label="비밀번호 입력값 지우기"
                  >
                    <img src={clearIcon} alt="" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <p
            id="login-feedback"
            className={styles.loginError}
            role="status"
            aria-live="polite"
            aria-atomic="true"
          >
            {errorMessage}
          </p>

          <button
            type="submit"
            className={styles.primaryButton}
            disabled={isUsersLoading}
            aria-busy={isUsersLoading}
          >
            {isUsersLoading ? '로그인 준비 중…' : loadError ? '다시 시도' : '로그인'}
          </button>
        </form>

        <p className={styles.signupPrompt}>
          <span>밴드 기록을 시작해볼까요?</span>
          <button
            type="button"
            className={styles.signupTextLink}
            onClick={handleSignupContact}
            aria-label="Sign up 관리자 문의"
          >
            Sign up
          </button>
        </p>
      </div>

      <footer className={styles.loginProductMeta} aria-label="앱 정보">
        <p>
          <span>Product by <strong>Reve</strong></span>
          <span aria-hidden="true">·</span>
          <span>v{APP_VERSION}</span>
        </p>
        <a href={`mailto:${BUG_REPORT_EMAIL}?subject=Bandiary%20버그%20문의`}>
          버그 문의 · {BUG_REPORT_EMAIL}
        </a>
      </footer>
    </div>
  )
}

export default LoginPage
