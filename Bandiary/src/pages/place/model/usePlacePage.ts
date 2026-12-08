import { getLoginUserId } from '@/entities/session'
import type { Place, PlaceType, SearchPlace } from '@/pages/place/model/types'
import type { PlaceRow } from '@/shared/api/database.types'
import supabase from '@/shared/api/supabase'
import parkingPlaceIcon from '@/shared/assets/images/place-parking.svg'
import restaurantPlaceIcon from '@/shared/assets/images/place-restaurant.svg'
import studioPlaceIcon from '@/shared/assets/images/place-studio.svg'
import { errorDetails } from '@/shared/lib/error'
import { loadKakaoMaps } from '@/shared/lib/kakaoMaps'
import type { ResultModalState } from '@/shared/ui/types'
import useToast from '@/shared/ui/useToast'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchPlaces } from '../api/queries'

// 초기 입력 데이터 초기화
const initialForm = {
  name: '',
  address: '',
  latitude: '',
  longitude: '',
  favorite: false,
}

const getPlaceKey = (place: Place) => `${place.type}-${place.id}`

const placeLabels: Record<string, string> = {
  all: '전체',
  studio: '합주실',
  restaurant: '주변 맛집',
  parking: '주차장',
}

const nearbyRestaurantRadius = 1000

const nearbyRestaurantLimit = 5

const getPlaceIcon = (placeType: string) => {
  if (placeType === 'restaurant') return restaurantPlaceIcon
  if (placeType === 'parking') return parkingPlaceIcon

  return studioPlaceIcon
}
export function usePlacePage() {

  const { showToast } = useToast()
  // 유저 데이터 호출
  const userId = getLoginUserId()

  // 관리자 여부 확인
  const isAdmin = userId === 'admin'

  const [activeFilter, setActiveFilter] = useState('all')
  const [searchKeyword, setSearchKeyword] = useState('')
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [selectedPlace, setSelectedPlace] = useState<Place | null>(null)
  const mapExplorerRef = useRef<HTMLDivElement | null>(null)
  const searchInputRef = useRef<HTMLInputElement | null>(null)
  const nearbyRequestIdRef = useRef(0)

  const [isNearbyRestaurantsOpen, setIsNearbyRestaurantsOpen] =
    useState(false)
  const [nearbyRestaurantList, setNearbyRestaurantList] = useState<SearchPlace[]>([])
  const [isLoadingNearbyRestaurants, setIsLoadingNearbyRestaurants] =
    useState(false)
  const [nearbyRestaurantError, setNearbyRestaurantError] = useState('')

  const [studioList, setStudioList] = useState<PlaceRow[]>([])
  const [restaurantList, setRestaurantList] = useState<PlaceRow[]>([])
  const [parkingList, setParkingList] = useState<PlaceRow[]>([])

  const [isModalOpen, setIsModalOpen] = useState(false)
  const [formType, setFormType] = useState<PlaceType>('studio')
  const [placeForm, setPlaceForm] = useState(initialForm)
  const [errorMessage, setErrorMessage] = useState('')

  const [placeSearchResults, setPlaceSearchResults] = useState<SearchPlace[]>([])
  const [isSearchingPlace, setIsSearchingPlace] = useState(false)

  const [resultModal, setResultModal] = useState<ResultModalState>({
    isOpen: false,
    type: '',
    title: '',
    message: '',
  })

  const [deleteTarget, setDeleteTarget] = useState<Place | null>(null)

  // Supabase studio 테이블 데이터 API 호출
  const getStudio = useCallback(async () => {
    if (!userId) {
      setStudioList([])
      return
    }

    const { data, error } = await fetchPlaces('studio', userId, isAdmin)

    if (error) {
      console.error(error)
    } else {
      setStudioList(data || [])
    }
  }, [isAdmin, userId])

  // Supabase restaurant 테이블 데이터 API 호출
  const getRestaurant = useCallback(async () => {
    if (!userId) {
      setRestaurantList([])
      return
    }

    const { data, error } = await fetchPlaces('restaurant', userId, isAdmin)

    if (error) {
      console.error(error)
    } else {
      setRestaurantList(data || [])
    }
  }, [isAdmin, userId])

  // Supabase parking 테이블 데이터 API 호출
  const getParking = useCallback(async () => {
    if (!userId) {
      setParkingList([])
      return
    }

    const { data, error } = await fetchPlaces('parking', userId, isAdmin)

    if (error) {
      console.error(error)
    } else {
      setParkingList(data || [])
    }
  }, [isAdmin, userId])

  useEffect(() => {
    // Supabase의 초기 장소 목록을 페이지 진입 시 한 번만 조회합니다.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    getStudio()
    getRestaurant()
    getParking()
  }, [getParking, getRestaurant, getStudio])

  useEffect(() => {
    if (isSearchOpen) {
      searchInputRef.current?.focus()
    }
  }, [isSearchOpen])

  // 서로 다른 테이블의 데이터를 지도와 목록에서 사용할 공통 형태로 합칩니다.
  const allPlaces = useMemo(() => {
    return [
      ...studioList.map((place) => ({
        ...place,
        type: 'studio' as const,
      })),
      ...restaurantList.map((place) => ({
        ...place,
        type: 'restaurant' as const,
      })),
      ...parkingList.map((place) => ({
        ...place,
        type: 'parking' as const,
      })),
    ]
  }, [parkingList, restaurantList, studioList])

  const placeCounts = useMemo(() => {
    return {
      all: allPlaces.length,
      studio: studioList.length,
      restaurant: restaurantList.length,
      parking: parkingList.length,
    }
  }, [allPlaces.length, parkingList.length, restaurantList.length, studioList.length])

  // 검색어와 장소 유형 필터를 카드 목록과 지도 마커에 함께 적용합니다.
  const filteredPlaces = useMemo(() => {
    const normalizedKeyword = searchKeyword.trim().toLocaleLowerCase()

    return allPlaces.filter((place) => {
      const matchesType =
        activeFilter === 'all' || place.type === activeFilter

      const searchableText = [place.name, place.address]
        .filter(Boolean)
        .join(' ')
        .toLocaleLowerCase()

      const matchesKeyword =
        !normalizedKeyword || searchableText.includes(normalizedKeyword)

      return matchesType && matchesKeyword
    })
  }, [activeFilter, allPlaces, searchKeyword])

  const favoritePlaces = useMemo(() => {
    return filteredPlaces.filter((place) => place.favorite === true)
  }, [filteredPlaces])

  const listTitle =
    activeFilter === 'all' ? '전체 장소' : placeLabels[activeFilter]

  const resetNearbyRestaurants = useCallback(() => {
    nearbyRequestIdRef.current += 1
    setIsNearbyRestaurantsOpen(false)
    setNearbyRestaurantList([])
    setIsLoadingNearbyRestaurants(false)
    setNearbyRestaurantError('')
  }, [])

  const handleFilterChange = (filterValue: string) => {
    setActiveFilter(filterValue)
    setSelectedPlace(null)
    setIsFilterOpen(false)
    resetNearbyRestaurants()
  }

  const handleSearchKeywordChange = (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setSearchKeyword(event.target.value)
    setSelectedPlace(null)
    resetNearbyRestaurants()
  }

  const handleToggleSearch = () => {
    setIsFilterOpen(false)
    setIsSearchOpen((prev) => !prev)
  }

  const handleToggleFilter = () => {
    setIsSearchOpen(false)
    setIsFilterOpen((prev) => !prev)
  }

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      setIsSearchOpen(false)
    }
  }

  const handlePlaceClick = useCallback(
    (place: Place) => {
      setSelectedPlace(place)
      resetNearbyRestaurants()
    },
    [resetNearbyRestaurants]
  )

  // 목록에서 장소를 선택하면 해당 마커를 표시하고 지도 영역으로 이동합니다.
  const handlePlaceCardClick = useCallback(
    (place: Place) => {
      setSelectedPlace(place)
      resetNearbyRestaurants()
      mapExplorerRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      })
    },
    [resetNearbyRestaurants]
  )

  const handleClearSelectedPlace = useCallback(() => {
    setSelectedPlace(null)
    resetNearbyRestaurants()
  }, [resetNearbyRestaurants])

  const handleOpenKakaoRoute = (event: React.MouseEvent<HTMLElement>, place: { name: string; latitude: string | number; longitude: string | number }) => {
    event.stopPropagation()

    const routeUrl = `https://map.kakao.com/link/to/${encodeURIComponent(
      place.name
    )},${place.latitude},${place.longitude}`

    window.location.href = routeUrl
  }

  const searchNearbyRestaurants = async (place: Place) => {
    const kakao = await loadKakaoMaps()

    return new Promise<kakao.maps.services.PlacesSearchResultItem[]>((resolve, reject) => {
      const latitude = Number(place.latitude)
      const longitude = Number(place.longitude)

      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        reject(new Error('선택한 장소의 위치 정보가 올바르지 않습니다.'))
        return
      }

      const places = new kakao.maps.services.Places()
      const location = new kakao.maps.LatLng(latitude, longitude)

      places.categorySearch(
        'FD6',
        (result, status) => {
          if (status === kakao.maps.services.Status.OK) {
            resolve(result.slice(0, nearbyRestaurantLimit))
            return
          }

          if (status === kakao.maps.services.Status.ZERO_RESULT) {
            resolve([])
            return
          }

          reject(new Error('주변 맛집을 불러오지 못했습니다.'))
        },
        {
          location,
          radius: nearbyRestaurantRadius,
          size: nearbyRestaurantLimit,
          sort: kakao.maps.services.SortBy.DISTANCE,
        }
      )
    })
  }

  const handleToggleNearbyRestaurants = async () => {
    if (!selectedPlace) return

    if (isNearbyRestaurantsOpen) {
      nearbyRequestIdRef.current += 1
      setIsNearbyRestaurantsOpen(false)
      setIsLoadingNearbyRestaurants(false)
      return
    }

    setIsNearbyRestaurantsOpen(true)
    setNearbyRestaurantError('')

    if (nearbyRestaurantList.length > 0) return

    const requestId = nearbyRequestIdRef.current + 1
    nearbyRequestIdRef.current = requestId
    setIsLoadingNearbyRestaurants(true)

    try {
      const results = await searchNearbyRestaurants(selectedPlace)

      if (nearbyRequestIdRef.current !== requestId) return

      setNearbyRestaurantList(results)
    } catch (caught) {
      const error = errorDetails(caught)
      if (nearbyRequestIdRef.current !== requestId) return

      console.error(error)
      setNearbyRestaurantList([])
      setNearbyRestaurantError(error.message)
    } finally {
      if (nearbyRequestIdRef.current === requestId) {
        setIsLoadingNearbyRestaurants(false)
      }
    }
  }

  const getNearbyRestaurantCategory = (restaurant: kakao.maps.services.PlacesSearchResultItem) => {
    const categories = restaurant.category_name?.split(' > ') || []

    return categories.at(-1) || '음식점'
  }

  const getNearbyRestaurantDistance = (restaurant: kakao.maps.services.PlacesSearchResultItem) => {
    const distance = Number(restaurant.distance)

    if (!Number.isFinite(distance)) return ''
    if (distance < 1000) return `${distance.toLocaleString()}m`

    return `${(distance / 1000).toFixed(1)}km`
  }

  const handleOpenNearbyRestaurant = (event: React.MouseEvent<HTMLElement>, restaurant: kakao.maps.services.PlacesSearchResultItem) => {
    event.stopPropagation()

    if (!restaurant.place_url) return

    window.open(restaurant.place_url, '_blank', 'noopener,noreferrer')
  }

  const handleOpenModal = () => {
    setFormType(activeFilter === 'restaurant' || activeFilter === 'parking' ? activeFilter : 'studio')
    setPlaceForm(initialForm)
    setPlaceSearchResults([])
    setErrorMessage('')
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setPlaceForm(initialForm)
    setPlaceSearchResults([])
    setErrorMessage('')
  }

  const handleCloseResultModal = () => {
    setResultModal({
      isOpen: false,
      type: '',
      title: '',
      message: '',
    })
  }

  const handleFormTypeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value
    if (value !== 'studio' && value !== 'restaurant' && value !== 'parking') return
    setFormType(value)
    setPlaceForm(initialForm)
    setPlaceSearchResults([])
    setErrorMessage('')
  }

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { checked, name, type, value } = event.target

    setPlaceForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))

    setErrorMessage('')
  }

  // 카카오 장소명 검색
  const searchPlacesByKeyword = async (keyword: string) => {
    const kakao = await loadKakaoMaps()

    return new Promise<kakao.maps.services.PlacesSearchResultItem[]>((resolve, reject) => {
      const places = new kakao.maps.services.Places()

      places.keywordSearch(keyword, (result, status) => {
        if (status === kakao.maps.services.Status.OK) {
          resolve(result)
          return
        }

        if (status === kakao.maps.services.Status.ZERO_RESULT) {
          reject(new Error('검색 결과가 없습니다.'))
          return
        }

        reject(new Error('장소 검색 중 오류가 발생했습니다.'))
      })
    })
  }

  // 장소명 검색 버튼 클릭
  const handleSearchPlaceKeyword = async (keyword: string) => {
    if (!keyword.trim()) {
      setErrorMessage('검색할 장소명을 입력해주세요.')
      return
    }

    setIsSearchingPlace(true)
    setErrorMessage('')

    try {
      const results = await searchPlacesByKeyword(keyword.trim())

      setPlaceSearchResults(results.slice(0, 5))
    } catch (caught) {
      const error = errorDetails(caught)
      console.error(error)

      setPlaceSearchResults([])
      setErrorMessage(error.message)
    } finally {
      setIsSearchingPlace(false)
    }
  }

  // 카카오 검색 결과 선택
  const handleSelectSearchPlace = (searchedPlace: kakao.maps.services.PlacesSearchResultItem) => {
    const address =
      searchedPlace.road_address_name || searchedPlace.address_name || ''

    setPlaceForm((prev) => ({
      ...prev,
      name: searchedPlace.place_name,
      address,
      latitude: searchedPlace.y,
      longitude: searchedPlace.x,
    }))

    setPlaceSearchResults([])
    setErrorMessage('')
  }

  // 삭제 확인 모달 열기
  const handleOpenDeleteModal = (event: React.MouseEvent<HTMLElement>, place: Place) => {
    event.stopPropagation()

    // 관리자만 삭제 가능
    if (!isAdmin) return

    setDeleteTarget(place)
  }

  // 삭제 확인 모달 닫기
  const handleCloseDeleteModal = () => {
    setDeleteTarget(null)
  }

  // 입력 데이터 타입 검증
  const validateForm = () => {
    const { name, address, latitude, longitude } = placeForm

    if (!name.trim()) {
      return '장소를 검색하고 선택해주세요.'
    }

    if (!address.trim()) {
      return '장소 검색 결과에서 주소를 선택해주세요.'
    }

    if (!latitude || !longitude) {
      return '장소 검색 결과를 선택해야 지도 위치가 등록됩니다.'
    }

    if (
      Number.isNaN(Number(latitude)) ||
      Number.isNaN(Number(longitude))
    ) {
      return '선택한 장소의 위도와 경도 값이 올바르지 않습니다.'
    }

    return ''
  }

  // 합주실, 주변 맛집, 주차장 데이터 입력 API 호출
  const handleAddPlace = async () => {
    const validationMessage = validateForm()

    if (validationMessage) {
      setErrorMessage(validationMessage)
      return
    }

    if (!userId) {
      setErrorMessage('로그인 사용자 정보를 찾을 수 없습니다.')
      return
    }

    const payload = {
      type: formType,
      name: placeForm.name.trim(),
      address: placeForm.address.trim(),
      latitude: Number(placeForm.latitude),
      longitude: Number(placeForm.longitude),
      favorite: Boolean(placeForm.favorite),
      user_id: userId,
    }

    const tableName = formType

    const { error } = await supabase.from(tableName).insert([payload])

    if (error) {
      console.error(error)

      setResultModal({
        isOpen: true,
        type: 'fail',
        title: '등록 실패',
        message:
          '장소 등록 중 오류가 발생했습니다. 입력값 또는 Supabase 설정을 확인해주세요.',
      })

      return
    }

    if (formType === 'studio') {
      await getStudio()
    } else if (formType === 'restaurant') {
      await getRestaurant()
    } else {
      await getParking()
    }

    setActiveFilter(formType)
    setSearchKeyword('')
    setSelectedPlace(null)
    resetNearbyRestaurants()
    handleCloseModal()

    showToast(`${placeLabels[formType]}이 등록되었습니다.`)
  }

  // 합주실, 주변 맛집, 주차장 데이터 삭제 API 호출
  const handleDeletePlace = async () => {
    // 관리자만 삭제 가능
    if (!isAdmin || !deleteTarget) return

    const tableName = deleteTarget.type

    const { error } = await supabase
      .from(tableName)
      .delete()
      .eq('id', deleteTarget.id)

    if (error) {
      console.error(error)

      setResultModal({
        isOpen: true,
        type: 'fail',
        title: '삭제 실패',
        message:
          '장소 삭제 중 오류가 발생했습니다. Supabase 설정을 확인해주세요.',
      })

      setDeleteTarget(null)
      return
    }

    if (deleteTarget.type === 'studio') {
      await getStudio()
    } else if (deleteTarget.type === 'restaurant') {
      await getRestaurant()
    } else {
      await getParking()
    }

    if (
      selectedPlace &&
      getPlaceKey(selectedPlace) === getPlaceKey(deleteTarget)
    ) {
      setSelectedPlace(null)
      resetNearbyRestaurants()
    }

    showToast('장소가 삭제되었습니다.')

    setDeleteTarget(null)
  }
  return {
    isAdmin,
    activeFilter,
    searchKeyword,
    isSearchOpen,
    isFilterOpen,
    selectedPlace,
    mapExplorerRef,
    searchInputRef,
    isNearbyRestaurantsOpen,
    nearbyRestaurantList,
    isLoadingNearbyRestaurants,
    nearbyRestaurantError,
    isModalOpen,
    formType,
    placeForm,
    errorMessage,
    placeSearchResults,
    isSearchingPlace,
    resultModal,
    deleteTarget,
    placeCounts,
    filteredPlaces,
    favoritePlaces,
    listTitle,
    handleFilterChange,
    handleSearchKeywordChange,
    handleToggleSearch,
    handleToggleFilter,
    handleSearchKeyDown,
    handlePlaceClick,
    handlePlaceCardClick,
    handleClearSelectedPlace,
    handleOpenKakaoRoute,
    handleToggleNearbyRestaurants,
    getNearbyRestaurantCategory,
    getNearbyRestaurantDistance,
    handleOpenNearbyRestaurant,
    handleOpenModal,
    handleCloseModal,
    handleCloseResultModal,
    handleFormTypeChange,
    handleInputChange,
    handleSearchPlaceKeyword,
    handleSelectSearchPlace,
    handleOpenDeleteModal,
    handleCloseDeleteModal,
    handleAddPlace,
    handleDeletePlace,
    getPlaceKey,
    placeLabels,
    getPlaceIcon,
  }
}
