import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.dqnamo.pos',
  appName: 'D POS - Point of Sale',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
    // Keep the standard Android InputConnection: raw key capture suppresses `input`
    // events for non-Latin text (Arabic), so React controlled inputs never receive it.
    captureInput: false,
    webContentsDebuggingEnabled: process.env.NODE_ENV !== 'production',
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#090a0f',
      overlaysWebView: false,
    },
    Haptics: {},
    CapacitorSQLite: {
      iosDatabaseLocation: 'Library/CapacitorDatabase',
      iosIsEncryption: false,
      androidIsEncryption: false,
    },
  },
};

export default config;
