import { useEffect, useRef, useState } from 'react'

/** Fires when the sentinel scrolls near the viewport (infinite scroll, lazy rows). */
export function useInView<T extends Element>(rootMargin = '600px', once = false) {
  const ref = useRef<T | null>(null)
  const [inView, setInView] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return
    }
    const io = new IntersectionObserver(([entry]) => {
      const visible = Boolean(entry?.isIntersecting)
      setInView(visible)
      if (visible && once) io.disconnect()
    }, { rootMargin })
    io.observe(el)
    return () => io.disconnect()
  }, [rootMargin, once])
  return { ref, inView }
}
