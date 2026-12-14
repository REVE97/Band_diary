import type { AudioRow, ContentRow, MediaRow, VideoRow, YoutubeRow } from '@/shared/api/database.types'
export type Content = ContentRow & { audioFiles: AudioRow[]; pictureFiles: MediaRow[]; videoFiles: VideoRow[]; youtubeContent: YoutubeRow | null }
export type AudioDraft = {
  id: string
  file: File
  isSourceVideo: boolean
  title: string
  originalFileName: string
}
export type ProfileForm = {
  description: string
  members: string[]
}
export type ContentForm = {
  title: string
  youtubeUrl: string
}
