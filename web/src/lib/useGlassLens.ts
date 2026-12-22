import { useEffect, type RefObject } from 'react'

/**
 * Liquid-glass lens that glides to the link under the pointer (or keyboard
 * focus), stretches while it travels, leans toward the cursor, and rests on
 * the current page's link (aria-current="page"). Used by the site's top nav
 * (axis "x") and the dashboard sidebar (axis "y"). Styles: .glass-lens.
 */
type LensOptions = {
  /** What the lens moves between. */
  item?: string
  /** Where it rests when the pointer leaves. */
  rest?: string
  /** Items wrap onto several rows: follow each item's row and shape. */
  wrap?: boolean
}

export function useGlassLens(
  rootRef: RefObject<HTMLElement | null>,
  lensRef: RefObject<HTMLElement | null>,
  axis: 'x' | 'y',
  deps: unknown[],
) {
  useEffect(() => {
    const root = rootRef.current
    const el = lensRef.current
    if (!root || !el) return
    return attachGlassLens(root, el, axis)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
}

/** The lens without React: returns a cleanup function. */
export function attachGlassLens(root: HTMLElement, el: HTMLElement, axis: 'x' | 'y', opts: LensOptions = {}) {
  {
    const item = opts.item ?? 'a'
    const restSel = opts.rest ?? 'a[aria-current="page"]'
    const vertical = axis === 'y'
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const fine = window.matchMedia('(pointer: fine)')
    let target: HTMLElement | null = null
    let pull = 0
    let frame = 0
    let last = 0
    let p = 0
    let s = 0
    let vp = 0
    let vs = 0
    let shown = false

    const pos = (a: HTMLElement) => (vertical ? a.offsetTop : a.offsetLeft)
    const size = (a: HTMLElement) => (vertical ? a.offsetHeight : a.offsetWidth)
    const resting = () => root.querySelector<HTMLElement>(restSel)
    const paint = () => {
      if (opts.wrap && target) {
        el.style.top = `${target.offsetTop}px`
        el.style.height = `${target.offsetHeight}px`
        el.style.borderRadius = getComputedStyle(target).borderRadius
      }
      const speed = Math.min(Math.abs(vp) / 3500, 0.22)
      if (vertical) {
        el.style.height = `${s}px`
        el.style.transform = `translateY(${p}px) scale(${1 - speed * 0.5}, ${1 + speed})`
      } else {
        el.style.width = `${s}px`
        el.style.transform = `translateX(${p}px) scale(${1 + speed}, ${1 - speed * 0.7})`
      }
    }
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 1 / 30)
      last = now
      frame = 0
      if (!target) return
      const tp = pos(target) + pull
      const ts = size(target)
      // Slightly under-damped spring: a soft overshoot, then it settles.
      vp += (420 * (tp - p) - 28 * vp) * dt
      vs += (420 * (ts - s) - 32 * vs) * dt
      p += vp * dt
      s += vs * dt
      const done = Math.abs(tp - p) < 0.2 && Math.abs(ts - s) < 0.2 && Math.abs(vp) < 4 && Math.abs(vs) < 4
      if (done) {
        p = tp
        s = ts
        vp = vs = 0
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
        p = pos(next)
        s = size(next)
        vp = vs = 0
        shown = true
        paint()
        return
      }
      if (!frame) {
        last = performance.now()
        frame = requestAnimationFrame(tick)
      }
    }
    const linkOf = (t: EventTarget | null) => (t instanceof Element ? t.closest<HTMLElement>(item) : null)
    const onMove = (e: PointerEvent) => {
      if (!fine.matches) return
      const a = linkOf(e.target) ?? target
      if (!a || !root.contains(a)) return
      const r = a.getBoundingClientRect()
      const off = vertical
        ? Math.max(-0.5, Math.min(0.5, (e.clientY - r.top) / r.height - 0.5))
        : Math.max(-0.5, Math.min(0.5, (e.clientX - r.left) / r.width - 0.5))
      const across = vertical ? (e.clientX - r.left) / r.width : off + 0.5
      el.style.setProperty('--lx', `${Math.max(0, Math.min(1, across)) * 100}%`)
      root.dataset.hover = 'true'
      go(a, still.matches ? 0 : off * (vertical ? 6 : 12))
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
  }
}

/**
 * Filter and tab rows in the dashboards: any element marked data-seg gets a
 * glass lens that glides between its buttons and rests on the pressed one
 * (aria-pressed="true"). Display only.
 */
export function watchSegments(root: HTMLElement) {
  const live = new Map<HTMLElement, () => void>()
  const scan = () => {
    root.querySelectorAll<HTMLElement>('[data-seg]').forEach((seg) => {
      if (live.has(seg)) return
      const lens = document.createElement('span')
      lens.className = 'glass-lens is-seg'
      lens.setAttribute('aria-hidden', 'true')
      seg.appendChild(lens)
      const stop = attachGlassLens(seg, lens, 'x', { item: 'button', rest: 'button[aria-pressed="true"]', wrap: true })
      live.set(seg, () => { stop(); lens.remove() })
    })
    live.forEach((stop, seg) => {
      if (!root.contains(seg)) { stop(); live.delete(seg) }
    })
  }
  let frame = 0
  const mo = new MutationObserver(() => {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; scan() })
  })
  scan()
  mo.observe(root, { childList: true, subtree: true })
  return () => { cancelAnimationFrame(frame); mo.disconnect(); live.forEach((stop) => stop()); live.clear() }
}
