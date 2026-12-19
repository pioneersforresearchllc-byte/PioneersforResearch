import { useLanguage } from '@/lib/i18n'
import { Icon } from '@/components/ui/Icon'
import { unreadLabel } from '@/lib/serviceWorkspace'

/** "N new messages" label for a service request's chat. Hidden at zero. */
export function UnreadBadge({ count }: { count: number }) {
  const { lang } = useLanguage()
  if (count <= 0) return null
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-error/10 px-2 py-0.5 text-[11px] font-semibold text-error">
      <Icon name="message" />
      {unreadLabel(count, lang === 'ar')}
    </span>
  )
}
