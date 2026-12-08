import type { Place } from '@/pages/place/model/types'
import { useEffect, useRef, useState } from 'react'
type Props = {
  places: Place[]
  selectedPlace: Place | null
  onSelectPlace: (place: Place) => void
  onClearSelection: () => void
}

import styles from '@/pages/place/ui/KakaoMap.module.css'
import parkingMarkerIcon from '@/shared/assets/images/place-parking-marker.svg'
import restaurantMarkerIcon from '@/shared/assets/images/place-restaurant-marker.svg'
import studioMarkerIcon from '@/shared/assets/images/place-studio-marker.svg'
import { loadKakaoMaps } from '@/shared/lib/kakaoMaps'

const seoulCenter = {
  latitude: 37.566826,
  longitude: 126.9786567,
}

const getPlaceKey = (place: Place) => `${place.type}-${place.id}`

const getMarkerIcon = (placeType: string) => {
  if (placeType === 'restaurant') return restaurantMarkerIcon
  if (placeType === 'parking') return parkingMarkerIcon

  return studioMarkerIcon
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
  const markersRef = useRef<{ key: string; marker: kakao.maps.Marker }[]>([])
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

    mapInstanceRef.current = map
    kakao.maps.event.addListener(map, 'click', handleMapClick)

    return () => {
      kakao.maps.event.removeListener(map, 'click', handleMapClick)
      markersRef.current.forEach(({ marker }) => marker.setMap(null))
      markersRef.current = []
      mapInstanceRef.current = null
    }
  }, [kakao])

  // 현재 검색 및 유형 필터에 포함된 모든 장소를 마커로 출력합니다.
  useEffect(() => {
    const map = mapInstanceRef.current

    if (!kakao || !kakao.maps || !map) return

    markersRef.current.forEach(({ marker }) => marker.setMap(null))

    const markerSize = new kakao.maps.Size(40, 50)
    const markerOptions = {
      offset: new kakao.maps.Point(20, 50),
    }

    markersRef.current = places
      .filter((place) => {
        return (
          Number.isFinite(Number(place.latitude)) &&
          Number.isFinite(Number(place.longitude))
        )
      })
      .map((place) => {
        const position = new kakao.maps.LatLng(
          Number(place.latitude),
          Number(place.longitude)
        )

        const markerImage = new kakao.maps.MarkerImage(
          getMarkerIcon(place.type),
          markerSize,
          markerOptions
        )

        const marker = new kakao.maps.Marker({
          map,
          position,
          image: markerImage,
          title: place.name,
        })

        kakao.maps.event.addListener(marker, 'click', () => {
          onSelectPlace(place)
        })

        return {
          key: getPlaceKey(place),
          marker,
        }
      })
  }, [kakao, onSelectPlace, places])

  // 카드 또는 마커를 선택하면 해당 좌표를 확대해 보여줍니다.
  useEffect(() => {
    const map = mapInstanceRef.current

    if (!kakao || !kakao.maps || !map) return

    if (!selectedPlace) {
      markersRef.current.forEach(({ marker }) => marker.setZIndex(1))
      return
    }

    const selectedPosition = new kakao.maps.LatLng(
      Number(selectedPlace.latitude),
      Number(selectedPlace.longitude)
    )

    map.setLevel(4)
    map.panTo(selectedPosition)

    const selectedKey = getPlaceKey(selectedPlace)

    markersRef.current.forEach(({ key, marker }) => {
      marker.setZIndex(key === selectedKey ? 10 : 1)
    })
  }, [kakao, onSelectPlace, places, selectedPlace])

  return (
    <div className={styles.wrap}>
      <div ref={mapContainerRef} className={styles.map} />
      {loadError && <p className={styles.error} role="alert">{loadError}</p>}
    </div>
  )
}

export default KakaoMap
