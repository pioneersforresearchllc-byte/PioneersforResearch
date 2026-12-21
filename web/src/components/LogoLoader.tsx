// A branded loading indicator: the Pioneers logo stays clearly visible, and a
// translucent liquid rises over it with a live wavy surface — like colour being
// poured into it. The logo (used as a mask) shapes the liquid to its outline.

const STYLE_ID = 'phr-logo-loader-style'
function ensureStyle() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return
  const el = document.createElement('style')
  el.id = STYLE_ID
  el.textContent = `
    .phr-jar {
      position: absolute; inset: 0; overflow: hidden; opacity: .55;
      -webkit-mask: url(/logo.png) center/contain no-repeat;
      mask: url(/logo.png) center/contain no-repeat;
    }
    .phr-water {
      position: absolute; left: 0; right: 0; bottom: 0; height: 8%;
      background: linear-gradient(180deg, #e6c476 0%, #c9a24b 48%, #17406f 100%);
      animation: phr-fill 2.9s cubic-bezier(.45,0,.25,1) infinite alternate;
    }
    .phr-water::before, .phr-water::after {
      content: ""; position: absolute; left: 50%; top: 0;
      width: 200%; height: 200%; transform: translate(-50%, -75%);
    }
    .phr-water::before { background: #c9a24b; border-radius: 41%; animation: phr-swirl 6s linear infinite; }
    .phr-water::after  { background: rgba(230,196,118,.55); border-radius: 46%; animation: phr-swirl 10s linear infinite reverse; }
    @keyframes phr-fill { 0% { height: 8%; } 100% { height: 100%; } }
    @keyframes phr-swirl { to { transform: translate(-50%, -75%) rotate(360deg); } }
    @media (prefers-reduced-motion: reduce) {
      .phr-water, .phr-water::before, .phr-water::after { animation: none; }
      .phr-water { height: 100%; }
    }
  `
  document.head.appendChild(el)
}

export function LogoLoader({ size = 64, label }: { size?: number; label?: string }) {
  ensureStyle()
  return (
    <div className="flex flex-col items-center justify-center gap-3 text-center" role="status" aria-label={label ?? 'loading'}>
      <div className="relative animate-pulse" style={{ width: size, height: size }}>
        {/* The logo, clearly visible */}
        <img src="/logo.png" alt="" className="absolute inset-0 h-full w-full object-contain" />
        {/* Translucent liquid rising over it */}
        <div className="phr-jar">
          <div className="phr-water" />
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
