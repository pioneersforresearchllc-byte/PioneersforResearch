import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useLanguage } from '@/lib/i18n'
import { changePassword, getMyNationalId, saveMyNationalId, updateAvatarUrl, updateProfileDetails, uploadAvatar } from '@/lib/account'
import { IS_APP } from '@/lib/platform'
import { disablePush, enablePush, getPushState, type PushState } from '@/lib/push'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { formatPhone, getMyPhone, normalizePhone, savePhone } from '@/lib/phone'
import { PhoneField } from '@/components/PhoneField'
import { MarketingCard } from '@/components/Consent'
import { DeleteAccountCard } from '@/components/DeleteAccountCard'
import { NATIONAL_ID_ENABLED } from '@/lib/config'
import { getMyPractitionerInfo, savePractitionerInfo } from '@/lib/cpd'
import { formatIban, getMyPayoutAccount, normalizeIban, saveMyPayoutAccount } from '@/lib/experts'

function initials(name: string) {
  return name.trim().slice(0, 2) || '?'
}

/** Enable/disable Web Push notifications on this device. */
function NotificationsCard({ userId }: { userId: string }) {
  const { lang, t } = useLanguage()
  const [state, setState] = useState<PushState | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    void getPushState().then(setState)
  }, [])

  const enable = async () => {
    setBusy(true)
    setError('')
    try {
      setState(await enablePush(userId))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const disable = async () => {
    setBusy(true)
    try {
      await disablePush()
      setState('default')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl border border-border bg-white p-5 md:p-6">
      <div className="mb-1.5 text-[14px] font-semibold text-navy">{t('notif.title')}</div>
      <p className="mb-4 text-[12.5px] leading-6 text-muted">{t('notif.subtitle')}</p>

      {state === 'unsupported' && (
        <div className="text-[13px] text-muted">
          {/* The site's text is about browsers and the home screen. */}
          {IS_APP ? (lang === 'ar' ? 'إشعارات التطبيق غير متاحة بعد. تصلك التنبيهات داخل حسابك.' : 'App notifications are not available yet. Alerts appear inside your account.') : t('notif.unsupported')}
        </div>
      )}

      {state === 'denied' && (
        <div className="rounded-lg border border-border bg-bg-soft px-3.5 py-3 text-[12.5px] leading-6 text-muted-2">
          {t('notif.denied')}
        </div>
      )}

      {state === 'subscribed' && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-3 py-1 text-[12.5px] font-medium text-green-700">
            ● {t('notif.on')}
          </span>
          <button
            onClick={() => void disable()}
            disabled={busy}
            className="rounded-md border border-border px-3.5 py-1.5 text-[12.5px] text-navy hover:border-navy disabled:opacity-50"
          >
            {t('notif.turnOff')}
          </button>
        </div>
      )}

      {state === 'default' && (
        <button
          onClick={() => void enable()}
          disabled={busy}
          className="rounded-lg bg-navy px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
        >
          {busy ? t('notif.enabling') : t('notif.enable')}
        </button>
      )}

      {error && <div className="mt-2 text-[12.5px] text-red-600">{error}</div>}
    </div>
  )
}

/** Contact phone (WhatsApp) — private: visible to the user and the platform owner only. */
function MyPhoneCard({ userId }: { userId: string }) {
  const { lang, t } = useLanguage()
  const ar = lang === 'ar'
  const queryClient = useQueryClient()
  const { data: phone } = useQuery({ queryKey: ['my-phone', userId], queryFn: () => getMyPhone(userId), staleTime: Infinity })
  const [editing, setEditing] = useState(false)
  const [country, setCountry] = useState('966')
  const [number, setNumber] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  if (phone === undefined) return null // migration 0072 not applied yet

  const save = async () => {
    setMsg('')
    const digits = normalizePhone(country, number)
    if (!digits) {
      setMsg(t('phone.invalid'))
      return
    }
    setBusy(true)
    try {
      await savePhone(userId, digits)
      queryClient.setQueryData(['my-phone', userId], digits)
      setEditing(false)
      setNumber('')
      setMsg(ar ? 'تم الحفظ ✓' : 'Saved ✓')
    } catch {
      setMsg(ar ? 'تعذّر الحفظ' : 'Could not save')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl border border-border bg-white p-5 md:p-6">
      <div className="mb-1 text-[14px] font-semibold text-navy">{ar ? 'رقم الجوال (واتساب)' : 'Mobile (WhatsApp)'}</div>
      <div className="mb-3 text-[12px] leading-6 text-muted">{t('phone.hint')}</div>
      {!editing ? (
        <div className="flex items-center justify-between gap-3">
          <span dir="ltr" className="text-[15px] font-semibold text-navy">
            {phone ? formatPhone(phone) : '—'}
          </span>
          <button onClick={() => setEditing(true)} className="rounded-md border border-border px-4 py-2 text-[12.5px] text-navy hover:border-navy">
            {ar ? 'تعديل' : 'Edit'}
          </button>
        </div>
      ) : (
        <>
          <PhoneField country={country} number={number} onCountry={setCountry} onNumber={setNumber} />
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => void save()}
              disabled={busy || !number.trim()}
              className="rounded-md bg-navy px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
            >
              {ar ? 'حفظ' : 'Save'}
            </button>
            <button onClick={() => setEditing(false)} className="rounded-md border border-border px-4 py-2.5 text-[13px] text-navy">
              {ar ? 'إلغاء' : 'Cancel'}
            </button>
          </div>
        </>
      )}
      {msg && <div className="mt-2 text-[12.5px] text-navy">{msg}</div>}
    </div>
  )
}

/** Saudi national ID / Iqama — required to issue NELC-accredited course
 *  certificates. Private: visible to the learner and the platform owner only. */
function NationalIdCard() {
  const { profile } = useAuth()
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const queryClient = useQueryClient()
  const userId = profile?.id ?? ''
  const { data: storedId = '' } = useQuery({
    queryKey: ['my-national-id', userId],
    queryFn: () => getMyNationalId(userId),
    enabled: !!userId,
  })
  const [value, setValue] = useState('')
  const [touched, setTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => {
    if (!touched) setValue(storedId)
  }, [storedId, touched])
  if (!profile) return null
  const saved = /^[0-9]{10}$/.test(storedId.trim())
  const valid = /^[0-9]{10}$/.test(value.trim())

  const save = async () => {
    if (!valid) {
      setMsg(ar ? 'رقم الهوية يجب أن يكون 10 أرقام' : 'National ID must be exactly 10 digits')
      return
    }
    setBusy(true)
    setMsg('')
    try {
      await saveMyNationalId(profile.id, value.trim())
      await queryClient.invalidateQueries({ queryKey: ['my-national-id', userId] })
      setTouched(false)
      setMsg(ar ? 'تم الحفظ ✓' : 'Saved ✓')
    } catch {
      setMsg(ar ? 'تعذّر الحفظ' : 'Could not save')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl border border-border bg-white p-5 md:p-6">
      <div className="mb-1 flex items-center gap-2 text-[14px] font-semibold text-navy">
        {ar ? 'رقم الهوية / الإقامة' : 'National ID / Iqama'}
        {saved && (
          <span className="inline-flex items-center gap-1 rounded-full bg-green-50 px-2.5 py-0.5 text-[11px] font-medium text-green-700">
            ● {ar ? 'موثّق' : 'Verified'}
          </span>
        )}
      </div>
      <div className="mb-3 text-[12px] leading-6 text-muted">
        {ar
          ? 'للمواطنين رقم الهوية الوطنية، وللمقيمين رقم الإقامة (10 أرقام). مطلوب لإصدار الشهادات المعتمدة من المركز الوطني للتعليم الإلكتروني — اختياري، وبدونه تُصدر شهادة إتمام عادية. خاص: لا يظهر إلا لك وللإدارة.'
          : 'Saudi national ID, or Iqama for residents (10 digits). Required for certificates accredited by the National eLearning Center — optional; without it a regular completion certificate is issued. Private: visible only to you and the admin.'}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          dir="ltr"
          inputMode="numeric"
          value={value}
          onChange={(e) => {
            setTouched(true)
            setValue(e.target.value.replace(/\D/g, '').slice(0, 10))
          }}
          placeholder="10XXXXXXXX"
          className="flex-1 rounded-md border border-border px-3.5 py-2.5 text-[14px]"
        />
        <button
          onClick={() => void save()}
          disabled={busy || !valid || value.trim() === storedId.trim()}
          className="rounded-md bg-navy px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
        >
          {ar ? 'حفظ' : 'Save'}
        </button>
      </div>
      {msg && <div className="mt-2 text-[12.5px] text-navy">{msg}</div>}
    </div>
  )
}

/** SCFHS registration (classification) no. + profession, needed to report
 *  CPD hours. Optional; private to the learner and the owner (0090). */
function PractitionerCard({ userId }: { userId: string }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const [scfhs, setScfhs] = useState('')
  const [profession, setProfession] = useState('')
  const [loaded, setLoaded] = useState<{ scfhs: string; profession: string }>({ scfhs: '', profession: '' })
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    void getMyPractitionerInfo(userId).then((info) => {
      const v = { scfhs: info?.scfhs_number ?? '', profession: info?.profession ?? '' }
      setScfhs(v.scfhs)
      setProfession(v.profession)
      setLoaded(v)
    })
  }, [userId])

  const valid = !scfhs.trim() || /^[0-9A-Za-z-]{4,20}$/.test(scfhs.trim())
  const changed = scfhs.trim() !== loaded.scfhs || profession.trim() !== loaded.profession

  const save = async () => {
    if (!valid) {
      setMsg(ar ? 'رقم التصنيف غير صحيح' : 'Invalid registration number')
      return
    }
    setBusy(true)
    setMsg('')
    try {
      const v = { scfhs: scfhs.trim(), profession: profession.trim() }
      await savePractitionerInfo(userId, { scfhs_number: v.scfhs || null, profession: v.profession || null })
      setLoaded(v)
      setMsg(ar ? 'تم الحفظ ✓' : 'Saved ✓')
    } catch {
      setMsg(ar ? 'تعذّر الحفظ' : 'Could not save')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="rounded-xl border border-border bg-white p-5 md:p-6">
      <div className="mb-1 text-[14px] font-semibold text-navy">{ar ? 'بيانات الممارس الصحي' : 'Health practitioner details'}</div>
      <div className="mb-3 text-[12px] leading-6 text-muted">
        {ar
          ? 'للممارسين الصحيين: رقم التسجيل (التصنيف المهني) في الهيئة السعودية للتخصصات الصحية، لاحتساب ساعات التعليم المستمر في الأنشطة المعتمدة. اختياري، وخاص: لا يظهر إلا لك وللإدارة.'
          : 'For healthcare practitioners: your SCFHS registration (classification) number, used to record CPD hours for accredited activities. Optional and private: visible only to you and the admin.'}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          dir="ltr"
          value={scfhs}
          onChange={(e) => setScfhs(e.target.value.replace(/[^0-9A-Za-z-]/g, '').slice(0, 20))}
          placeholder={ar ? 'رقم التصنيف المهني' : 'SCFHS registration no.'}
          className="min-w-0 flex-1 rounded-md border border-border px-3.5 py-2.5 text-[14px]"
        />
        <input
          value={profession}
          onChange={(e) => setProfession(e.target.value.slice(0, 120))}
          placeholder={ar ? 'المهنة والتخصص (مثال: صيدلي إكلينيكي)' : 'Profession & specialty'}
          className="min-w-0 flex-1 rounded-md border border-border px-3.5 py-2.5 text-[14px]"
        />
        <button
          onClick={() => void save()}
          disabled={busy || !changed || !valid}
          className="shrink-0 rounded-md bg-navy px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
        >
          {ar ? 'حفظ' : 'Save'}
        </button>
      </div>
      {msg && <div className="mt-2 text-[12.5px] text-navy">{msg}</div>}
    </div>
  )
}

export function AccountPage() {
  const { profile, refreshProfile } = useAuth()
  const { t } = useLanguage()
  const [name, setName] = useState(profile?.name ?? '')
  const [bio, setBio] = useState(profile?.bio ?? '')
  const [certificateName, setCertificateName] = useState(profile?.certificate_name ?? '')
  const [isPublic, setIsPublic] = useState(profile?.profile_public ?? true)
  const [specialty, setSpecialty] = useState(profile?.specialty ?? '')
  const [qualification, setQualification] = useState(profile?.qualification ?? '')
  const [years, setYears] = useState(profile?.years_experience != null ? String(profile.years_experience) : '')
  const [certifications, setCertifications] = useState(profile?.certifications ?? '')
  const [newPassword, setNewPassword] = useState('')
  const [profileBusy, setProfileBusy] = useState(false)
  const [passBusy, setPassBusy] = useState(false)
  const [profileMessage, setProfileMessage] = useState('')
  const [passMessage, setPassMessage] = useState('')

  if (!profile) return null

  const isTeacher = profile.role === 'teacher'

  const saveProfile = async () => {
    if (!name.trim()) return
    setProfileBusy(true)
    setProfileMessage('')
    try {
      await updateProfileDetails(profile.id, {
        name: name.trim(),
        bio: bio.trim() || null,
        certificate_name: certificateName.trim() || null,
        profile_public: isPublic,
        ...(isTeacher
          ? {
              specialty: specialty.trim() || null,
              qualification: qualification.trim() || null,
              years_experience: years.trim() ? Math.max(0, Math.round(Number(years))) : null,
              certifications: certifications.trim() || null,
            }
          : {}),
      })
      await refreshProfile()
      setProfileMessage(t('account.saved'))
    } catch (e) {
      setProfileMessage(e instanceof Error ? e.message : t('account.saveFailed'))
    } finally {
      setProfileBusy(false)
    }
  }

  const handleAvatar = async (file: File) => {
    setProfileBusy(true)
    try {
      const url = await uploadAvatar(profile.id, file)
      await updateAvatarUrl(profile.id, url)
      await refreshProfile()
    } finally {
      setProfileBusy(false)
    }
  }

  const savePassword = async () => {
    if (newPassword.length < 8) {
      setPassMessage(t('account.passwordLength'))
      return
    }
    setPassBusy(true)
    setPassMessage('')
    try {
      await changePassword(newPassword)
      setNewPassword('')
      setPassMessage(t('account.passwordChanged'))
    } catch (e) {
      setPassMessage(e instanceof Error ? e.message : t('account.passwordFailed'))
    } finally {
      setPassBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="mb-5 font-heading text-xl font-bold text-navy">{t('account.title')}</div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-start">
      <div className="rounded-xl border border-border bg-white p-5 md:p-6 lg:col-span-2">
        <div className="mb-4 text-[14px] font-semibold text-navy">{t('account.profileSection')}</div>

        <div className="mb-5 flex items-center gap-4">
          {profile.avatar_url ? (
            <img src={profile.avatar_url} className="h-16 w-16 rounded-full object-cover" alt="" />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#eef1f5] text-xl font-bold text-navy">
              {initials(profile.name)}
            </div>
          )}
          <label className="cursor-pointer rounded-md border border-border px-4 py-2 text-[13px] text-navy hover:border-navy">
            {t('account.changePhoto')}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && void handleAvatar(e.target.files[0])}
            />
          </label>
        </div>

        <div className="mb-3 text-[12.5px] text-muted">@{profile.username}</div>

        <label className="mb-1.5 block text-[12.5px] font-semibold text-muted">{t('account.namePh')}</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mb-4 w-full rounded-md border border-border px-3.5 py-2.5 text-[14px]"
        />

        <label className="mb-1.5 block text-[12.5px] font-semibold text-muted">{t('account.bioLabel')}</label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder={t('account.bioPh')}
          rows={3}
          className="mb-4 w-full resize-y rounded-md border border-border px-3.5 py-2.5 text-[14px] font-[inherit]"
        />

        <label className="mb-1.5 block text-[12.5px] font-semibold text-muted">{t('account.certNameLabel')}</label>
        <input
          value={certificateName}
          onChange={(e) => setCertificateName(e.target.value)}
          placeholder={t('account.certNamePh')}
          className="mb-1 w-full rounded-md border border-border px-3.5 py-2.5 text-[14px]"
        />
        <div className="mb-3 text-[12px] leading-6 text-muted">{t('account.certNameHint')}</div>
        <div className="mb-4 rounded-lg border border-dashed border-gold/50 bg-gold/[0.06] px-4 py-3">
          <div className="mb-1 text-[11.5px] font-semibold text-accent">{t('account.certPreviewLabel')}</div>
          <div className="font-heading text-[18px] font-bold text-navy">
            {certificateName.trim() || name.trim() || '—'}
          </div>
        </div>

        {isTeacher && (
          <div className="mb-4 rounded-lg border border-border-2 bg-bg-soft p-4">
            <div className="mb-3 text-[13px] font-semibold text-navy">{t('account.teacherSection')}</div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-muted">{t('account.specialtyLabel')}</label>
                <input
                  value={specialty}
                  onChange={(e) => setSpecialty(e.target.value)}
                  placeholder={t('account.specialtyPh')}
                  className="w-full rounded-md border border-border px-3 py-2 text-[13.5px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-muted">{t('account.qualificationLabel')}</label>
                <input
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  placeholder={t('account.qualificationPh')}
                  className="w-full rounded-md border border-border px-3 py-2 text-[13.5px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-muted">{t('account.yearsLabel')}</label>
                <input
                  type="number"
                  min={0}
                  value={years}
                  onChange={(e) => setYears(e.target.value)}
                  className="w-full rounded-md border border-border px-3 py-2 text-[13.5px]"
                />
              </div>
            </div>
            <div className="mt-3">
              <label className="mb-1 block text-[12px] font-semibold text-muted">{t('account.certificationsLabel')}</label>
              <textarea
                value={certifications}
                onChange={(e) => setCertifications(e.target.value)}
                placeholder={t('account.certificationsPh')}
                rows={3}
                className="w-full resize-y rounded-md border border-border px-3 py-2 text-[13.5px] font-[inherit]"
              />
            </div>
          </div>
        )}

        <label className="mb-1.5 flex items-center gap-2.5">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="h-4 w-4"
          />
          <span className="text-[13.5px] font-medium text-navy">{t('account.publicToggle')}</span>
        </label>
        <div className="mb-4 text-[12px] leading-6 text-muted">{t('account.publicHint')}</div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => void saveProfile()}
            disabled={profileBusy}
            className="rounded-md bg-navy px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
          >
            {t('account.save')}
          </button>
          {profileMessage && <span className="text-[13px] text-navy">{profileMessage}</span>}
        </div>
      </div>

      {(profile.role === 'student' || profile.role === 'teacher') && <MyPhoneCard userId={profile.id} />}

      {profile.role === 'student' && <PractitionerCard userId={profile.id} />}

      {profile.role === 'teacher' && <PayoutAccountCard userId={profile.id} />}

      {NATIONAL_ID_ENABLED && profile.role === 'student' && <NationalIdCard />}

      <div className="rounded-xl border border-border bg-white p-5 md:p-6">
        <div className="mb-4 text-[14px] font-semibold text-navy">{t('account.passwordSection')}</div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder={t('account.newPasswordPh')}
            className="flex-1 rounded-md border border-border px-3.5 py-2.5 text-[14px]"
          />
          <button
            onClick={() => void savePassword()}
            disabled={passBusy}
            className="rounded-md bg-navy px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
          >
            {t('account.update')}
          </button>
        </div>
        {passMessage && <div className="mt-2 text-[13px] text-navy">{passMessage}</div>}
      </div>

      <NotificationsCard userId={profile.id} />
      {profile.role !== 'owner' && <MarketingCard userId={profile.id} />}
      {profile.role !== 'owner' && <DeleteAccountCard name={profile.name} />}
      </div>
    </div>
  )
}

/** Where the trainer's earnings are transferred. Seen only by the trainer and
 *  the platform admin (migration 0095). */
function PayoutAccountCard({ userId }: { userId: string }) {
  const { lang } = useLanguage()
  const ar = lang === 'ar'
  const tx = (a: string, e: string) => (ar ? a : e)
  const queryClient = useQueryClient()
  const { data: account } = useQuery({ queryKey: ['my-payout-account', userId], queryFn: () => getMyPayoutAccount(userId) })
  const [editing, setEditing] = useState(false)
  const [holder, setHolder] = useState('')
  const [bank, setBank] = useState('')
  const [iban, setIban] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  if (account === undefined) return null // migration 0095 not applied yet

  const startEdit = () => {
    setHolder(account?.account_holder ?? '')
    setBank(account?.bank_name ?? '')
    setIban(account?.iban ? formatIban(account.iban) : '')
    setMsg('')
    setEditing(true)
  }

  const save = async () => {
    setMsg('')
    const clean = normalizeIban(iban)
    if (!holder.trim() || !bank.trim()) return setMsg(tx('أكمل اسم صاحب الحساب واسم البنك.', 'Enter the account holder and the bank name.'))
    if (!clean) return setMsg(tx('رقم الآيبان غير صحيح. الآيبان السعودي يبدأ بـ SA ويتكون من 24 خانة.', 'The IBAN is not valid. A Saudi IBAN starts with SA and has 24 characters.'))
    setBusy(true)
    try {
      await saveMyPayoutAccount(userId, { account_holder: holder.trim(), bank_name: bank.trim(), iban: clean })
      await queryClient.invalidateQueries({ queryKey: ['my-payout-account', userId] })
      setEditing(false)
      setMsg(tx('تم الحفظ.', 'Saved.'))
    } catch {
      setMsg(tx('تعذّر الحفظ. حاول مرة أخرى.', 'Could not save. Please try again.'))
    } finally {
      setBusy(false)
    }
  }

  const input = 'mt-1 block w-full rounded-md border border-border px-3.5 py-2.5 text-[14px] font-normal text-navy'
  return (
    <div className="rounded-xl border border-border bg-white p-5 md:p-6">
      <div className="mb-1 text-[14px] font-semibold text-navy">{tx('بيانات صرف المستحقات', 'Payout details')}</div>
      <div className="mb-3 text-[12px] leading-6 text-muted">
        {tx(
          'الحساب البنكي الذي تُحوَّل إليه مستحقاتك من الطلبات المكتملة. لا يراه إلا أنت وإدارة المنصة.',
          'The bank account your earnings from completed requests are paid into. Only you and the platform admin can see it.',
        )}
      </div>
      {!editing ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {account ? (
            <div className="text-[13px] leading-6 text-navy">
              <div className="font-semibold">{account.account_holder}</div>
              <div className="text-muted">{account.bank_name}</div>
              <div dir="ltr" className="font-mono text-[13px]">{formatIban(account.iban)}</div>
            </div>
          ) : (
            <span className="text-[13px] text-accent">{tx('لم تُضف حسابًا بنكيًا بعد.', 'No bank account added yet.')}</span>
          )}
          <button onClick={startEdit} className="rounded-md border border-border px-4 py-2 text-[12.5px] text-navy hover:border-navy">
            {account ? tx('تعديل', 'Edit') : tx('إضافة الحساب', 'Add account')}
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <label className="text-[12.5px] font-semibold text-muted">
            {tx('اسم صاحب الحساب (كما في البنك)', 'Account holder (as registered at the bank)')}
            <input value={holder} onChange={(e) => setHolder(e.target.value)} className={input} />
          </label>
          <label className="text-[12.5px] font-semibold text-muted">
            {tx('اسم البنك', 'Bank name')}
            <input value={bank} onChange={(e) => setBank(e.target.value)} className={input} />
          </label>
          <label className="text-[12.5px] font-semibold text-muted">
            {tx('رقم الآيبان (IBAN)', 'IBAN')}
            <input value={iban} onChange={(e) => setIban(e.target.value)} dir="ltr" placeholder="SA00 0000 0000 0000 0000 0000" className={`${input} font-mono`} />
          </label>
          <div className="flex gap-2">
            <button
              onClick={() => void save()}
              disabled={busy}
              className="rounded-md bg-navy px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-navy-hover disabled:opacity-50"
            >
              {tx('حفظ', 'Save')}
            </button>
            <button onClick={() => setEditing(false)} className="rounded-md border border-border px-4 py-2.5 text-[13px] text-navy">
              {tx('إلغاء', 'Cancel')}
            </button>
          </div>
        </div>
      )}
      {msg && <div className="mt-2 text-[12.5px] text-navy">{msg}</div>}
    </div>
  )
}
