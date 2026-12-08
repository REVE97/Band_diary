import supabase from '@/shared/api/supabase'
import type { PlaceType } from '../model/types'

export function fetchPlaces(type: PlaceType, userId: string, isAdmin: boolean) {
  let query = supabase.from(type).select('*')
  if (!isAdmin) query = query.eq('user_id', userId)
  return query
}
