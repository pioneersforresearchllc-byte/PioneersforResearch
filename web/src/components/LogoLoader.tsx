// Loading marks: the gold atom of the homepage. Its styles live in index.html
// (.atm*) so the same picture shows before the app starts.

/**
 * In-page loader while a page's data arrives: the atom at a small size. It
 * fades in after 250 ms, so quick loads show nothing.
 */
export function LogoLoader({ size = 64, label }: { size?: number; label?: string }) {
  return (
    <div className="atom-inline flex flex-col items-center justify-center gap-3 text-center" role="status" aria-label={label ?? 'loading'}>
      <div className="relative" style={{ width: size, height: size }}>
        <div className="absolute left-0 top-0" style={{ transform: `scale(${size / 140})`, transformOrigin: '0 0' }}>
          <AtomMark />
        </div>
      </div>
      {label && <div className="text-[13px] text-muted">{label}</div>}
    </div>
  )
}

/**
 * Full-screen loader for the first open (and waits such as sign-in checks):
 * the gold atom of the homepage, on the page's theme. Its styles live in
 * index.html (.atom-screen) so the same picture shows before the app starts.
 */
export function FullPageLoader() {
  const en = typeof document !== 'undefined' && document.documentElement.dataset.uiLang === 'en'
  return (
    <div className="atom-screen" role="status" aria-label={en ? 'Loading' : 'جارٍ التحميل'}>
      <AtomMark />
      <span className="atm-cap">{en ? 'Loading' : 'جارٍ التحميل'}</span>
    </div>
  )
}

export function AtomMark() {
  return (
    <div className="atm" aria-hidden="true">
      <span className="atm-orbit atm-o1"><i /></span>
      <span className="atm-orbit atm-o2"><i /></span>
      <span className="atm-core" />
    </div>
  )
}
