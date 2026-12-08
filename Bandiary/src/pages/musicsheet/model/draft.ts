import type { MusicsheetForm } from '@/pages/musicsheet/model/types'
const draftKey = (userId: string) => `bandiaryMusicsheetDraft:${userId}`
const sessions = ['Vocal', 'Guitar', 'Bass', 'Keyboard', 'Drum']

export const readMusicsheetDraft = (userId: string) => {
  if (!userId) return null

  try {
    const raw = sessionStorage.getItem(draftKey(userId))
    if (!raw) return null
    const draft: unknown = JSON.parse(raw)
    if (!draft || typeof draft !== 'object' || !('form' in draft) ||
      !draft.form || typeof draft.form !== 'object' ||
      !('session' in draft.form) || typeof draft.form.session !== 'string' ||
      !sessions.includes(draft.form.session) ||
      !('title' in draft.form) || typeof draft.form.title !== 'string' ||
      !('description' in draft.form) || typeof draft.form.description !== 'string') return null

    const form = {
      session: draft.form.session,
      title: draft.form.title,
      description: draft.form.description,
    }

    // File objects cannot be restored: return to file selection after a reload.
    const step = form.title.trim() && form.description.trim() && 'step' in draft && typeof draft.step === 'number' && draft.step >= 2
      ? 2
      : 1
    return { form, step }
  } catch {
    return null
  }
}

export const saveMusicsheetDraft = (userId: string, form: MusicsheetForm, step: number) => {
  if (!userId) return
  try {
    sessionStorage.setItem(draftKey(userId), JSON.stringify({ form, step }))
  } catch {
    // Storage restrictions must not prevent file selection or navigation.
  }
}

export const clearMusicsheetDraft = (userId: string) => {
  if (!userId) return
  try {
    sessionStorage.removeItem(draftKey(userId))
  } catch {
    // The form can still be closed when session storage is unavailable.
  }
}
