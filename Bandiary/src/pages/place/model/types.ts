import type { PlaceRow } from '@/shared/api/database.types'
export type PlaceType = 'studio' | 'restaurant' | 'parking'
export type PlaceFilter = PlaceType | 'all'
export type Place = PlaceRow & { type: PlaceType }
export type PlaceForm = {
  name: string
  address: string
  latitude: string
  longitude: string
  favorite: boolean
}
export type SearchPlace = kakao.maps.services.PlacesSearchResultItem
