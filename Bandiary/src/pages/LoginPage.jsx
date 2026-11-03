import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import logo from '../assets/images/logo.svg'
import welcomeHandwriting from '../assets/images/welcome-handwriting.svg'
import clearIcon from '../assets/images/clear_input.svg'

import supabase from '../api/supabase'
import styles from './LoginPage.module.css'

const LOGIN_SPLASH_SESSION_KEY = 'bandiaryLoginSplashShown'
const LOGIN_SPLASH_FADE_DELAY = 2800
const LOGIN_SPLASH_DURATION = 3450
const APP_VERSION = '0.4.0'
const BUG_REPORT_EMAIL = 'zxcv9675@naver.com'
const LOGIN_ERRORS = {
  missing: '아이디와 비밀번호를 모두 입력해주세요.',
  password: '비밀번호는 숫자로 입력해주세요.',
  mismatch: '아이디 또는 비밀번호가 일치하지 않습니다.',
}

const shouldShowLoginSplash = () => {
  const prefersReducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches

  return (
    !prefersReducedMotion &&
    sessionStorage.getItem(LOGIN_SPLASH_SESSION_KEY) !== 'true'
  )
}

function LoginPage() {
  const navigate = useNavigate()

  const userIdInputRef = useRef(null)
  const passwordInputRef = useRef(null)

  // 사용자 입력 데이터 상태값
  const [loginForm, setLoginForm] = useState({
    loginUserId: '',
    loginPassword: '',
  })

  const [errorType, setErrorType] = useState('')
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [users, setUsers] = useState([])
  const [isUsersLoading, setIsUsersLoading] = useState(true)
  const [isLoginSplashVisible, setIsLoginSplashVisible] = useState(
    shouldShowLoginSplash
  )
  const [isLoginSplashLeaving, setIsLoginSplashLeaving] = useState(false)

  const errorMessage = loadError || LOGIN_ERRORS[errorType] || ''
  const isUserIdInvalid = errorType === 'mismatch' ||
    (errorType === 'missing' && !loginForm.loginUserId.trim())
  const isPasswordInvalid = errorType === 'mismatch' || errorType === 'password' ||
    (errorType === 'missing' && !loginForm.loginPassword.trim())

  useEffect(() => {
    let isActive = true

    const loadUsers = async () => {
      try {
        const { data, error } = await supabase.from('users').select('*')

        if (!isActive) return
        if (error) throw error

        setUsers(data ?? [])
      } catch (error) {
        if (!isActive) return

        console.error(error)
        setLoadError('사용자 정보를 불러오지 못했습니다.')
      } finally {
        if (isActive) setIsUsersLoading(false)
      }
    }

    loadUsers()

    return () => {
      isActive = false
    }
  }, [loadAttempt])

  useEffect(() => {
    if (!isLoginSplashVisible) return undefined

    const fadeTimer = window.setTimeout(() => {
      setIsLoginSplashLeaving(true)
    }, LOGIN_SPLASH_FADE_DELAY)

    const closeTimer = window.setTimeout(() => {
      sessionStorage.setItem(LOGIN_SPLASH_SESSION_KEY, 'true')
      setIsLoginSplashVisible(false)
    }, LOGIN_SPLASH_DURATION)

    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(closeTimer)
    }
  }, [isLoginSplashVisible])

  const handleInputChange = (event) => {
    const { name, value } = event.target

    setLoginForm((prev) => ({
      ...prev,
      [name]: value,
    }))

    setErrorType('')
  }

  // 입력값 초기화
  const handleClearInput = (name, inputRef) => {
    setLoginForm((prev) => ({
      ...prev,
      [name]: '',
    }))

    setErrorType('')

    // X 버튼 클릭 후에도 input 포커스를 유지
    // 미러링 환경에서 placeholder/입력 이벤트가 섞이는 현상을 줄이기 위함
    requestAnimationFrame(() => {
      if (!inputRef.current) return

      inputRef.current.focus()

      try {
        inputRef.current.setSelectionRange(0, 0)
      } catch {
        // 일부 입력 환경에서는 selection range API를 지원하지 않는다.
      }
    })
  }

  const handleLogin = (event) => {
    event.preventDefault()
    if (isUsersLoading) return

    if (loadError) {
      setLoadError('')
      setErrorType('')
      setIsUsersLoading(true)
      setLoadAttempt((attempt) => attempt + 1)
      return
    }

    const { loginUserId, loginPassword } = loginForm

    if (!loginUserId.trim() || !loginPassword.trim()) {
      setErrorType('missing')
      const firstMissingInput = !loginUserId.trim() ? userIdInputRef : passwordInputRef
      firstMissingInput.current?.focus()
      return
    }

    if (Number.isNaN(Number(loginPassword))) {
      setErrorType('password')
      return
    }

    const matchedUser = users.find(
      (user) =>
        user.userId === loginUserId.trim() &&
        user.password === Number(loginPassword)
    )

    if (!matchedUser) {
      setErrorType('mismatch')
      return
    }

    sessionStorage.setItem(
      'bandiaryLoginUser',
      JSON.stringify({
        id: matchedUser.id,
        userId: matchedUser.userId,
        isLoggedIn: true,
      })
    )

    navigate('/home')
  }

  const handleSignupContact = () => {
    window.alert('회원가입은 관리자에게 문의해주세요.\nzxcv9675@naver.com')
  }

  return (
    <div className={`${styles.page} ${styles.loginPage}`}>
      {isLoginSplashVisible && (
        <div
          className={`${styles.loginSplash} ${
            isLoginSplashLeaving ? styles.leaving : ''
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
