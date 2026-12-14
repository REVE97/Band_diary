import { fetchLoginUsers } from '@/entities/session'
import type { UserRow } from '@/shared/api/database.types'
import { errorDetails } from '@/shared/lib/error'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const LOGIN_SPLASH_SESSION_KEY = 'bandiaryLoginSplashShown'

const LOGIN_SPLASH_FADE_DELAY = 2800

const LOGIN_SPLASH_DURATION = 3450

const APP_VERSION = '0.6.0'

const BUG_REPORT_EMAIL = 'zxcv9675@naver.com'

const LOGIN_ERRORS: Record<string, string> = {
  missing: '아이디와 비밀번호를 모두 입력해주세요.',
  password: '비밀번호는 숫자로 입력해주세요.',
  mismatch: '아이디 또는 비밀번호가 일치하지 않습니다.',
}

const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const shouldShowLoginSplash = () => {
  return (
    !prefersReducedMotion() &&
    sessionStorage.getItem(LOGIN_SPLASH_SESSION_KEY) !== 'true'
  )
}
export function useLoginPage() {

  const navigate = useNavigate()
  const finishNavigation = useRef<(() => void) | null>(null)

  // BrowserRouter가 로그인 화면을 교체한 뒤에 홈 화면을 캡처합니다.
  useLayoutEffect(() => () => {
    finishNavigation.current?.()
    finishNavigation.current = null
  }, [])

  const userIdInputRef = useRef<HTMLInputElement | null>(null)
  const passwordInputRef = useRef<HTMLInputElement | null>(null)

  // 사용자 입력 데이터 상태값
  const [loginForm, setLoginForm] = useState({
    loginUserId: '',
    loginPassword: '',
  })

  const [errorType, setErrorType] = useState('')
  const [loadError, setLoadError] = useState('')
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [isSignupContactVisible, setIsSignupContactVisible] = useState(false)
  const [users, setUsers] = useState<UserRow[]>([])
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
        const { data, error } = await fetchLoginUsers()

        if (!isActive) return
        if (error) throw error

        setUsers(data ?? [])
      } catch (caught) {
        const error = errorDetails(caught)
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

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = event.target

    setLoginForm((prev) => ({
      ...prev,
      [name]: value,
    }))

    setErrorType('')
  }

  // 입력값 초기화
  const handleClearInput = (name: string, inputRef: React.RefObject<HTMLInputElement | null>) => {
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

  const handleLogin = (event: React.FormEvent) => {
    event.preventDefault()
    if (isUsersLoading || finishNavigation.current) return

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

    if (!document.startViewTransition || prefersReducedMotion()) {
      navigate('/home')
      return
    }

    const committed = new Promise<void>((resolve) => {
      finishNavigation.current = resolve
    })
    document.startViewTransition(() => {
      if (finishNavigation.current) navigate('/home')
      return committed
    })
  }

  const handleSignupContact = () => {
    setIsSignupContactVisible((visible) => !visible)
  }
  return {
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
    isSignupContactVisible,
    APP_VERSION,
    BUG_REPORT_EMAIL,
  }
}
