import { useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { useGlassLens } from '@/lib/useGlassLens'

/**
 * Nav pill with a liquid-glass lens: it glides to the link under the pointer
 * (or keyboard focus), stretches while it travels, leans toward the cursor,
 * and rests on the current page's link (logic: lib/useGlassLens). Styles: .glass-lens in index.css.
 */
export function GlassNav({ label, lang, children }: { label: string; lang: string; children: ReactNode }) {
  const nav = useRef<HTMLElement>(null)
  const lens = useRef<HTMLSpanElement>(null)
  const { pathname } = useLocation()

  useGlassLens(nav, lens, 'x', [pathname, lang])

  return (
    <nav
      ref={nav}
      aria-label={label}
      className="glass-nav relative hidden items-center gap-0.5 whitespace-nowrap rounded-full border border-white/10 bg-white/[0.03] p-1 text-[13.5px] min-[1400px]:text-[14.5px] xl:flex"
    >
      <span ref={lens} aria-hidden="true" className="glass-lens" />
      {children}
    </nav>
  )
}
