import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Download, FileVideo, ImagePlus, X } from 'lucide-react'
import { toast } from 'sonner'
import { z } from 'zod'
import { Seo } from '@/components/layout/Seo'
import { Button } from '@/components/ui/Button'
import { Input, Select, Textarea } from '@/components/ui/Field'
import { ErrorState, PageLoader } from '@/components/ui/States'
import { useAuth } from '@/context/AuthContext'
import { backdropUrl, errorMessage, posterUrl, slugify } from '@/lib/utils'
import { getMovie, getTv } from '@/services/tmdb'
import { readVideoDuration, uploadVideoResumable } from '@/services/upload'
import { createVideo, getVideoById, removeVideoFile, updateVideo, uploadImage } from '@/services/videos'
import NotFound from '../NotFound'

const httpsUrl = z.string().trim().url('Enter a valid URL').refine((u) => u.startsWith('https://'), 'Must start with https://').or(z.literal(''))
const schema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(200),
  slug: z.string().trim().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Lowercase letters, numbers and dashes only').max(120),
  description: z.string().trim().max(5000),
  release_year: z.string().regex(/^(18[89]\d|19\d\d|20\d\d|2100)?$/, 'Enter a 4-digit year'),
  genres: z.string().max(300),
  poster_url: httpsUrl,
  backdrop_url: httpsUrl,
  media_type: z.enum(['', 'movie', 'tv']),
  tmdb_id: z.string().regex(/^\d{0,9}$/, 'Numbers only'),
  license_note: z.string().trim().min(3, 'Describe the rights you hold (e.g. “Licensed from X until 2028”)').max(500),
  is_published: z.boolean(),
})
type Values = z.infer<typeof schema>

const MAX_VIDEO = 5 * 1024 * 1024 * 1024
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']

export default function VideoForm() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const { user } = useAuth()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const existing = useQuery({ queryKey: ['admin', 'video', id], queryFn: () => getVideoById(id!), enabled: isEdit })

  const [file, setFile] = useState<File | null>(null)
  const [duration, setDuration] = useState<number | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [fetchingTmdb, setFetchingTmdb] = useState(false)
  const [slugTouched, setSlugTouched] = useState(isEdit)
  const abortRef = useRef<AbortController | null>(null)

  const { register, handleSubmit, setValue, watch, reset, getValues, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { title: '', slug: '', description: '', release_year: '', genres: '', poster_url: '', backdrop_url: '', media_type: '', tmdb_id: '', license_note: '', is_published: false },
  })

  useEffect(() => {
    const v = existing.data
    if (!v) return
    reset({
      title: v.title, slug: v.slug, description: v.description ?? '', release_year: v.release_year ? String(v.release_year) : '',
      genres: v.genres.join(', '), poster_url: v.poster_url ?? '', backdrop_url: v.backdrop_url ?? '',
      media_type: v.media_type ?? '', tmdb_id: v.tmdb_id ? String(v.tmdb_id) : '', license_note: v.license_note, is_published: v.is_published,
    })
    setDuration(v.duration_seconds)
  }, [existing.data, reset])

  // Warn before closing the tab mid-upload.
  useEffect(() => {
    if (!busy) return
    const h = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [busy])

  const title = watch('title')
  useEffect(() => { if (!slugTouched) setValue('slug', slugify(title ?? '')) }, [title, slugTouched, setValue])

  const pickFile = async (f?: File) => {
    if (!f) return
    if (!VIDEO_TYPES.includes(f.type)) return toast.error('Use an MP4, WebM or MOV file')
    if (f.size > MAX_VIDEO) return toast.error('Videos must be under 5 GB')
    setFile(f)
    setDuration(await readVideoDuration(f))
  }

  const fillFromTmdb = async () => {
    const tmdbId = Number(getValues('tmdb_id'))
    const type = getValues('media_type')
    if (!tmdbId || !type) return toast.error('Choose a type and enter a TMDB ID first')
    setFetchingTmdb(true)
    try {
      const d = type === 'movie' ? await getMovie(tmdbId) : await getTv(tmdbId)
      const t = 'title' in d ? d.title : d.name
      const date = 'release_date' in d ? d.release_date : d.first_air_date
      setValue('title', t, { shouldDirty: true })
      if (!slugTouched) setValue('slug', slugify(t))
      setValue('description', d.overview ?? '', { shouldDirty: true })
      setValue('release_year', date?.slice(0, 4) ?? '', { shouldDirty: true })
      setValue('genres', d.genres.map((g) => g.name).join(', '), { shouldDirty: true })
      setValue('poster_url', posterUrl(d.poster_path, 'w500') ?? '', { shouldDirty: true })
      setValue('backdrop_url', backdropUrl(d.backdrop_path, 'w1280') ?? '', { shouldDirty: true })
      toast.success('Details filled from TMDB')
    } catch (e) {
      toast.error(errorMessage(e, 'Could not find that title on TMDB'))
    } finally {
      setFetchingTmdb(false)
    }
  }

  const uploadArt = async (field: 'poster_url' | 'backdrop_url', f?: File) => {
    if (!f) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 10 * 1024 * 1024) return toast.error('Use a JPG, PNG or WebP under 10 MB')
    try {
      setValue(field, await uploadImage(f, 'artwork'), { shouldDirty: true })
      toast.success('Image uploaded')
    } catch (e) { toast.error(errorMessage(e)) }
  }

  const onSubmit = async (v: Values) => {
    if (!user) return
    if (!isEdit && !file) return toast.error('Choose a video file to upload')
    setBusy(true)
    let uploadedPath: string | null = null
    try {
      if (file) {
        abortRef.current = new AbortController()
        setProgress(0)
        uploadedPath = await uploadVideoResumable(file, v.slug, setProgress, abortRef.current.signal)
      }
      const payload = {
        title: v.title, slug: v.slug, description: v.description || null,
        release_year: v.release_year ? Number(v.release_year) : null,
        genres: v.genres.split(',').map((g) => g.trim()).filter(Boolean).slice(0, 10),
        poster_url: v.poster_url || null, backdrop_url: v.backdrop_url || null,
        media_type: v.media_type || null, tmdb_id: v.tmdb_id ? Number(v.tmdb_id) : null,
        license_note: v.license_note, is_published: v.is_published, duration_seconds: duration,
      }
      if (isEdit && existing.data) {
        const oldPath = existing.data.storage_path
        await updateVideo(existing.data.id, { ...payload, ...(uploadedPath ? { storage_path: uploadedPath } : {}) })
        if (uploadedPath && oldPath !== uploadedPath) await removeVideoFile(oldPath)
      } else {
        await createVideo({ ...payload, storage_path: uploadedPath! }, user.id)
      }
      uploadedPath = null
      toast.success(isEdit ? 'Video updated' : 'Video uploaded')
      void qc.invalidateQueries({ queryKey: ['admin'] })
      void qc.invalidateQueries({ queryKey: ['videos'] })
      navigate('/admin')
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) {
        const msg = errorMessage(e)
        toast.error(/duplicate key.*slug/i.test(msg) ? 'That URL slug is already used — choose another.' : msg)
      }
      // Don't leave orphaned files when the database write fails.
      if (uploadedPath) await removeVideoFile(uploadedPath).catch(() => undefined)
    } finally {
      setBusy(false)
      setProgress(null)
      abortRef.current = null
    }
  }

  if (isEdit && existing.isLoading) return <PageLoader />
  if (isEdit && existing.isError) return <div className="pt-24"><ErrorState message={existing.error.message} onRetry={() => void existing.refetch()} /></div>
  if (isEdit && !existing.data) return <NotFound />

  const poster = watch('poster_url')
  return (
    <div className="container-page max-w-4xl pb-10 pt-24">
      <Seo title={isEdit ? 'Edit video' : 'Upload video'} noindex />
      <Link to="/admin" className="mb-6 inline-flex items-center gap-1 text-sm text-muted hover:text-fg"><ArrowLeft className="h-4 w-4" aria-hidden />Back to dashboard</Link>
      <h1 className="mb-8 text-3xl font-extrabold">{isEdit ? 'Edit video' : 'Upload a licensed video'}</h1>

      <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        <section className="rounded-3xl border border-line bg-surface p-5 sm:p-7">
          <h2 className="mb-4 text-lg font-bold">Video file</h2>
          <label className="flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-line p-8 text-center transition hover:border-accent hover:bg-accent/5"
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void pickFile(e.dataTransfer.files[0]) }}>
            <FileVideo className="h-10 w-10 text-accent" aria-hidden />
            {file ? (
              <span><strong>{file.name}</strong><br /><span className="text-sm text-muted">{(file.size / 1024 / 1024).toFixed(1)} MB{duration ? ` · ${Math.round(duration / 60)} min` : ''}</span></span>
            ) : (
              <span><strong>{isEdit ? 'Replace video (optional)' : 'Drop a video here or click to browse'}</strong><br /><span className="text-sm text-muted">MP4 (H.264/AAC) recommended · WebM or MOV · up to 5 GB</span></span>
            )}
            <input type="file" accept="video/mp4,video/webm,video/quicktime" className="sr-only" disabled={busy} onChange={(e) => void pickFile(e.target.files?.[0])} />
          </label>
          {progress !== null && (
            <div className="mt-4">
              <div className="mb-1 flex justify-between text-sm"><span>Uploading…</span><span className="tabular-nums">{progress}%</span></div>
              <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} />
              </div>
              <button type="button" className="mt-2 inline-flex items-center gap-1 text-sm text-danger hover:underline" onClick={() => abortRef.current?.abort()}><X className="h-3.5 w-3.5" aria-hidden />Cancel upload</button>
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-line bg-surface p-5 sm:p-7">
          <h2 className="mb-1 text-lg font-bold">Link to TMDB (optional)</h2>
          <p className="mb-4 text-sm text-muted">Linking adds a “Watch now” button on the title page and can auto-fill the details below.</p>
          <div className="grid gap-3 sm:grid-cols-[160px_1fr_auto] sm:items-end">
            <Select label="Type" {...register('media_type')}><option value="">None</option><option value="movie">Movie</option><option value="tv">TV show</option></Select>
            <Input label="TMDB ID" inputMode="numeric" placeholder="e.g. 550" {...register('tmdb_id')} error={errors.tmdb_id?.message} />
            <Button type="button" variant="outline" onClick={() => void fillFromTmdb()} loading={fetchingTmdb}><Download className="h-4 w-4" aria-hidden />Fill details</Button>
          </div>
        </section>

        <section className="grid gap-4 rounded-3xl border border-line bg-surface p-5 sm:grid-cols-2 sm:p-7">
          <h2 className="text-lg font-bold sm:col-span-2">Details</h2>
          <Input label="Title" {...register('title')} error={errors.title?.message} wrapClassName="sm:col-span-2" />
          <Input label="URL slug" {...register('slug', { onChange: () => setSlugTouched(true) })} error={errors.slug?.message} hint={`/watch/v/${watch('slug') || 'your-slug'}`} />
          <Input label="Release year" inputMode="numeric" maxLength={4} {...register('release_year')} error={errors.release_year?.message} />
          <Textarea label="Description" rows={5} {...register('description')} error={errors.description?.message} wrapClassName="sm:col-span-2" />
          <Input label="Genres" placeholder="Drama, Comedy" {...register('genres')} hint="Comma separated" wrapClassName="sm:col-span-2" />
          {(['poster_url', 'backdrop_url'] as const).map((field) => (
            <div key={field} className="space-y-2">
              <Input label={field === 'poster_url' ? 'Poster image URL' : 'Backdrop image URL'} placeholder="https://…" {...register(field)} error={errors[field]?.message} />
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-accent hover:underline">
                <ImagePlus className="h-4 w-4" aria-hidden />Upload image
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void uploadArt(field, e.target.files?.[0])} />
              </label>
            </div>
          ))}
          {poster && <img src={poster} alt="Poster preview" className="h-40 w-auto rounded-xl object-cover sm:col-span-2" />}
        </section>

        <section className="space-y-4 rounded-3xl border border-line bg-surface p-5 sm:p-7">
          <h2 className="text-lg font-bold">Rights & visibility</h2>
          <Textarea label="Distribution rights" rows={2} placeholder="e.g. Owned by our studio · Licensed from Acme Films for Nigeria until Dec 2028" {...register('license_note')} error={errors.license_note?.message}
            hint="Required. Only upload content you own or are licensed to stream." />
          <label className="flex items-center gap-3">
            <input type="checkbox" {...register('is_published')} className="h-5 w-5 accent-[var(--accent)]" />
            <span><span className="font-medium">Publish now</span><span className="block text-sm text-muted">Drafts are only visible to admins.</span></span>
          </label>
        </section>

        <div className="flex gap-3">
          <Button type="submit" size="lg" loading={busy}>{isEdit ? 'Save changes' : 'Upload & save'}</Button>
          <Link to="/admin" className="inline-flex h-12 items-center rounded-full px-6 font-semibold hover:bg-surface-2" aria-disabled={busy}>Cancel</Link>
        </div>
      </form>
    </div>
  )
}
