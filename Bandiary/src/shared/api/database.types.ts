/** Application API contract inferred from existing queries. Regenerate against the
 * live schema when database access is available; this is not a generated schema. */
export type Id = string | number
export type UserRow = {
  id: Id
  userId: string
  password: number
  bandName: string
  description: string | null
  members: string[] | null
  profileImageUrl: string | null
}
export type ContentRow = {
  id: Id
  type: string
  title: string
  user_id: string
  created_at: string
}
export type MediaRow = {
  id: Id
  content_id: Id
  file_url: string
  storage_path: string
  original_file_name: string
  mime_type: string | null
  file_size: number
  sort_order: number
  created_at: string
}
export type AudioRow = MediaRow & { title: string }
export type VideoRow = MediaRow & { duration: number | null; width: number | null; height: number | null }
export type YoutubeRow = {
  id: Id
  content_id: Id
  video_id: string
  original_url: string
  thumbnail_url: string
  channel_title: string | null
  duration_seconds: number | null
  created_at: string
}
export type AudioCommentRow = {
  id: Id
  content_audio_id: Id
  feedback_time: number
  description: string
  created_at: string
}
export type PictureCommentRow = {
  id: Id
  content_picture_id: Id
  name: string
  description: string
  x: number
  y: number
  created_at: string
}
export type ChapterRow = {
  id: Id
  title: string
  start_time_seconds: number
  end_time_seconds: number
  sort_order: number
  created_at: string
}
export type VideoChapterRow = ChapterRow & { content_video_id: Id }
export type YoutubeChapterRow = ChapterRow & { content_youtube_id: Id }
export type PlaceRow = {
  type: string
  id: Id
  name: string
  address: string
  latitude: number
  longitude: number
  favorite: boolean
  user_id: string
  created_at: string
}
export type NoticeRow = {
  name: string | null
  id: Id
  type: string
  title: string
  content: string
  important: boolean
  imageUrl: string | null
  user_id: string
  created_at: string
}
export type MusicsheetRow = {
  id: Id
  session: string
  title: string
  description: string
  fileName: string
  pdfUrl: string | null
  user_id: string
  created_at: string
}
export type ScheduleRow = {
  id: Id
  type: string
  title: string
  schedule_date: string
  start_time: string
  end_time: string
  location: string | null
  description: string | null
  color: string
  user_id: string
  created_at: string
}
type Table<Row, Required extends keyof Row> = {
  Row: Row
  Insert: Pick<Row, Required> & Partial<Omit<Row, Required>>
  Update: Partial<Row>
  Relationships: []
}
export type Database = {
  public: {
    Tables: {
      users: Table<UserRow, 'userId' | 'password'>; content: Table<ContentRow, 'type' | 'title' | 'user_id'>; content_audio: Table<AudioRow, 'content_id' | 'title' | 'file_url' | 'storage_path'>
      content_picture: Table<MediaRow, 'content_id' | 'file_url' | 'storage_path'>; content_video: Table<VideoRow, 'content_id' | 'file_url' | 'storage_path'>; content_youtube: Table<YoutubeRow, 'content_id' | 'video_id' | 'original_url' | 'thumbnail_url'>
      content_audio_comment: Table<AudioCommentRow, 'content_audio_id' | 'feedback_time' | 'description'>; content_picture_comment: Table<PictureCommentRow, 'content_picture_id' | 'name' | 'description' | 'x' | 'y'>
      content_video_chapter: Table<VideoChapterRow, 'content_video_id' | 'title' | 'start_time_seconds' | 'end_time_seconds'>; content_youtube_chapter: Table<YoutubeChapterRow, 'content_youtube_id' | 'title' | 'start_time_seconds' | 'end_time_seconds'>
      studio: Table<PlaceRow, 'name' | 'address' | 'latitude' | 'longitude' | 'user_id'>; restaurant: Table<PlaceRow, 'name' | 'address' | 'latitude' | 'longitude' | 'user_id'>; parking: Table<PlaceRow, 'name' | 'address' | 'latitude' | 'longitude' | 'user_id'>
      notice: Table<NoticeRow, 'type' | 'title' | 'content' | 'user_id'>; musicsheet: Table<MusicsheetRow, 'session' | 'title' | 'description' | 'fileName' | 'pdfUrl' | 'user_id'>; schedule: Table<ScheduleRow, 'type' | 'title' | 'schedule_date' | 'start_time' | 'end_time' | 'user_id'>
    }; Views: { [_ in never]: never }; Functions: { [_ in never]: never }; Enums: { [_ in never]: never }
  }
}
