/** Shared header band for the standalone marketing pages (About, Courses, CPD…): the dark "ink" stage of the homepage. */
export function PageHero({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  return (
    <div className="ink-surface overflow-hidden px-4 py-14 text-center md:py-24">
      <div className="rise-in relative mx-auto max-w-4xl">
        {eyebrow && (
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-gold/35 bg-gold/10 px-3.5 py-1 text-[13px] font-semibold text-gold-light">
            <span className="h-1.5 w-1.5 rounded-full bg-gold-light" /> {eyebrow}
          </div>
        )}
        <h1 className="font-heading text-[32px] font-bold leading-tight text-white md:text-[54px]">{title}</h1>
        {subtitle && <p className="mx-auto mt-5 max-w-2xl text-[15.5px] leading-8 text-[#a9b6c9] md:text-[17px]">{subtitle}</p>}
      </div>
    </div>
  )
}
