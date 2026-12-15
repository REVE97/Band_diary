import { useEffect, useRef, useState } from 'react'
import type { Place } from '@/pages/place/model/types'
import { loadKakaoMaps } from '@/shared/lib/kakaoMaps'
import controls from './PlaceControls.module.css'
import styles from './KakaoMap.module.css'

type Props = {
  places: Place[]
  selectedPlace: Place | null
  onSelectPlace: (place: Place) => void
  onClearSelection: () => void
}

const seoulCenter = {
  latitude: 37.566826,
  longitude: 126.9786567,
}

const getPlaceKey = (place: Place) => `${place.type}-${place.id}`

type PlaceMarker = {
  key: string
  button: HTMLButtonElement
  overlay: kakao.maps.CustomOverlay
}

function KakaoMap({
  places,
  selectedPlace,
  onSelectPlace,
  onClearSelection,
}: Props) {
  const [kakao, setKakao] = useState<typeof window.kakao | null>(null)
  const [loadError, setLoadError] = useState('')
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const mapInstanceRef = useRef<kakao.maps.Map | null>(null)
  const markersRef = useRef<PlaceMarker[]>([])
  const clearSelectionRef = useRef(onClearSelection)

  useEffect(() => {
    clearSelectionRef.current = onClearSelection
  }, [onClearSelection])

  useEffect(() => {
    let cancelled = false

    loadKakaoMaps()
      .then((sdk) => {
        if (!cancelled) setKakao(sdk)
      })
      .catch((error) => {
        if (!cancelled) setLoadError(error.message)
      })

    return () => {
      cancelled = true
    }
  }, [])

  // SDK 로딩이 끝나면 서울권 전체가 보이는 지도를 생성합니다.
  useEffect(() => {
    if (!kakao || !mapContainerRef.current) return

    const centerPosition = new kakao.maps.LatLng(
      seoulCenter.latitude,
      seoulCenter.longitude
    )

    const map = new kakao.maps.Map(
      mapContainerRef.current,
      {
        center: centerPosition,
        level: 9,
      }
    )

    const handleMapClick = () => {
      clearSelectionRef.current?.()
    }

    // 선택 및 추천 영역이 열리면 지도 높이가 달라집니다.
    const observer = new ResizeObserver(() => {
      const center = map.getCenter()
      map.relayout()
      map.setCenter(center)
    })
    observer.observe(mapContainerRef.current)
    mapInstanceRef.current = map
    kakao.maps.event.addListener(map, 'click', handleMapClick)

    return () => {
      kakao.maps.event.removeListener(map, 'click', handleMapClick)
      observer.disconnect()
      mapInstanceRef.current = null
    }
  }, [kakao])

  // 현재 검색 및 유형 필터에 포함된 모든 장소를 마커로 출력합니다.
  useEffect(() => {
    const map = mapInstanceRef.current

    if (!kakao || !kakao.maps || !map) return

    const markers: PlaceMarker[] = []
    for (const place of places) {
      const latitude = Number(place.latitude)
      const longitude = Number(place.longitude)
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) continue

      const button = document.createElement('button')
      button.type = 'button'
      button.className = styles.pin
      button.title = place.name
      button.setAttribute('aria-label', `${place.name} 선택`)
      // 화면 밖의 마커까지 탭으로 순회하지 않도록 키보드 선택은 목록에서 제공합니다.
      button.tabIndex = -1
      button.onclick = () => onSelectPlace(place)

      const icon = document.createElement('span')
      icon.className = controls.icon
      icon.dataset.type = place.type
      button.append(icon)

      const overlay = new kakao.maps.CustomOverlay({
        map,
        position: new kakao.maps.LatLng(latitude, longitude),
        content: button,
        clickable: true,
        yAnchor: 1,
      })
      markers.push({ key: getPlaceKey(place), button, overlay })
    }
    markersRef.current = markers

    return () => {
      markers.forEach(({ overlay }) => overlay.setMap(null))
      markersRef.current = []
    }
  }, [kakao, onSelectPlace, places])

  useEffect(() => {
    const map = mapInstanceRef.current
    if (!kakao || !map) return

    const selectedKey = selectedPlace && getPlaceKey(selectedPlace)
    markersRef.current.forEach(({ key, button, overlay }) => {
      const selected = key === selectedKey
      button.setAttribute('aria-pressed', String(selected))
      overlay.setZIndex(selected ? 10 : 1)
    })

    if (!selectedPlace) return
    const position = new kakao.maps.LatLng(
      Number(selectedPlace.latitude),
      Number(selectedPlace.longitude)
    )
    map.relayout()
    map.setLevel(4)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      map.setCenter(position)
    } else {
      map.panTo(position)
    }
  }, [kakao, onSelectPlace, places, selectedPlace])

  return (
    <div className={styles.wrap}>
      <div ref={mapContainerRef} className={styles.map} />
      {loadError && <p className={styles.error} role="alert">{loadError}</p>}
    </div>
  )
}

export default KakaoMap
