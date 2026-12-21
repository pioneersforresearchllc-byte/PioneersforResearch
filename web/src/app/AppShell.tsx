import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { App as NativeApp } from '@capacitor/app'
import { SystemBars, SystemBarsStyle } from '@capacitor/core'
import { Browser } from '@capacitor/browser'
import { SplashScreen } from '@capacitor/splash-screen'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/lib/supabase'
import { APP_URL_SCHEME } from '@/lib/platform'
import { SITE_URL } from '@/seo/site'
import { AppTabBar } from './AppTabBar'
import './app.css'

/** An address inside the app, rewritten to the same page on the public site. */
function toPublicUrl(address: string | URL): string {
  const url = new URL(address, window.location.href)
  const inApp = url.protocol === window.location.protocol && url.host === window.location.host
  return inApp ? `${SITE_URL}${url.pathname}${url.search}${url.hash}` : url.href
}

const openOutside = (address: string | URL) => void Browser.open({ url: toPublicUrl(address) }).catch(() => {})

/**
 * Everything that differs between a browser tab and the Android / iOS apps.
 * Rendered once inside the router, and only in the app build.
 */
export function AppShell() {
  const navigate = useNavigate()
  const { profile, loading } = useAuth()
  const launched = useRef(false)

  // First screen: signed-in people land on their dashboard, not the public
  // home page. The splash stays up until we know which one it is.
  useEffect(() => {
    if (loading || launched.current) return
    launched.current = true
    if (profile && window.location.pathname === '/') navigate(`/${profile.role}`, { replace: true })
    requestAnimationFrame(() => void SplashScreen.hide().catch(() => {}))
  }, [loading, profile, navigate])

  // Clock and icons: light on the dark look of the public pages, dark elsewhere.
  useEffect(() => {
    const root = document.documentElement
    const apply = () => {
      const style = root.dataset.siteTheme === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light
      void SystemBars.setStyle({ style }).catch(() => {})
    }
    apply()
    const observer = new MutationObserver(apply)
    observer.observe(root, { attributeFilter: ['data-site-theme'] })
    return () => observer.disconnect()
  }, [])

  // Return trip from Google sign-in, which runs in the system browser because
  // Google refuses to load inside an embedded web view.
  useEffect(() => {
    const listener = NativeApp.addListener('appUrlOpen', ({ url }) => {
      if (!url.startsWith(`${APP_URL_SCHEME}://auth/callback`)) return
      void (async () => {
        const code = new URL(url).searchParams.get('code')
        // PKCE: the code is useless without the verifier stored in this app.
        if (code) await supabase.auth.exchangeCodeForSession(code)
        await Browser.close().catch(() => {}) // Android closes the tab itself
        navigate('/auth/callback', { replace: true })
      })()
    })
    return () => void listener.then((l) => l.remove())
  }, [navigate])

  // Android back button: previous page, then leave the app in the background.
  useEffect(() => {
    const listener = NativeApp.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) window.history.back()
      else void NativeApp.minimizeApp()
    })
    return () => void listener.then((l) => l.remove())
  }, [])

  // There are no tabs or print dialog in here. "New tab" pages (terms, a
  // certificate, a signed file) open over the app so a half-filled form stays
  // put; links to other sites already go to the right app by themselves.
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.<HTMLAnchorElement>('a[target="_blank"]')
      if (!link || event.defaultPrevented) return
      if (link.protocol !== window.location.protocol || link.host !== window.location.host) return
      event.preventDefault()
      openOutside(link.href)
    }
    const { open, print } = window
    document.addEventListener('click', onClick, true)
    window.open = (address) => {
      if (address) openOutside(address)
      return null
    }
    window.print = () => openOutside(window.location.href)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.open = open
      window.print = print
    }
  }, [])

  return <AppTabBar />
}
