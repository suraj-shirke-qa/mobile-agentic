import { defineConfig } from 'mobilewright';
import { env } from './src/utils/env';
import { TestData } from './src/utils/testDataManager';

const t = env.timeoutMultiplier;

export default defineConfig({
  platform: 'android',
  bundleId: env.appPackage ?? TestData.get<string>('app.android.packageName'),
  deviceId: env.deviceId,
  deviceName: env.deviceName ? new RegExp(env.deviceName) : undefined,
  installApps: env.appPath,
  // Kill and relaunch the app before every test so each one starts from a clean state.
  autoAppLaunch: true,

  testDir: './src/tests',
  testMatch: '**/*.spec.ts',
  outputDir: 'test-results',
  timeout: 180_000 * t,
  retries: env.retries,
  // A single local emulator can only run one test at a time.
  workers: 1,
  fullyParallel: false,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ...(env.isCI ? [['junit', { outputFile: 'test-results/junit.xml' }] as [string, unknown]] : []),
    // Shows failures as annotations on the GitHub Actions run / pull request.
    ...(env.isGitHubActions ? [['github'] as [string]] : []),
  ],
  viewTree: 'on-failure',

  use: {
    actionTimeout: 15_000 * t,
    appLaunchTimeout: 30_000 * t,
    screenshot: 'only-on-failure',
    animations: env.disableAnimations ? 'off' : undefined,
  },
  expect: {
    timeout: 10_000 * t,
  },
});
