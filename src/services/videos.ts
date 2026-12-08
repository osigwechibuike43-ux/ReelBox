import { supabase } from '@/lib/supabase'
import type { UploadedVideo } from '@/types/db'
import type { MediaType } from '@/types/tmdb'

const VIDEO_BUCKET = 'rb-videos'
const MEDIA_BUCKET = 'rb-media'

const fail = (error: { message: string } | null) => {
  if (error) throw new Error(error.message)
}

export async function listPublishedVideos(limit = 40): Promise<UploadedVideo[]> {
  const { data, error } = await supabase.from('rb_videos').select('*')
    .eq('is_published', true).order('created_at', { ascending: false }).limit(limit)
  fail(error)
  return (data ?? []) as UploadedVideo[]
}

export async function listAllVideos(): Promise<UploadedVideo[]> {
  const { data, error } = await supabase.from('rb_videos').select('*').order('created_at', { ascending: false }).limit(500)
  fail(error)
  return (data ?? []) as UploadedVideo[]
}

export async function getVideoBySlug(slug: string): Promise<UploadedVideo | null> {
  const { data, error } = await supabase.from('rb_videos').select('*').eq('slug', slug).maybeSingle()
  fail(error)
  return (data as UploadedVideo | null) ?? null
}

export async function getVideoForTitle(mediaType: MediaType, tmdbId: number): Promise<UploadedVideo | null> {
  const { data, error } = await supabase.from('rb_videos').select('*')
    .eq('media_type', mediaType).eq('tmdb_id', tmdbId).eq('is_published', true).limit(1).maybeSingle()
  fail(error)
  return (data as UploadedVideo | null) ?? null
}

export async function getVideoById(id: string): Promise<UploadedVideo | null> {
  const { data, error } = await supabase.from('rb_videos').select('*').eq('id', id).maybeSingle()
  fail(error)
  return (data as UploadedVideo | null) ?? null
}

/** Signed URL valid for 4 hours (long enough for a feature film). */
export async function getStreamUrl(storagePath: string) {
  const { data, error } = await supabase.storage.from(VIDEO_BUCKET).createSignedUrl(storagePath, 4 * 60 * 60)
  fail(error)
  if (!data?.signedUrl) throw new Error('Could not create a stream link')
  return data.signedUrl
}

export async function incrementView(id: string) {
  await supabase.rpc('rb_increment_view', { p_video_id: id })
}

export type VideoInput = Omit<UploadedVideo, 'id' | 'view_count' | 'created_at' | 'updated_at'>

export async function createVideo(input: VideoInput, userId: string) {
  const { data, error } = await supabase.from('rb_videos').insert({ ...input, created_by: userId }).select('*').single()
  fail(error)
  return data as UploadedVideo
}

export async function updateVideo(id: string, input: Partial<VideoInput>) {
  const { data, error } = await supabase.from('rb_videos').update(input).eq('id', id).select('*').single()
  fail(error)
  return data as UploadedVideo
}

export async function deleteVideo(video: UploadedVideo) {
  const { error } = await supabase.from('rb_videos').delete().eq('id', video.id)
  fail(error)
  // Remove the file after the row so a failed storage delete never leaves a broken published entry.
  await supabase.storage.from(VIDEO_BUCKET).remove([video.storage_path])
}

const safeExt = (file: File, allowed: string[], fallback: string) => {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
  return allowed.includes(ext) ? ext : fallback
}

export async function removeVideoFile(path: string) {
  await supabase.storage.from(VIDEO_BUCKET).remove([path])
}

export async function uploadImage(file: File, folder: string) {
  const path = `${folder}/${crypto.randomUUID()}.${safeExt(file, ['jpg', 'jpeg', 'png', 'webp'], 'jpg')}`
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    contentType: file.type, cacheControl: '31536000', upsert: false,
  })
  fail(error)
  return supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl
}
