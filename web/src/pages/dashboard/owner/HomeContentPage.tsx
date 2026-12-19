import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLanguage } from '@/lib/i18n'
import { translations } from '@/lib/translations'
import {
  EDITABLE_CONTENT,
  fetchSiteContent,
  normalizeWhatsapp,
  pricingGateOn,
  PRICING_GATE_KEY,
  cardPaymentsOn,
  CARD_PAYMENTS_KEY,
  resolveSocialLink,
  resolveWhatsapp,
  saveSiteContent,
  SOCIAL_KEYS,
  WHATSAPP_KEY,
  type ContentKey,
  type ContentMap,
  type SocialKey,
} from '@/lib/content'
import {
  createTeamMember,
  deleteTeamMember,
  listAllTeamMembers,
  updateTeamMember,
  type TeamMember,
} from '@/lib/team'
import { LoadingState } from '@/components/LoadingState'
import { uploadServiceImage } from '@/lib/services'
import { parseCpdTeam, saveCpdTeam, type CpdTeam } from '@/lib/cpd'
import {
  DEFAULT_MISSION,
  DEFAULT_SLOGAN,
  DEFAULT_VISION,
  MISSION_KEY,
  SLOGAN_KEY,
  VISION_KEY,
  resolveMission,
  resolveSlogan,
  resolveVision,
} from '@/lib/visionMission'

const SOCIAL_LABELS: Record<SocialKey, string> = {
  'social.instagram': 'Instagram',
  'social.x': 'X (Twitter)',
  'social.discord': 'Discord',
}

function SocialRow({ storeKey, current, onSaved }: { storeKey: SocialKey; current: string; onSaved: () => void }) {
  const { t } = useLanguage()
  const [url, setUrl] = useState(current)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  const save = async () => {
    setBusy(true)
    setSaved(false)
    try {
      // Store the same value in both columns; the footer reads value_en. An
      // empty value is saved as a row (value null) so the icon hides.
      await saveSiteContent(storeKey, url.trim(), url.trim())
      setSaved(true)
      onSaved()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-border-2 bg-bg-soft p-3.5">
      <div className="w-24 shrink-0 text-[13px] font-semibold text-navy">{SOCIAL_LABELS[storeKey]}</div>
      <input
        dir="ltr"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        placeholder={t('cms.social.urlPh')}
        className="min-w-0 flex-1 rounded-md border border-border px-3 py-2 text-[13.5px]"
      />
      {saved && <span className="text-[12px] text-success">{t('homeContent.saved')}</span>}
      <button
        onClick={() => void save()}
        disabled={busy}
        className="rounded-md bg-navy px-4 py-1.75 text-[12.5px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
      >
        {t('homeContent.save')}
      </button>
    </div>
  )
}

function SocialLinksEditor({ content, onSaved }: { content: ContentMap | undefined; onSaved: () => void }) {
  const { t } = useLanguage()
  return (
    <div>
      <div className="mb-1 text-[14px] font-bold text-navy">{t('cms.social.title')}</div>
      <div className="mb-2.5 text-[12.5px] text-muted">{t('cms.social.hint')}</div>
      <div className="flex flex-col gap-3">
        {SOCIAL_KEYS.map((key) => (
          <SocialRow key={key} storeKey={key} current={resolveSocialLink(content, key)} onSaved={onSaved} />
        ))}
      </div>
    </div>
  )
}

function Row({
  contentKey,
  label,
  currentAr,
  currentEn,
  onSaved,
}: {
  contentKey: ContentKey
  label: string
  currentAr: string
  currentEn: string
  onSaved: () => void
}) {
  const { t } = useLanguage()
  const [ar, setAr] = useState(currentAr)
  const [en, setEn] = useState(currentEn)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  const long = (translations[contentKey]?.ar.length ?? 0) > 60

  const save = async () => {
    setBusy(true)
    setSaved(false)
    try {
      await saveSiteContent(contentKey, ar.trim(), en.trim())
      setSaved(true)
      onSaved()
    } finally {
      setBusy(false)
    }
  }

  const fieldClass = 'w-full resize-y rounded-md border border-border px-3 py-2 text-[13.5px]'

  return (
    <div className="rounded-lg border border-border-2 bg-bg-soft p-3.5">
      <div className="mb-2 text-[13px] font-semibold text-navy">{label}</div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div>
          <div className="mb-1 text-[11.5px] text-muted">العربية</div>
          {long ? (
            <textarea value={ar} onChange={(e) => setAr(e.target.value)} rows={4} className={fieldClass} />
          ) : (
            <input value={ar} onChange={(e) => setAr(e.target.value)} className={fieldClass} />
          )}
        </div>
        <div dir="ltr">
          <div className="mb-1 text-[11.5px] text-muted">English</div>
          {long ? (
            <textarea value={en} onChange={(e) => setEn(e.target.value)} rows={4} className={fieldClass} />
          ) : (
            <input value={en} onChange={(e) => setEn(e.target.value)} className={fieldClass} />
          )}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-2">
        {saved && <span className="text-[12px] text-success">{t('homeContent.saved')}</span>}
        <button
          onClick={() => void save()}
          disabled={busy}
          className="rounded-md bg-navy px-4 py-1.75 text-[12.5px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
        >
          {t('homeContent.save')}
        </button>
      </div>
    </div>
  )
}

function TeamMemberRow({ member, onChanged }: { member: TeamMember; onChanged: () => void }) {
  const { t } = useLanguage()
  const [name, setName] = useState(member.name)
  const [titleAr, setTitleAr] = useState(member.title_ar ?? '')
  const [titleEn, setTitleEn] = useState(member.title_en ?? '')
  const [bioAr, setBioAr] = useState(member.bio_ar ?? '')
  const [bioEn, setBioEn] = useState(member.bio_en ?? '')
  const [active, setActive] = useState(member.active)
  const [photo, setPhoto] = useState(member.photo_url ?? '')
  const [uploading, setUploading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  const save = async () => {
    setBusy(true)
    setSaved(false)
    try {
      await updateTeamMember(member.id, {
        name: name.trim(),
        title_ar: titleAr.trim() || null,
        title_en: titleEn.trim() || null,
        bio_ar: bioAr.trim() || null,
        bio_en: bioEn.trim() || null,
        active,
        // Only send photo_url when it changed, so saving works before migration 0067.
        ...(photo !== (member.photo_url ?? '') ? { photo_url: photo || null } : {}),
      })
      setSaved(true)
      onChanged()
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    if (!confirm(t('cms.team.confirmDelete'))) return
    await deleteTeamMember(member.id)
    onChanged()
  }

  const field = 'w-full rounded-md border border-border px-3 py-2 text-[13.5px]'
  return (
    <div className="rounded-lg border border-border-2 bg-bg-soft p-3.5">
      <div className="mb-2 flex items-center gap-3">
        {photo ? (
          <img src={photo} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-gold/60" />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-navy text-[20px] font-bold text-gold">{(name || '?').charAt(0)}</span>
        )}
        <label className="cursor-pointer rounded-md border border-border bg-white px-3 py-1.5 text-[12px] text-navy hover:border-navy">
          {uploading ? '...' : t('cms.team.photo')}
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              setUploading(true)
              try {
                setPhoto(await uploadServiceImage(f))
              } finally {
                setUploading(false)
              }
            }}
          />
        </label>
        {photo && (
          <button type="button" onClick={() => setPhoto('')} className="text-[12px] text-error">
            {t('dash.delete')}
          </button>
        )}
      </div>
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('cms.team.namePh')} className={`${field} mb-2 font-semibold`} />
      <div className="mb-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        <input value={titleAr} onChange={(e) => setTitleAr(e.target.value)} placeholder={t('cms.team.titleArPh')} className={field} />
        <input dir="ltr" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder={t('cms.team.titleEnPh')} className={field} />
        <textarea value={bioAr} onChange={(e) => setBioAr(e.target.value)} rows={2} placeholder={t('cms.team.bioArPh')} className={`${field} resize-y`} />
        <textarea dir="ltr" value={bioEn} onChange={(e) => setBioEn(e.target.value)} rows={2} placeholder={t('cms.team.bioEnPh')} className={`${field} resize-y`} />
      </div>
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-[12.5px] text-navy">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          {t('cms.team.visible')}
        </label>
        <div className="flex items-center gap-2">
          {saved && <span className="text-[12px] text-success">{t('homeContent.saved')}</span>}
          <button onClick={() => void remove()} className="rounded-md border border-error px-3 py-1.5 text-[12px] text-error hover:bg-error-bg">
            {t('dash.delete')}
          </button>
          <button
            onClick={() => void save()}
            disabled={busy}
            className="rounded-md bg-navy px-4 py-1.75 text-[12.5px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
          >
            {t('homeContent.save')}
          </button>
        </div>
      </div>
    </div>
  )
}

function TeamEditor() {
  const { t } = useLanguage()
  const queryClient = useQueryClient()
  const { data } = useQuery({ queryKey: ['team-members-admin'], queryFn: listAllTeamMembers })
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['team-members-admin'] })
    void queryClient.invalidateQueries({ queryKey: ['team-members'] })
  }
  const add = async () => {
    await createTeamMember({
      name: '',
      title_ar: null,
      title_en: null,
      bio_ar: null,
      bio_en: null,
      sort_order: data?.length ?? 0,
      active: true,
    })
    refresh()
  }
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="text-[14px] font-bold text-navy">{t('cms.team.title')}</div>
        <button onClick={() => void add()} className="rounded-md bg-navy px-3.5 py-1.75 text-[12.5px] font-semibold text-white hover:bg-navy-hover">
          {t('cms.team.add')}
        </button>
      </div>
      <div className="mb-2.5 text-[12.5px] text-muted">{t('cms.team.hint')}</div>
      <div className="flex flex-col gap-3">
        {(data ?? []).length === 0 && <div className="text-[12.5px] text-muted">{t('cms.team.empty')}</div>}
        {(data ?? []).map((m) => (
          <TeamMemberRow key={m.id} member={m} onChanged={refresh} />
        ))}
      </div>
    </div>
  )
}

function WhatsAppEditor({ content, onSaved }: { content: ContentMap | undefined; onSaved: () => void }) {
  const { t } = useLanguage()
  const [num, setNum] = useState(resolveWhatsapp(content))
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const digits = normalizeWhatsapp(num)

  const save = async () => {
    setBusy(true)
    setSaved(false)
    try {
      // Store bare digits (empty = hide the floating button) in both columns.
      await saveSiteContent(WHATSAPP_KEY, digits, digits)
      setSaved(true)
      onSaved()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="mb-1 text-[14px] font-bold text-navy">{t('cms.whatsapp.title')}</div>
      <div className="mb-2.5 text-[12.5px] text-muted">{t('cms.whatsapp.hint')}</div>
      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-border-2 bg-bg-soft p-3.5">
        <input
          dir="ltr"
          value={num}
          onChange={(e) => setNum(e.target.value)}
          placeholder={t('cms.whatsapp.ph')}
          className="min-w-0 flex-1 rounded-md border border-border px-3 py-2 text-[13.5px]"
        />
        {digits && (
          <span className="text-[12px] text-muted" dir="ltr">
            wa.me/{digits}
          </span>
        )}
        {saved && <span className="text-[12px] text-success">{t('homeContent.saved')}</span>}
        <button
          onClick={() => void save()}
          disabled={busy}
          className="rounded-md bg-navy px-4 py-1.75 text-[12.5px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
        >
          {t('homeContent.save')}
        </button>
      </div>
    </div>
  )
}

function PricingGateEditor({ content, onSaved }: { content: ContentMap | undefined; onSaved: () => void }) {
  const { t } = useLanguage()
  const [on, setOn] = useState(pricingGateOn(content))
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  const save = async (next: boolean) => {
    setOn(next)
    setBusy(true)
    setSaved(false)
    try {
      await saveSiteContent(PRICING_GATE_KEY, next ? '1' : '', next ? '1' : '')
      setSaved(true)
      onSaved()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="mb-1 text-[14px] font-bold text-navy">{t('cms.pricing.title')}</div>
      <div className="mb-2.5 text-[12.5px] text-muted">{t('cms.pricing.hint')}</div>
      <div className="flex items-center justify-between rounded-lg border border-border-2 bg-bg-soft p-3.5">
        <label className="flex items-center gap-2 text-[13px] font-semibold text-navy">
          <input type="checkbox" checked={on} disabled={busy} onChange={(e) => void save(e.target.checked)} />
          {t('cms.pricing.toggle')}
        </label>
        {saved && <span className="text-[12px] text-success">{t('homeContent.saved')}</span>}
      </div>
    </div>
  )
}

function BankDetailsEditor({ content, onSaved }: { content: ContentMap | undefined; onSaved: () => void }) {
  const { t } = useLanguage()
  const [ar, setAr] = useState(content?.['bank.details']?.ar ?? '')
  const [en, setEn] = useState(content?.['bank.details']?.en ?? '')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  const save = async () => {
    setBusy(true)
    setSaved(false)
    try {
      await saveSiteContent('bank.details', ar.trim(), en.trim())
      setSaved(true)
      onSaved()
    } finally {
      setBusy(false)
    }
  }

  const field = 'w-full resize-y rounded-md border border-border px-3 py-2 text-[13.5px] font-[inherit]'
  return (
    <div>
      <div className="mb-1 text-[14px] font-bold text-navy">{t('cms.bank.title')}</div>
      <div className="mb-2.5 text-[12.5px] text-muted">{t('cms.bank.hint')}</div>
      <div className="rounded-lg border border-border-2 bg-bg-soft p-3.5">
        <div className="mb-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <textarea value={ar} onChange={(e) => setAr(e.target.value)} rows={4} placeholder={t('cms.bank.arPh')} className={field} />
          <textarea dir="ltr" value={en} onChange={(e) => setEn(e.target.value)} rows={4} placeholder={t('cms.bank.enPh')} className={field} />
        </div>
        <div className="flex items-center justify-end gap-2">
          {saved && <span className="text-[12px] text-success">{t('homeContent.saved')}</span>}
          <button
            onClick={() => void save()}
            disabled={busy}
            className="rounded-md bg-navy px-4 py-1.75 text-[12.5px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
          >
            {t('homeContent.save')}
          </button>
        </div>
      </div>
    </div>
  )
}

function AnnouncementEditor({ content, onSaved }: { content: ContentMap | undefined; onSaved: () => void }) {
  const { t } = useLanguage()
  const [enabled, setEnabled] = useState(!!content?.['announce.enabled']?.en)
  const [titleAr, setTitleAr] = useState(content?.['announce.title']?.ar ?? '')
  const [titleEn, setTitleEn] = useState(content?.['announce.title']?.en ?? '')
  const [bodyAr, setBodyAr] = useState(content?.['announce.body']?.ar ?? '')
  const [bodyEn, setBodyEn] = useState(content?.['announce.body']?.en ?? '')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  const save = async () => {
    setBusy(true)
    setSaved(false)
    try {
      await saveSiteContent('announce.enabled', enabled ? '1' : '', enabled ? '1' : '')
      await saveSiteContent('announce.title', titleAr.trim(), titleEn.trim())
      await saveSiteContent('announce.body', bodyAr.trim(), bodyEn.trim())
      setSaved(true)
      onSaved()
    } finally {
      setBusy(false)
    }
  }

  const field = 'w-full rounded-md border border-border px-3 py-2 text-[13.5px]'
  return (
    <div>
      <div className="mb-1 text-[14px] font-bold text-navy">{t('cms.announce.title')}</div>
      <div className="mb-2.5 text-[12.5px] text-muted">{t('cms.announce.hint')}</div>
      <div className="rounded-lg border border-border-2 bg-bg-soft p-3.5">
        <label className="mb-3 flex items-center gap-2 text-[13px] font-semibold text-navy">
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          {t('cms.announce.enabled')}
        </label>
        <div className="mb-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input value={titleAr} onChange={(e) => setTitleAr(e.target.value)} placeholder={t('cms.announce.titleArPh')} className={field} />
          <input dir="ltr" value={titleEn} onChange={(e) => setTitleEn(e.target.value)} placeholder={t('cms.announce.titleEnPh')} className={field} />
          <textarea value={bodyAr} onChange={(e) => setBodyAr(e.target.value)} rows={3} placeholder={t('cms.announce.bodyArPh')} className={`${field} resize-y`} />
          <textarea dir="ltr" value={bodyEn} onChange={(e) => setBodyEn(e.target.value)} rows={3} placeholder={t('cms.announce.bodyEnPh')} className={`${field} resize-y`} />
        </div>
        <div className="flex items-center justify-end gap-2">
          {saved && <span className="text-[12px] text-success">{t('homeContent.saved')}</span>}
          <button
            onClick={() => void save()}
            disabled={busy}
            className="rounded-md bg-navy px-4 py-1.75 text-[12.5px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
          >
            {t('homeContent.save')}
          </button>
        </div>
      </div>
    </div>
  )
}

/** Organisation Vision & Mission, announced on the public /cpd page. */
function VisionMissionEditor({ content, onSaved }: { content: ContentMap | undefined; onSaved: () => void }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const [visionAr, setVisionAr] = useState(resolveVision(content, 'ar'))
  const [visionEn, setVisionEn] = useState(resolveVision(content, 'en'))
  const [missionAr, setMissionAr] = useState(resolveMission(content, 'ar'))
  const [missionEn, setMissionEn] = useState(resolveMission(content, 'en'))
  const [sloganAr, setSloganAr] = useState(resolveSlogan(content, 'ar'))
  const [sloganEn, setSloganEn] = useState(resolveSlogan(content, 'en'))
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  const save = async () => {
    setBusy(true)
    setSaved(false)
    try {
      await saveSiteContent(VISION_KEY, visionAr.trim(), visionEn.trim())
      await saveSiteContent(MISSION_KEY, missionAr.trim(), missionEn.trim())
      await saveSiteContent(SLOGAN_KEY, sloganAr.trim(), sloganEn.trim())
      setSaved(true)
      onSaved()
    } finally {
      setBusy(false)
    }
  }

  const reset = () => {
    setVisionAr(DEFAULT_VISION.ar)
    setVisionEn(DEFAULT_VISION.en)
    setMissionAr(DEFAULT_MISSION.ar)
    setMissionEn(DEFAULT_MISSION.en)
    setSloganAr(DEFAULT_SLOGAN.ar)
    setSloganEn(DEFAULT_SLOGAN.en)
  }

  const field = 'w-full resize-y rounded-md border border-border px-3 py-2 text-[13.5px]'
  return (
    <div>
      <div className="mb-1 text-[14px] font-bold text-navy">{ar ? 'الرؤية والرسالة والشعار (صفحتا /cpd و«نبذة عنا»)' : 'Vision, Mission & Slogan (/cpd and About pages)'}</div>
      <div className="mb-2.5 text-[12.5px] text-muted">
        {ar
          ? 'تُعلَن في صفحة التعليم المستمر. الهيئة تطلب إعلان رؤية ورسالة مقدّم التعليم المستمر على الموقع.'
          : 'Announced on the CPD page. SCFHS requires the CPD provider’s vision and mission to be published on the site.'}
      </div>
      <div className="flex flex-col gap-3 rounded-lg border border-border-2 bg-bg-soft p-3.5">
        <div className="text-[12.5px] font-semibold text-navy">{ar ? 'الرؤية' : 'Vision'}</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <textarea value={visionAr} onChange={(e) => setVisionAr(e.target.value)} rows={3} className={field} />
          <textarea dir="ltr" value={visionEn} onChange={(e) => setVisionEn(e.target.value)} rows={3} className={field} />
        </div>
        <div className="text-[12.5px] font-semibold text-navy">{ar ? 'الرسالة' : 'Mission'}</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <textarea value={missionAr} onChange={(e) => setMissionAr(e.target.value)} rows={4} className={field} />
          <textarea dir="ltr" value={missionEn} onChange={(e) => setMissionEn(e.target.value)} rows={4} className={field} />
        </div>
        <div className="text-[12.5px] font-semibold text-navy">{ar ? 'الشعار' : 'Slogan'}</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input value={sloganAr} onChange={(e) => setSloganAr(e.target.value)} className={field} />
          <input dir="ltr" value={sloganEn} onChange={(e) => setSloganEn(e.target.value)} className={field} />
        </div>
        <div className="flex items-center justify-end gap-2">
          <button type="button" onClick={reset} className="rounded-md border border-border px-3 py-1.75 text-[12.5px] text-muted hover:border-navy">
            {ar ? 'النص الافتراضي' : 'Default text'}
          </button>
          {saved && <span className="text-[12px] text-success">{ar ? 'تم الحفظ ✓' : 'Saved ✓'}</span>}
          <button
            onClick={() => void save()}
            disabled={busy}
            className="rounded-md bg-navy px-4 py-1.75 text-[12.5px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
          >
            {ar ? 'حفظ' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}

/** Names shown on the public /cpd page: CPD manager, coordinator and the
 *  scientific committee (SCFHS requires at least two members). */
function CpdTeamEditor({ content, onSaved }: { content: ContentMap | undefined; onSaved: () => void }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const [team, setTeam] = useState<CpdTeam>(() => parseCpdTeam(content))
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const filledMembers = team.committee.filter((m) => m.name.trim()).length
  const setMember = (i: number, key: 'name' | 'title' | 'role', value: string) =>
    setTeam((tm) => ({ ...tm, committee: tm.committee.map((m, j) => (j === i ? { ...m, [key]: value } : m)) }))

  const save = async () => {
    setBusy(true)
    setSaved(false)
    setError('')
    try {
      await saveCpdTeam(team)
      setSaved(true)
      onSaved()
    } catch (e) {
      setError(e instanceof Error ? e.message : ar ? 'تعذّر الحفظ' : 'Could not save')
    } finally {
      setBusy(false)
    }
  }

  const field = 'w-full rounded-md border border-border px-3 py-2 text-[13.5px]'
  return (
    <div>
      <div className="mb-1 text-[14px] font-bold text-navy">{ar ? 'فريق التعليم المستمر (صفحة /cpd)' : 'CPD team (the /cpd page)'}</div>
      <div className="mb-2.5 text-[12.5px] text-muted">
        {ar
          ? 'تظهر هذه الأسماء في صفحة التعليم المستمر والهيكل التنظيمي. الهيئة تشترط أن يكون مدير التعليم المستمر ممارسًا صحيًا مسجّلًا لديها، وألا يقل أعضاء اللجنة العلمية عن عضوين.'
          : 'Shown on the CPD page and structure chart. SCFHS requires the CPD manager to be an SCFHS-registered practitioner and at least two scientific committee members.'}
      </div>
      <div className="flex flex-col gap-3 rounded-lg border border-border-2 bg-bg-soft p-3.5">
        <div className="text-[12.5px] font-semibold text-navy">{ar ? 'مدير التعليم المستمر' : 'CPD manager'}</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input value={team.manager.name} onChange={(e) => setTeam((tm) => ({ ...tm, manager: { ...tm.manager, name: e.target.value } }))} placeholder={ar ? 'الاسم' : 'Name'} className={field} />
          <input value={team.manager.title} onChange={(e) => setTeam((tm) => ({ ...tm, manager: { ...tm.manager, title: e.target.value } }))} placeholder={ar ? 'المسمى والتخصص' : 'Title & specialty'} className={field} />
          <input dir="ltr" value={team.manager.scfhs} onChange={(e) => setTeam((tm) => ({ ...tm, manager: { ...tm.manager, scfhs: e.target.value } }))} placeholder={ar ? 'رقم التسجيل في الهيئة' : 'SCFHS registration no.'} className={field} />
        </div>

        <div className="text-[12.5px] font-semibold text-navy">{ar ? 'منسق الأنشطة (اختياري)' : 'Activities coordinator (optional)'}</div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <input value={team.coordinator.name} onChange={(e) => setTeam((tm) => ({ ...tm, coordinator: { ...tm.coordinator, name: e.target.value } }))} placeholder={ar ? 'الاسم' : 'Name'} className={field} />
          <input value={team.coordinator.title} onChange={(e) => setTeam((tm) => ({ ...tm, coordinator: { ...tm.coordinator, title: e.target.value } }))} placeholder={ar ? 'المسمى' : 'Title'} className={field} />
        </div>

        <div className="flex items-center justify-between">
          <div className="text-[12.5px] font-semibold text-navy">
            {ar ? 'أعضاء اللجنة العلمية' : 'Scientific committee members'}
            {filledMembers < 2 && <span className="ms-2 font-normal text-error">{ar ? '(عضوان على الأقل)' : '(at least two)'}</span>}
          </div>
          <button
            type="button"
            onClick={() => setTeam((tm) => ({ ...tm, committee: [...tm.committee, { name: '', title: '', role: '' }] }))}
            className="rounded-md border border-navy px-3 py-1 text-[12px] text-navy"
          >
            {ar ? '+ إضافة عضو' : '+ Add member'}
          </button>
        </div>
        {team.committee.map((m, i) => (
          <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1.4fr_auto]">
            <input value={m.name} onChange={(e) => setMember(i, 'name', e.target.value)} placeholder={ar ? 'الاسم' : 'Name'} className={field} />
            <input value={m.role} onChange={(e) => setMember(i, 'role', e.target.value)} placeholder={ar ? 'المنصب (رئيس اللجنة، سكرتير اللجنة، عضو…)' : 'Position (chair, secretary, member…)'} className={field} />
            <input value={m.title} onChange={(e) => setMember(i, 'title', e.target.value)} placeholder={ar ? 'المؤهل والتخصص والجهة' : 'Qualification, specialty, affiliation'} className={field} />
            <button
              type="button"
              onClick={() => setTeam((tm) => ({ ...tm, committee: tm.committee.filter((_, j) => j !== i) }))}
              className="rounded-md border border-border px-3 py-2 text-[12px] text-error"
            >
              {ar ? 'حذف' : 'Remove'}
            </button>
          </div>
        ))}

        <div className="flex items-center justify-end gap-2">
          {error && <span className="text-[12px] text-error">{error}</span>}
          {saved && <span className="text-[12px] text-success">{ar ? 'تم الحفظ ✓' : 'Saved ✓'}</span>}
          <button
            onClick={() => void save()}
            disabled={busy}
            className="rounded-md bg-navy px-4 py-1.75 text-[12.5px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
          >
            {ar ? 'حفظ' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}

export function OwnerHomeContentPage() {
  const { t } = useLanguage()
  const queryClient = useQueryClient()
  const { data: content, isLoading } = useQuery({ queryKey: ['site-content'], queryFn: fetchSiteContent })
  const refresh = () => void queryClient.invalidateQueries({ queryKey: ['site-content'] })

  return (
    <div>
      <div className="mb-1.5 font-heading text-xl font-bold text-navy">{t('homeContent.title')}</div>
      <div className="mb-5 text-[13.5px] text-muted">{t('homeContent.subtitle')}</div>

      {isLoading && <LoadingState />}

      <div className="flex flex-col gap-6">
        {EDITABLE_CONTENT.map((section) => (
          <div key={section.groupKey}>
            <div className="mb-2.5 text-[14px] font-bold text-navy">{t(section.groupKey)}</div>
            <div className="flex flex-col gap-3">
              {section.keys.map(({ key, labelKey }) => (
                <Row
                  key={key}
                  contentKey={key}
                  label={t(labelKey)}
                  currentAr={content?.[key]?.ar ?? translations[key].ar}
                  currentEn={content?.[key]?.en ?? translations[key].en}
                  onSaved={refresh}
                />
              ))}
            </div>
          </div>
        ))}

        <SocialLinksEditor content={content} onSaved={refresh} />
        <WhatsAppEditor key={content ? 'wa-loaded' : 'wa-loading'} content={content} onSaved={refresh} />
        <PricingGateEditor key={content ? 'pg-loaded' : 'pg-loading'} content={content} onSaved={refresh} />
        <AnnouncementEditor key={content ? 'loaded' : 'loading'} content={content} onSaved={refresh} />
        <BankDetailsEditor key={content ? 'bank-loaded' : 'bank-loading'} content={content} onSaved={refresh} />
        <CardPaymentsEditor key={content ? 'card-loaded' : 'card-loading'} content={content} onSaved={refresh} />
        <VisionMissionEditor key={content ? 'vm-loaded' : 'vm-loading'} content={content} onSaved={refresh} />
        <CpdTeamEditor key={content ? 'cpd-loaded' : 'cpd-loading'} content={content} onSaved={refresh} />
        <TeamEditor />
      </div>
    </div>
  )
}

function CardPaymentsEditor({ content, onSaved }: { content: ContentMap | undefined; onSaved: () => void }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const [on, setOn] = useState(cardPaymentsOn(content))
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)

  const save = async (next: boolean) => {
    setOn(next)
    setBusy(true)
    setSaved(false)
    try {
      await saveSiteContent(CARD_PAYMENTS_KEY, next ? '1' : '', next ? '1' : '')
      setSaved(true)
      onSaved()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <div className="mb-1 text-[14px] font-bold text-navy">{ar ? 'الدفع الإلكتروني (بيلينك)' : 'Online payments (Paylink)'}</div>
      <div className="mb-2.5 text-[12.5px] leading-6 text-muted">
        {ar
          ? 'يُظهر زر «ادفع بالبطاقة» (مدى، فيزا، ماستركارد، Apple Pay) في الدورات والفواتير واستشارات المؤسسات، مع بقاء التحويل البنكي. لا تفعّله إلا بعد إضافة مفاتيح بيلينك في Supabase.'
          : 'Shows a "Pay by card" button (mada, Visa, Mastercard, Apple Pay) on courses, invoices and institution consultations; bank transfer stays available. Turn it on only after the Paylink keys are set in Supabase.'}
      </div>
      <div className="flex items-center justify-between rounded-lg border border-border-2 bg-bg-soft p-3.5">
        <label className="flex items-center gap-2 text-[13px] font-semibold text-navy">
          <input type="checkbox" checked={on} disabled={busy} onChange={(e) => void save(e.target.checked)} />
          {ar ? 'تفعيل الدفع بالبطاقة' : 'Enable card payments'}
        </label>
        {saved && <span className="text-[12px] text-success">{ar ? 'تم الحفظ' : 'Saved'}</span>}
      </div>
    </div>
  )
}
