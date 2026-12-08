import { Modal } from '@/components/ui/Modal'

export function TrailerModal({ videoKey, title, onClose }: { videoKey: string | null; title: string; onClose: () => void }) {
  return (
    <Modal open={Boolean(videoKey)} onClose={onClose} title={`${title} — trailer`} hideTitle className="max-w-5xl border-0 bg-black p-0">
      {videoKey && (
        <div className="aspect-video w-full overflow-hidden rounded-2xl">
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoKey)}?autoplay=1&rel=0&modestbranding=1`}
            title={`${title} trailer`}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="h-full w-full"
          />
        </div>
      )}
    </Modal>
  )
}
