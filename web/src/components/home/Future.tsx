import { useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '@/lib/i18n'
import { HOW_STEPS } from '@/lib/homeContent'
import { buttonClasses } from '@/components/ui/Button'
import { Reveal } from '@/components/Reveal'

// The "2030" layer of the marketing pages: a CSS-only 3D hero scene, cards
// that lean toward the pointer, and the interactive "your journey" showcase.
// All motion is CSS (index.css, the 2030 block) and stops under
// prefers-reduced-motion; pointer effects run only for fine pointers.

function motionAllowed() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** Pointer-follow 3D lean for a `.tilt-card` element. */
function useTilt(max = 7) {
  const onMouseMove = (e: MouseEvent<HTMLElement>) => {
    if (!motionAllowed()) return
    const el = e.currentTarget
    const r = el.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    // Where the glass sheen sits (see .tilt-card::after).
    el.style.setProperty('--mx', `${((x + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--my', `${((y + 0.5) * 100).toFixed(1)}%`)
    el.style.setProperty('--tx', `${(x * max * 2).toFixed(2)}deg`)
    el.style.setProperty('--ty', `${(-y * max * 2).toFixed(2)}deg`)
  }
  const onMouseLeave = (e: MouseEvent<HTMLElement>) => {
    e.currentTarget.style.removeProperty('--tx')
    e.currentTarget.style.removeProperty('--ty')
  }
  return { onMouseMove, onMouseLeave }
}

/** The site's glass card: fades up on scroll, leans toward the pointer and carries a sheen that follows it. */
export function TiltCard({ children, className = '', delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const tilt = useTilt()
  return (
    <Reveal delay={delay} className="h-full">
      <div {...tilt} className={`tilt-card glass-card group h-full overflow-hidden rounded-[26px] hover:border-gold-light/60 ${className}`}>
        {children}
      </div>
    </Reveal>
  )
}

/** A ring of the atom: laid into 3D by `angle`, spinning in its own plane. */
function Orbit({ angle, speed, tone }: { angle: number; speed: '' | 'slow' | 'slower'; tone: 'gold' | 'white' | 'faint' }) {
  const border = tone === 'gold' ? 'border-gold-light/70' : tone === 'white' ? 'border-white/45' : 'border-white/25'
  const dot = tone === 'gold' ? 'h-3.5 w-3.5 bg-white shadow-[0_0_14px_#e0bb68]' : tone === 'white' ? 'h-3 w-3 bg-gold-light' : 'h-3 w-3 bg-white'
  return (
    <div className="p3 absolute inset-[9%]" style={{ transform: `rotateZ(${angle}deg) rotateX(70deg)` }}>
      <div className={`orbit-ring ${speed} absolute inset-0 rounded-full border-[1.5px] ${border}`}>
        <span className={`absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 rounded-full ${dot}`} />
      </div>
    </div>
  )
}

/**
 * Hero visual: the brand's atom in real 3D (three orbits around a glowing
 * core) with floating glass chips at different depths. The whole scene leans
 * toward the pointer. Purely illustrative, so hidden from assistive tech.
 */
export function HeroScene3D() {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const scene = useRef<HTMLDivElement>(null)
  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    if (!motionAllowed() || !scene.current) return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    scene.current.style.setProperty('--rx', `${Math.round(8 - y * 24)}deg`)
    scene.current.style.setProperty('--ry', `${Math.round(-14 + x * 36)}deg`)
  }
  const reset = () => {
    scene.current?.style.removeProperty('--rx')
    scene.current?.style.removeProperty('--ry')
  }
  return (
    <div
      onMouseMove={onMove}
      onMouseLeave={reset}
      className="scene-3d relative mx-auto grid h-[320px] w-full max-w-[480px] place-items-center sm:h-[460px]"
      aria-hidden="true"
    >
      <div ref={scene} className="p3 scene-tilt relative aspect-square w-[78%] sm:w-[88%]">
        <div className="atom-core absolute left-1/2 top-1/2 h-14 w-14 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle_at_35%_35%,#fff3d1,#e0bb68_45%,#8a6428)] sm:h-16 sm:w-16" />
        <Orbit angle={0} speed="" tone="gold" />
        <Orbit angle={60} speed="slow" tone="white" />
        <Orbit angle={-60} speed="slower" tone="faint" />

        <div className="absolute end-0 top-[4%] whitespace-nowrap rounded-2xl border border-white/15 bg-[#0c1a32]/80 px-3 py-2.5 backdrop-blur-md sm:end-[2%] sm:top-[6%] sm:px-4 sm:py-3" style={{ transform: 'translateZ(120px)' }}>
          <div className="text-[11.5px] text-white/60">{ar ? 'التحليل الإحصائي' : 'Statistical analysis'}</div>
          <div dir="ltr" className="text-[15px] font-bold text-white">p &lt; 0.05 ✓</div>
        </div>
        <div className="absolute bottom-[42%] end-[-6%] whitespace-nowrap rounded-2xl bg-[#f7f9fc] px-3 py-2 text-[12.5px] font-bold sm:bottom-[26%] sm:end-0 sm:px-4 sm:py-2.5 sm:text-[13.5px] text-[#0b1f3a] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.6)]" style={{ transform: 'translateZ(80px)' }}>
          {ar ? 'إشراف فردي 1:1' : '1:1 mentoring'}
        </div>
        <div className="absolute bottom-[2%] start-[4%] whitespace-nowrap rounded-2xl bg-gold-light px-3 py-2.5 text-ink sm:bottom-[6%] sm:px-4 sm:py-3 shadow-[0_24px_50px_-20px_rgba(201,162,75,0.7)]" style={{ transform: 'translateZ(160px)' }}>
          <div className="text-[11px] font-semibold sm:text-[11.5px]">{ar ? 'شهادة موثّقة' : 'Verified certificate'}</div>
          <div className="text-[13px] font-bold sm:text-[14px]">{ar ? 'قابلة للتحقق برمز QR' : 'Checkable by QR code'}</div>
        </div>
      </div>
    </div>
  )
}

// What each step gives you, shown as chips in the journey panel.
const STEP_FEATURES: { ar: string[]; en: string[] }[] = [
  { ar: ['نموذج قصير في دقيقتين', 'رفع ملفاتك بأمان', 'بدون أي التزام'], en: ['A two-minute form', 'Upload your files securely', 'No commitment'] },
  { ar: ['سعر واضح قبل البدء', 'خطة زمنية مكتوبة', 'دفع إلكتروني آمن'], en: ['A clear price up front', 'A written timeline', 'Secure online payment'] },
  { ar: ['محادثة مباشرة مع المختص', 'جلسات فيديو عند الحاجة', 'تتبّع التقدّم من لوحتك'], en: ['Direct chat with your specialist', 'Video sessions when needed', 'Track progress in your dashboard'] },
  { ar: ['تسليم مع الشرح', 'تعديلات ضمن النطاق', 'سرية تامة لعملك'], en: ['Delivery with explanations', 'In-scope revisions', 'Your work kept confidential'] },
]

/**
 * "Your journey" showcase: pick a step to see what happens in it. Every panel
 * ends with the way in, so visitors act instead of only reading.
 */
export function JourneyShowcase() {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const [step, setStep] = useState(0)
  const tabs = useRef<(HTMLButtonElement | null)[]>([])
  const [title, text] = HOW_STEPS[step][lang]
  const feats = STEP_FEATURES[step][lang]

  // Arrow keys move between the steps (tabs pattern).
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const next = e.key === 'ArrowDown' || e.key === (ar ? 'ArrowLeft' : 'ArrowRight') ? 1 : e.key === 'ArrowUp' || e.key === (ar ? 'ArrowRight' : 'ArrowLeft') ? -1 : 0
    if (!next) return
    e.preventDefault()
    const j = (i + next + HOW_STEPS.length) % HOW_STEPS.length
    setStep(j)
    tabs.current[j]?.focus()
  }

  return (
    <section id="journey" className="ink-surface glow-bottom px-4 py-16 md:px-16 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3.5 py-1 text-[13px] font-semibold text-gold-light">
              <span className="h-1.5 w-1.5 rounded-full bg-gold-light" /> {ar ? 'كيف نعمل' : 'How it works'}
            </div>
            <h2 className="font-heading text-[30px] font-bold leading-tight text-white md:text-[48px]">
              {ar ? 'رحلتك معنا، ' : 'Your journey with us, '}
              <span className="text-gold-light">{ar ? 'خطوة بخطوة' : 'step by step'}</span>
            </h2>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/quote" className={buttonClasses('gold', 'lg')}>
              {ar ? 'ابدأ طلبك الآن' : 'Start your request'} <span aria-hidden>{ar ? '←' : '→'}</span>
            </Link>
            <Link to="/book" className={buttonClasses('glass', 'lg')}>
              {ar ? 'احجز موعدًا' : 'Book a meeting'}
            </Link>
          </div>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)]">
          <div role="tablist" aria-label={ar ? 'مراحل الرحلة' : 'Journey steps'} aria-orientation="vertical" className="flex flex-col gap-2.5">
            {HOW_STEPS.map((s, i) => {
              const on = i === step
              return (
                <button
                  key={i}
                  ref={(el) => {
                    tabs.current[i] = el
                  }}
                  type="button"
                  role="tab"
                  id={`journey-tab-${i}`}
                  aria-selected={on}
                  aria-controls="journey-panel"
                  tabIndex={on ? 0 : -1}
                  onClick={() => setStep(i)}
                  onKeyDown={(e) => onKey(e, i)}
                  className={`flex items-center gap-4 rounded-2xl border px-5 py-4 text-start transition-colors duration-200 ${
                    on ? 'border-gold-light/70 bg-gold/12 text-white' : 'border-white/10 bg-white/[0.03] text-white/65 hover:border-white/25 hover:text-white'
                  }`}
                >
                  <span className="font-heading text-[26px] font-bold text-gold-light" dir="ltr">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="text-[16.5px] font-semibold">{s[lang][0]}</span>
                </button>
              )
            })}
          </div>

          <div
            id="journey-panel"
            role="tabpanel"
            aria-labelledby={`journey-tab-${step}`}
            className="glass-card min-h-[340px] rounded-[28px] p-7 md:p-11"
          >
            {/* key: the panel remounts, so its entrance plays on every step. */}
            <div key={step} className="zoom-in">
              <div className="text-[14px] font-bold text-gold-light">
                {ar ? 'المرحلة' : 'Step'} <span dir="ltr">{String(step + 1).padStart(2, '0')}</span>
              </div>
              <h3 className="font-heading mb-3 mt-1 text-[28px] font-bold text-white md:text-[38px]">{title}</h3>
              <p className="mb-7 max-w-2xl text-[16.5px] leading-8 text-[#c4cede]">{text}</p>
              <ul className="mb-8 grid gap-3 sm:grid-cols-3">
                {feats.map((f, i) => (
                  <li
                    key={f}
                    className="rise-in flex items-center gap-2.5 rounded-2xl border border-white/10 bg-ink/60 px-4 py-3.5 text-[14.5px] text-white"
                    style={{ animationDelay: `${0.12 + i * 0.08}s` }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e0bb68" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M5 12l5 5L20 7" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap items-center gap-3">
                <Link to="/quote" className={buttonClasses('gold', 'lg')}>
                  {ar ? 'أرسل طلبك الآن' : 'Send your request now'} <span aria-hidden>{ar ? '←' : '→'}</span>
                </Link>
                {step < HOW_STEPS.length - 1 ? (
                  <button type="button" onClick={() => setStep(step + 1)} className={buttonClasses('glass', 'lg')}>
                    {ar ? 'الخطوة التالية' : 'Next step'}
                  </button>
                ) : (
                  <Link to="/services" className={buttonClasses('glass', 'lg')}>
                    {ar ? 'تصفّح الخدمات' : 'Browse services'}
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
