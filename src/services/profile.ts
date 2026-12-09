import { supabase } from '@/lib/supabase'
import type { Profile } from '@/types/db'
import { uploadImage } from './videos'

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from('rb_profiles').select('*').eq('id', userId).maybeSingle()
  if (error) throw new Error(error.message)
  if (data) return data as Profile
  // First visit for an account created before ReelBox existed on this auth instance.
  const ensured = await supabase.rpc('rb_ensure_profile')
  if (ensured.error) throw new Error(ensured.error.message)
  return (ensured.data as Profile | null) ?? null
}

export async function updateProfile(userId: string, patch: Partial<Pick<Profile, 'username' | 'display_name' | 'avatar_url' | 'region'>>) {
  const { data, error } = await supabase.from('rb_profiles').update(patch).eq('id', userId).select('*').single()
  if (error) {
    if (error.code === '23505') throw new Error('That username is already taken.')
    throw new Error(error.message)
  }
  return data as Profile
}

export const uploadAvatar = (userId: string, file: File) => uploadImage(file, `avatars/${userId}`)
