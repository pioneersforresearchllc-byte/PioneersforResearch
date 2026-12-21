import { useEffect, useRef, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Nav pill with a liquid-glass lens: it glides to the link under the pointer
 * (or keyboard focus), stretches while it travels, leans toward the cursor,
 * and rests on the current page's link. Styles: .glass-lens in index.css.
 */
export function GlassNav({ label, lang, children }: { label: string; lang: string; children: ReactNode }) {
  const nav = useRef<HTMLElement>(null)
  const lens = useRef<HTMLSpanElement>(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const root = nav.current
    const el = lens.current
    if (!root || !el) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const fine = window.matchMedia('(pointer: fine)')
    let target: HTMLElement | null = null
    let pull = 0
    let frame = 0
    let last = 0
    let x = 0
    let w = 0
    let vx = 0
    let vw = 0
    let shown = false

    const resting = () => root.querySelector<HTMLElement>('a[aria-current="page"]')
    const paint = () => {
      const speed = Math.min(Math.abs(vx) / 3500, 0.22)
      el.style.width = `${w}px`
      el.style.transform = `translateX(${x}px) scale(${1 + speed}, ${1 - speed * 0.7})`
    }
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30)
      last = now
      frame = 0
      if (!target) return
      const tx = target.offsetLeft + pull
      const tw = target.offsetWidth
      // Slightly under-damped spring: a soft overshoot, then it settles.
      vx += (420 * (tx - x) - 28 * vx) * dt
      vw += (420 * (tw - w) - 32 * vw) * dt
      x += vx * dt
      w += vw * dt
      const done = Math.abs(tx - x) < 0.2 && Math.abs(tw - w) < 0.2 && Math.abs(vx) < 4 && Math.abs(vw) < 4
      if (done) {
        x = tx
        w = tw
        vx = vw = 0
      }
      paint()
      if (!done) frame = requestAnimationFrame(tick)
    }
    const go = (next: HTMLElement | null, lean = 0) => {
      target = next
      pull = lean
      el.style.opacity = next ? '1' : '0'
      if (!next) {
        shown = false
        return
      }
      if (!shown || still.matches) {
        // First appearance (or reduced motion): no travel from nowhere.
        x = next.offsetLeft
        w = next.offsetWidth
        vx = vw = 0
        shown = true
        paint()
        return
      }
      if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }
    const linkOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>('a') : null)
    const onMove = (e: PointerEvent) => {
      if (!fine.matches) return
      const a = linkOf(e.target) ?? target
      if (!a) return
      const r = a.getBoundingClientRect()
      const off = Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5))
      el.style.setProperty('--lx', `${(off + 0.5) * 100}%`)
      root.dataset.hover = 'true'
      go(a, still.matches ? 0 : off * 12)
    }
    const rest = () => {
      delete root.dataset.hover
      go(resting())
    }
    const onFocus = (e: FocusEvent) => go(linkOf(e.target))
    const onBlur = (e: FocusEvent) => {
      if (!root.contains(e.relatedTarget as Node | null)) rest()
    }

    rest()
    // Covers font loading, language change and window resizing.
    const ro = new ResizeObserver(() => {
      shown = false
      go(target ?? resting())
    })
    ro.observe(root)
    root.addEventListener('pointermove', onMove)
    root.addEventListener('pointerleave', rest)
    root.addEventListener('focusin', onFocus)
    root.addEventListener('focusout', onBlur)
    return () => {
      cancelAnimationFrame(frame)
      ro.disconnect()
      root.removeEventListener('pointermove', onMove)
      root.removeEventListener('pointerleave', rest)
      root.removeEventListener('focusin', onFocus)
      root.removeEventListener('focusout', onBlur)
    }
  }, [pathname, lang])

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
