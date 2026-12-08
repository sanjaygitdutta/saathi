import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'in.saathi.safetynav',
  appName: 'Saathi AI',
  webDir: 'dist',
  backgroundColor: '#090713',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    backgroundColor: '#090713',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#090713',
      overlaysWebView: false,
    },
  },
};

export default config;
