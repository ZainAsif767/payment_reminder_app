import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.zainasif.duewise',
  appName: 'Duewise',
  loggingBehavior: 'none',
  webDir: 'dist',
  backgroundColor: '#ffffff',
  server: { androidScheme: 'https' },
  plugins: { LocalNotifications: { smallIcon: 'ic_stat_duewise', iconColor: '#105942' } },
}

export default config
