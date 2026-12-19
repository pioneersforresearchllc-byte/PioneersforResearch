/// <reference types="@capacitor/splash-screen" />
import type { CapacitorConfig } from '@capacitor/cli'

/**
 * Android and iOS apps. Both wrap the same React code as the website, built by
 * `npm run build:app` into dist-app (the website itself is built into dist and
 * is not affected by anything here). See MOBILE.md.
 */
const config: CapacitorConfig = {
  // Permanent once the app is published in a store: never change it after that.
  appId: 'com.pioneersresearch.app',
  appName: 'الرواد',
  webDir: 'dist-app',
  backgroundColor: '#ffffff',
  plugins: {
    SplashScreen: {
      // Hidden by the app itself as soon as the first screen is drawn
      // (src/app/AppShell.tsx); the duration is only a safety net.
      launchShowDuration: 4000,
      launchAutoHide: true,
      backgroundColor: '#ffffff',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
    SystemBars: {
      // Dark clock and icons: the strip behind the status bar is always white.
      style: 'LIGHT',
    },
  },
}

export default config
