import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate, type NavigateOptions, type To } from 'react-router-dom'

export const prefersReducedMotion = () =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function useViewTransitionNavigate() {
  const navigate = useNavigate()
  const location = useLocation()
  const finishNavigation = useRef<(() => void) | null>(null)

  // BrowserRouter가 경로 변경을 DOM에 반영할 때까지 새 화면 캡처를 보류합니다.
  useLayoutEffect(() => () => {
    finishNavigation.current?.()
    finishNavigation.current = null
  }, [location])

  return (to: To, options?: NavigateOptions) => {
    if (finishNavigation.current) return

    if (!document.startViewTransition || prefersReducedMotion()) {
      navigate(to, options)
      return
    }

    const committed = new Promise<void>((resolve) => {
      finishNavigation.current = resolve
    })

    document.startViewTransition(() => {
      if (finishNavigation.current) navigate(to, options)
      return committed
    })
  }
}
