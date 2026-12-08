import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface RowProps { title: string; href?: string; children: ReactNode; className?: string; subtitle?: string }

/** Horizontal scroller with keyboard-accessible arrow buttons and snap scrolling. */
export function Row({ title, href, children, className, subtitle }: RowProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  const update = useCallback(() => {
    const el = trackRef.current
    if (!el) return
    setEdges({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 8 })
  }, [])

  useEffect(() => {
    update()
    const el = trackRef.current
    if (!el) return
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [update, children])

  const scroll = (dir: 1 | -1) => {
    const el = trackRef.current
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: 'smooth' })
  }

  const arrow = 'absolute top-0 z-10 hidden h-[calc(100%-3rem)] w-12 items-center justify-center bg-gradient-to-r text-fg transition-opacity md:flex'
  return (
    <section className={cn('relative', className)} aria-label={title}>
      <div className="container-page mb-3 flex items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold sm:text-xl">{title}</h2>
          {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
        </div>
        {href && <Link to={href} className="shrink-0 text-sm font-semibold text-accent hover:underline">See all</Link>}
      </div>
      <div className="group/row relative">
        <button aria-label={`Scroll ${title} left`} onClick={() => scroll(-1)} disabled={edges.start}
          className={cn(arrow, 'left-0 from-bg to-transparent', edges.start ? 'pointer-events-none opacity-0' : 'opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100')}>
          <ChevronLeft className="h-8 w-8" aria-hidden />
        </button>
        <div ref={trackRef} onScroll={update}
          className="scrollbar-none flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 pb-2 sm:scroll-px-6 sm:gap-4 sm:px-6 lg:scroll-px-10 lg:px-10">
          {children}
        </div>
        <button aria-label={`Scroll ${title} right`} onClick={() => scroll(1)} disabled={edges.end}
          className={cn(arrow, 'right-0 from-transparent to-bg', edges.end ? 'pointer-events-none opacity-0' : 'opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100')}>
          <ChevronRight className="h-8 w-8" aria-hidden />
        </button>
      </div>
    </section>
  )
}

export const rowItemClass = 'w-[38vw] max-w-[190px] shrink-0 snap-start sm:w-[28vw] md:w-[20vw] lg:w-[15vw] xl:w-[12.5vw]'
