import type { Id } from '@/shared/api/database.types'
const LOGIN_USER_SESSION_KEY = 'bandiaryLoginUser'
export type LoginUser = {
  id: Id
  userId: string
  isLoggedIn: true
}
export const getLoginUser = (): LoginUser | null => {
  try {
    const raw = sessionStorage.getItem(LOGIN_USER_SESSION_KEY)
    if (!raw) return null
    const value: unknown = JSON.parse(raw)
    if (!value || typeof value !== 'object') return null
    if (!('isLoggedIn' in value) || value.isLoggedIn !== true ||
      !('userId' in value) || typeof value.userId !== 'string' ||
      !('id' in value) || (typeof value.id !== 'string' && typeof value.id !== 'number')) return null
    return { id: value.id, userId: value.userId, isLoggedIn: true }
  } catch { return null }
}
export const getLoginUserId = () => getLoginUser()?.userId.trim() || ''
