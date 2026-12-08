import { Upload } from 'tus-js-client'
import { env } from '@/lib/config'
import { supabase } from '@/lib/supabase'

const VIDEO_BUCKET = 'rb-videos'

/** Resumable (TUS) upload to Supabase Storage — supports large files and reports progress. */
export async function uploadVideoResumable(file: File, slug: string, onProgress: (pct: number) => void, signal?: AbortSignal): Promise<string> {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Your session expired. Please sign in again.')
  const ext = (file.name.split('.').pop() ?? '').toLowerCase()
  const safeExt = ['mp4', 'webm', 'mov'].includes(ext) ? ext : 'mp4'
  const objectName = `${slug}/${crypto.randomUUID()}.${safeExt}`

  return new Promise<string>((resolve, reject) => {
    const upload = new Upload(file, {
      endpoint: `${env.supabaseUrl}/storage/v1/upload/resumable`,
      retryDelays: [0, 3000, 5000, 10000, 20000],
      headers: { authorization: `Bearer ${token}`, apikey: env.supabaseKey, 'x-upsert': 'false' },
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      chunkSize: 6 * 1024 * 1024, // Supabase requires 6 MB chunks
      metadata: { bucketName: VIDEO_BUCKET, objectName, contentType: file.type || 'video/mp4', cacheControl: '31536000' },
      onError: (err) => reject(new Error(err.message.includes('413') ? 'File is larger than your Supabase storage upload limit.' : `Upload failed: ${err.message}`)),
      onProgress: (sent, total) => onProgress(total ? Math.round((sent / total) * 100) : 0),
      onSuccess: () => resolve(objectName),
    })
    signal?.addEventListener('abort', () => { void upload.abort(true); reject(new DOMException('Upload cancelled', 'AbortError')) })
    upload.findPreviousUploads().then((prev) => {
      if (prev[0]) upload.resumeFromPreviousUpload(prev[0])
      upload.start()
    }).catch(() => upload.start())
  })
}

/** Reads a local video's duration (seconds) without uploading it. */
export function readVideoDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file)
    const v = document.createElement('video')
    v.preload = 'metadata'
    const done = (d: number | null) => { URL.revokeObjectURL(url); resolve(d) }
    v.onloadedmetadata = () => done(Number.isFinite(v.duration) ? Math.round(v.duration) : null)
    v.onerror = () => done(null)
    setTimeout(() => done(null), 10_000)
    v.src = url
  })
}
