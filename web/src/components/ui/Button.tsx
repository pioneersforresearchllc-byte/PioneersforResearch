import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Spinner } from '@/components/LoadingState'

export type ButtonVariant = 'primary' | 'gold' | 'outline' | 'ghost' | 'danger' | 'glass'
export type ButtonSize = 'sm' | 'md' | 'lg'

// Pill buttons: a 1px border on every variant so heights line up, flat fills
// (no glow, sheen or press-scale) and a colour-only hover.
const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full border text-center font-semibold no-underline ' +
  'transition-colors duration-150 ' +
  'focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-55'

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'border-navy bg-navy text-white hover:border-navy-hover hover:bg-navy-hover hover:text-white focus-visible:outline-gold',
  // Navy text on gold: white on this gold fails contrast (about 2.3:1).
  gold: 'border-gold bg-gold text-ink hover:border-gold-light hover:bg-gold-light hover:text-ink focus-visible:outline-navy',
  outline: 'border-navy/30 bg-white text-navy hover:border-navy hover:bg-bg-soft hover:text-navy focus-visible:outline-navy',
  ghost: 'border-transparent text-navy hover:bg-navy/[0.06] hover:text-navy focus-visible:outline-navy',
  // For dark (ink) surfaces.
  glass: 'border-white/25 bg-white/[0.06] text-white hover:border-white/60 hover:bg-white/10 hover:text-white focus-visible:outline-gold',
  danger: 'border-error bg-error text-white hover:opacity-90 hover:text-white focus-visible:outline-error',
}

const SIZES: Record<ButtonSize, string> = {
  sm: 'min-h-8 px-3.5 py-1 text-[12.5px]',
  md: 'min-h-10 px-5 py-1.5 text-[13.5px]',
  lg: 'min-h-12 px-7 py-2 text-[15px]',
}

/** Shared class string — use on <Link>/<a> to match the Button look. */
export function buttonClasses(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', extra = ''): string {
  return `${BASE} ${VARIANTS[variant]} ${SIZES[size]} ${extra}`.trim()
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  fullWidth?: boolean
  leftIcon?: ReactNode
  rightIcon?: ReactNode
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  className = '',
  disabled,
  children,
  ...rest
}: ButtonProps) {
  const spinnerColor = variant === 'outline' || variant === 'ghost' || variant === 'gold' ? 'border-navy/30 border-t-navy' : 'border-white/40 border-t-white'
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={buttonClasses(variant, size, `${fullWidth ? 'w-full' : ''} ${className}`)}
    >
      {loading ? (
        <Spinner className={`inline-block h-4 w-4 animate-spin rounded-full border-2 ${spinnerColor}`} />
      ) : (
        leftIcon
      )}
      {children}
      {!loading && rightIcon}
    </button>
  )
}
