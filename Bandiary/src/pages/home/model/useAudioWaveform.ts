import { useEffect, useState } from 'react'
import type { AudioRow } from '@/shared/api/database.types'

const barCount = 86
const maxFileBytes = 20 * 1024 * 1024
const maxDuration = 10 * 60

// 재생용 오디오와 분리해, 낮은 샘플 레이트로 구간별 평균 음량만 계산합니다.
async function readWaveform(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal })
  if (!response.ok || Number(response.headers.get('content-length')) > maxFileBytes) {
    await response.body?.cancel()
    return
  }

  const bytes = await response.arrayBuffer()
  if (signal.aborted || bytes.byteLength > maxFileBytes) return

  const context = new OfflineAudioContext(1, 1, 8000)
  const buffer = await context.decodeAudioData(bytes)
  if (signal.aborted || !buffer.length) return

  const levels = new Array<number>(barCount).fill(0)
  for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
    const samples = buffer.getChannelData(channel)
    for (let bar = 0; bar < barCount; bar++) {
      const start = Math.floor(bar * samples.length / barCount)
      const end = Math.floor((bar + 1) * samples.length / barCount)
      let energy = 0
      for (let i = start; i < end; i++) {
        energy += samples[i] * samples[i]
      }
      levels[bar] += energy / Math.max(1, end - start)
    }
  }

  const peak = Math.max(...levels)
  if (!peak) return
  return levels.map(level => 6 + 94 * Math.sqrt(level / peak))
}

export function useAudioWaveform(audio: AudioRow | undefined, duration: number) {
  const [cache, setCache] = useState<Map<string, number[]>>(() => new Map())
  const url = audio?.file_url
  const levels = url ? cache.get(url) : undefined
  const canAnalyze = duration > 0 && duration <= maxDuration &&
    (audio?.file_size ?? 0) <= maxFileBytes

  useEffect(() => {
    if (!url || levels || !canAnalyze || typeof OfflineAudioContext === 'undefined') return

    const controller = new AbortController()
    const { signal } = controller
    void readWaveform(url, signal).then(result => {
      if (result && !signal.aborted) {
        setCache(previous => new Map(previous).set(url, result))
      }
    }).catch(() => {
      // CORS 제한이나 디코딩 실패 시 기본 진행 막대로 계속 재생합니다.
    })

    return () => controller.abort()
  }, [url, levels, canAnalyze])

  return levels
}
