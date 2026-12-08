import type { Id, AudioRow, MediaRow, VideoRow, YoutubeRow } from '@/shared/api/database.types'
import supabase from '@/shared/api/supabase'
import type { Content } from '../model/types'

export async function fetchContentList(userId: string, isAdmin: boolean): Promise<Content[]> {
  let contentQuery = supabase
    .from('content')
    .select('*')

  // 관리자는 전체 콘텐츠를 조회하고 일반 사용자는 자신의 콘텐츠만 조회합니다.
  if (!isAdmin) {
    contentQuery = contentQuery.eq('user_id', userId)
  }

  const { data, error } = await contentQuery
    .order('created_at', { ascending: false })

  if (error) {
    throw error
  }

  const contentList = data || []
  const audioContentIds = contentList
    .filter((item) => item.type === '오디오')
    .map((item) => item.id)
  const pictureContentIds = contentList
    .filter((item) => item.type === '사진')
    .map((item) => item.id)
  const videoContentIds = contentList
    .filter((item) => item.type === '비디오')
    .map((item) => item.id)
  const youtubeContentIds = contentList
    .filter((item) => item.type === '유튜브')
    .map((item) => item.id)

  const audioFilesByContentId = new Map<Id, AudioRow[]>()
  const pictureFilesByContentId = new Map<Id, MediaRow[]>()
  const videoFilesByContentId = new Map<Id, VideoRow[]>()
  const youtubeContentByContentId = new Map<Id, YoutubeRow>()

  if (audioContentIds.length > 0) {
    const { data: audioData, error: audioError } = await supabase
      .from('content_audio')
      .select(
        'id, content_id, title, file_url, storage_path, original_file_name, mime_type, file_size, sort_order, created_at'
      )
      .in('content_id', audioContentIds)
      .order('sort_order', { ascending: true })

    if (audioError) {
      console.error('오디오 목록 조회 실패:', audioError)
    } else {
      const audioFileList = audioData || []

      audioFileList.forEach((audioFile) => {
        const currentAudioFiles =
          audioFilesByContentId.get(audioFile.content_id) || []

        currentAudioFiles.push(audioFile)
        audioFilesByContentId.set(audioFile.content_id, currentAudioFiles)
      })
    }
  }

  if (pictureContentIds.length > 0) {
    const { data: pictureData, error: pictureError } = await supabase
      .from('content_picture')
      .select(
        'id, content_id, file_url, storage_path, original_file_name, mime_type, file_size, sort_order, created_at'
      )
      .in('content_id', pictureContentIds)
      .order('sort_order', { ascending: true })

    if (pictureError) {
      console.error('사진 목록 조회 실패:', pictureError)
    } else {
      const pictureFileList = pictureData || []

      pictureFileList.forEach((pictureFile) => {
        const currentPictureFiles =
          pictureFilesByContentId.get(pictureFile.content_id) || []

        currentPictureFiles.push(pictureFile)
        pictureFilesByContentId.set(
          pictureFile.content_id,
          currentPictureFiles
        )
      })
    }
  }

  if (videoContentIds.length > 0) {
    const { data: videoData, error: videoError } = await supabase
      .from('content_video')
      .select(
        'id, content_id, file_url, storage_path, original_file_name, mime_type, file_size, duration, width, height, sort_order, created_at'
      )
      .in('content_id', videoContentIds)
      .order('sort_order', { ascending: true })

    if (videoError) {
      console.error('비디오 목록 조회 실패:', videoError)
    } else {
      const videoFileList = videoData || []

      videoFileList.forEach((videoFile) => {
        const currentVideoFiles =
          videoFilesByContentId.get(videoFile.content_id) || []

        currentVideoFiles.push(videoFile)
        videoFilesByContentId.set(videoFile.content_id, currentVideoFiles)
      })
    }
  }

  if (youtubeContentIds.length > 0) {
    const { data: youtubeData, error: youtubeError } = await supabase
      .from('content_youtube')
      .select(
        'id, content_id, video_id, original_url, thumbnail_url, channel_title, duration_seconds, created_at'
      )
      .in('content_id', youtubeContentIds)

    if (youtubeError) {
      console.error('유튜브 콘텐츠 조회 실패:', youtubeError)
    } else {
      const youtubeContentList = youtubeData || []

      youtubeContentList.forEach((youtubeContent) => {
        youtubeContentByContentId.set(
          youtubeContent.content_id,
          youtubeContent
        )
      })
    }
  }

  return (
    contentList.map((item) => {
      const savedAudioFiles = audioFilesByContentId.get(item.id) || []
      const savedPictureFiles = pictureFilesByContentId.get(item.id) || []
      const savedVideoFiles = videoFilesByContentId.get(item.id) || []
      const savedYoutubeContent =
        youtubeContentByContentId.get(item.id) || null

      return {
        ...item,
        audioFiles: savedAudioFiles,
        pictureFiles: savedPictureFiles,
        videoFiles: savedVideoFiles,
        youtubeContent: savedYoutubeContent,
      }
    })
  )
}
