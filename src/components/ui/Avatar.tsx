import { useState } from 'react'

export function Avatar({ name, url, size = 36 }: { name: string; url?: string | null; size?: number }) {
  const [failed, setFailed] = useState(false)
  return url && !failed ? (
    <img src={url} alt="" width={size} height={size} onError={() => setFailed(true)} className="rounded-full object-cover" style={{ width: size, height: size }} referrerPolicy="no-referrer" />
  ) : (
    <span className="grid place-items-center rounded-full bg-accent font-bold text-accent-fg" style={{ width: size, height: size }} aria-hidden>
      {name.charAt(0).toUpperCase() || 'U'}
    </span>
  )
}
