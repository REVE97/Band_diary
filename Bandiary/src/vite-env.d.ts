/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_ANON: string
  readonly VITE_KAKAO_API: string
}

interface Window {
  kakao: typeof kakao
  YT: typeof YT
  onYouTubeIframeAPIReady?: () => void
}

interface HTMLVideoElement { webkitEnterFullscreen?: () => void }
