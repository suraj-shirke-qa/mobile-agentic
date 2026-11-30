/**
 * Central place for every environment variable the framework understands,
 * so nothing else reads process.env directly.
 */
function optional(name: string): string | undefined {
  const value = process.env[name]?.trim();
  return value ? value : undefined;
}

function bool(name: string, fallback: boolean): boolean {
  const value = optional(name);
  if (value === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

function int(name: string, fallback: number): number {
  const value = optional(name);
  if (value === undefined) return fallback;
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`Environment variable ${name} must be an integer, got "${value}"`);
  }
  return parsed;
}

const TEST_ENVIRONMENTS = ['dev', 'qa', 'uat'] as const;
export type TestEnvironment = (typeof TEST_ENVIRONMENTS)[number];

function testEnvironment(): TestEnvironment {
  const value = (optional('TEST_ENV') ?? 'qa').toLowerCase();
  if (!(TEST_ENVIRONMENTS as readonly string[]).includes(value)) {
    throw new Error(`TEST_ENV must be one of ${TEST_ENVIRONMENTS.join(', ')}, got "${value}"`);
  }
  return value as TestEnvironment;
}

const isCI = bool('CI', false);

export const env = {
  isCI,
  isGitHubActions: bool('GITHUB_ACTIONS', false),
  /** Target environment; selects src/data/testData.<env>.json overrides when present. */
  testEnv: testEnvironment(),
  /** Exact mobilecli device id, e.g. "Medium_Phone_API_37.0" (see `npm run devices`). */
  deviceId: optional('DEVICE_ID'),
  /** Regex source matched against the device name when DEVICE_ID is not set. */
  deviceName: optional('DEVICE_NAME'),
  /** Override the app package from testData.json. */
  appPackage: optional('APP_PACKAGE'),
  /** Optional APK installed before the run, e.g. ./app-debug.apk. */
  appPath: optional('APP_PATH'),
  /** Alternative test data file (e.g. per environment). Relative to the project root. */
  testDataFile: optional('TEST_DATA_FILE'),
  /** Turn device animations off for more stable runs (changes a device setting). */
  disableAnimations: bool('DISABLE_ANIMATIONS', false),
  /**
   * Whether the device has internet during the run. CI switches it off (scripts/ci/run-on-emulator.sh) so
   * tests don't depend on third-party web content; tests that need it are tagged @network and skipped.
   * This flag must describe the device's real state. Default: off on CI, on locally.
   */
  deviceNetwork: (optional('DEVICE_NETWORK') ?? (isCI ? 'off' : 'on')).toLowerCase() === 'off' ? ('off' as const) : ('on' as const),
  retries: int('RETRIES', isCI ? 1 : 0),
  /** Scales every timeout; CI emulators are several times slower than a local one. */
  timeoutMultiplier: int('TIMEOUT_MULTIPLIER', isCI ? 2 : 1),
  logLevel: (optional('LOG_LEVEL') ?? 'info').toLowerCase(),
} as const;
