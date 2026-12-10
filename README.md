# QA Shop – Mobilewright Automation Framework

End-to-end tests for the **QA Shop** Android app, built on [Mobilewright](https://mobilewright.dev) (Playwright Test runner) with the Page Object Model.

## Project structure

```
├── mobilewright.config.ts        # Runner config: device, app, timeouts, reporters, retries
├── tsconfig.json
└── src/
    ├── data/testData.json        # All test data: pools, products, expected texts
    ├── fixtures/
    │   ├── baseTest.ts           # Extends mobilewright `test`: page objects, fresh test data, `registeredUser`
    │   │                         # precondition, attachTestData(), markKnownDefect()
    │   └── tags.ts               # Tag constants (@smoke, @sanity, @e2e, @known-defect, feature tags)
    ├── pages/                    # Page objects (one class per screen)
    │   ├── BasePage.ts           # Shared actions: typing, scrolling, dropdowns, checkboxes, keyboard, field errors
    │   ├── RegistrationPage.ts
    │   ├── ProductsPage.ts
    │   ├── CartPage.ts
    │   ├── CheckoutPage.ts
    │   └── OrderConfirmationPage.ts
    ├── tests/                    # Specs (*.spec.ts), one per feature
    │   ├── placeOrder.spec.ts
    │   ├── registration.spec.ts
    │   ├── cart.spec.ts
    │   ├── checkout.spec.ts
    │   └── orderConfirmation.spec.ts
    ├── types/testData.types.ts   # Types for testData.json and generated data
    └── utils/
        ├── env.ts                # The only place environment variables are read
        ├── jsonReader.ts         # Generic cached JSON reader + dot-path lookup
        ├── testDataManager.ts    # TestData (reads JSON) and TestDataFactory (unique data)
        ├── random.ts             # Random/unique value helpers
        ├── format.ts             # Price formatting, cent-exact totals, RegExp escaping
        ├── assertions.ts         # "Must not happen" checks: expectToStayHidden, expectTextToStay
        └── logger.ts             # Leveled, scoped logger
```

## Prerequisites

- Node.js >= 22.12
- Android emulator running (or a device connected) with QA Shop (`com.qademo.qashop`) installed
- Check the setup with `npm run doctor` and `npm run devices`

```bash
npm install
```

## Running tests

```bash
npm test                     # all tests
npm run test:e2e             # tests tagged @e2e
npm run test:smoke           # tests tagged @smoke
npm run test:sanity          # tests tagged @sanity
npm run test:known-defects   # only the open-defect tests (expected failures)
npx mobilewright test --grep @cart   # one feature (@registration, @cart, @checkout, @coupon, @order, @validation)
TEST_ENV=uat npm run test:e2e   # run against the uat test data
npm run report               # open the HTML report (mobilewright-report/)
npm run typecheck            # TypeScript type check
npx mobilewright test --repeat-each 5   # stability check
```

## Test suite

| Spec | Scenario | Tags |
|---|---|---|
| placeOrder | Register, buy one product, verify cart, checkout and confirmation with order ID | `@smoke @sanity` |
| checkout | Order several products (random 2–3, qty 1–2): summary lines, grand total, confirmation lists every item, cart emptied afterwards | `@smoke` |
| checkout | Delivery address is required | `@sanity` |
| checkout | Invalid coupon leaves the total unchanged and the full price is charged | `@sanity` |
| cart | Add/increase/decrease/remove items: quantities, line totals and cart total stay correct; empty cart disables checkout | `@sanity` |
| orderConfirmation | Cancel order: dialog text, "keep" keeps the order, "yes" cancels it and empties the cart | `@sanity` |
| registration | Empty name, empty/invalid email, missing country, missing interest are rejected; gender is optional | `@sanity` |
| *known defects* | Weak email validation (3 cases), phone not validated (2), city not required, events WebView shows "Page Not Found" (`@network`: needs internet, skipped on CI) | `@known-defect` |

Every test is also tagged `@e2e`, and with a feature tag.
- **`@smoke`:** critical happy paths; if they fail, the build isn't worth testing further.
- **`@sanity`:** checks that each feature's core rules still hold.

### Known defects

Tests tagged `@known-defect` assert the **expected** behaviour of an open bug and are marked with `test.fail()` (via `markKnownDefect()`). They show as expected failures and keep the run green.
- **When a bug is fixed,** its test unexpectedly passes and the run fails. Then remove the marker:
  - For email and phone cases, delete the `knownDefect` entry in `negative` in `testData.json`. The case then becomes a normal `@sanity` test.
  - For the city and WebView tests, remove the `markKnownDefect(...)` line and swap the tag.
- They are excluded from `@smoke` and `@sanity`, so those stay a clean health signal.
- **Toast messages** (e.g. "Please select a country", "Invalid coupon code") don't appear in Android's accessibility tree, so those tests check the outcome instead (form not accepted, total unchanged).

### Environment variables

| Variable | Purpose |
|---|---|
| `TEST_ENV` | `dev` \| `qa` \| `uat` (default `qa`). Loads `src/data/testData.<env>.json` overrides when that file exists. |
| `DEVICE_ID` | Exact device id from `npm run devices`, e.g. `Medium_Phone_API_37.0`. Defaults to the first online Android device. |
| `DEVICE_NAME` | Regex matched against the device name when `DEVICE_ID` is not set. |
| `APP_PACKAGE` | Overrides `app.android.packageName` from testData.json. |
| `APP_PATH` | APK to install before the run, e.g. `./app-debug.apk`. |
| `TEST_DATA_FILE` | Use a different test data JSON file (e.g. per environment). |
| `DISABLE_ANIMATIONS` | `true` turns off device animations for more stable runs. This changes a device setting. |
| `DEVICE_NETWORK` | `on` \| `off`: whether the device has internet. CI sets `off` and the CI script switches the emulator offline. `@network` tests are skipped when `off`. It must describe the device's real state. Default: `off` on CI, `on` locally. |
| `RETRIES` | Retry count. Defaults to 1 on CI, 0 locally. |
| `TIMEOUT_MULTIPLIER` | Scales all action/assertion/test timeouts. Defaults to 2 on CI (slow emulators), 1 locally. |
| `CI` | `true` adds a JUnit report at `test-results/junit.xml`. |
| `LOG_LEVEL` | `debug` \| `info` \| `warn` \| `error`. Default: `info`. |
| `MOBILEWRIGHT_DISABLE_TELEMETRY` | `1` turns off Mobilewright telemetry. |

## Test data

- `src/data/testData.json` stores **pools** (names, countries, streets, products, payment methods) and **expected values** (success title, order-ID pattern).
- `TestDataFactory` builds **new, unique data for every test**. It picks randomly from the pools and adds unique values: emails get a time-based unique id, phone numbers are time-based, and house numbers are random.
- The `orderData` fixture generates this data for each test. It logs the data and attaches it to the report as `test-data.json`, so you can reproduce a failed run.
- To pin a value, pass overrides, e.g. `TestDataFactory.createOrderScenario({ productName: 'Coffee Maker', user: { country: 'India' } })`.
- Read any static value with `TestData.get<string>('expected.orderSuccessTitle')`.
- **Per-environment data:** create `src/data/testData.<env>.json` (e.g. `testData.uat.json`) with only the values that differ. Objects are merged key by key; arrays replace the base list. Example:

  ```json
  { "app": { "android": { "packageName": "com.qademo.qashop.uat" } }, "delivery": { "paymentMethods": ["UPI"] } }
  ```

## CI – GitHub Actions

Workflow: [.github/workflows/mobile-tests.yml](.github/workflows/mobile-tests.yml). It type-checks first, then boots an Android emulator (API 34, Pixel 6, x86_64), installs `app-debug.apk` and runs the tests.

| Trigger | Test type | Environment |
|---|---|---|
| Push to `main` | `@e2e` | `qa` |
| Pull request to `main` | `@e2e` | `qa` |
| Every Sunday and Thursday at 9:47 PM IST (`17 16 * * 0,4` UTC) | `@e2e` | `qa` |
| Manual (**Actions → Mobile E2E Tests → Run workflow**) | choose `e2e` / `smoke` / `sanity` | choose `dev` / `qa` / `uat` |

- Each run's HTML report is published to **GitHub Pages** (see below). Raw test results (JUnit, failure screenshots, view trees, device logs) are also uploaded as an artifact, kept for 14 days. Failures appear as annotations on the run and on the pull request.
- The job uses a GitHub Environment named after the chosen environment. Under **Settings → Environments → dev/qa/uat** you can set the variables `APP_PATH` (APK to install) and `APP_PACKAGE` to test a different build for each environment.
- Scheduled runs only run from the default branch (`main`).

### Test reports on GitHub Pages

After every run, passed or failed, the `publish-report` job adds the HTML report to the `gh-pages` branch:

| URL | Shows |
|---|---|
| `https://suraj-shirke-qa.github.io/mobile-agentic/` | History of all runs: result, pass/fail counts, test type, environment, trigger, branch/commit, links to the report and the Actions run |
| `https://suraj-shirke-qa.github.io/mobile-agentic/latest/` | The most recent report |
| `https://suraj-shirke-qa.github.io/mobile-agentic/reports/<run>-<attempt>-<type>-<env>/` | The report of one run; the link is also in that run's summary |

- The last 50 reports are kept; older ones are deleted automatically (`MAX_REPORTS` in [scripts/ci/publish-report.mjs](scripts/ci/publish-report.mjs)).
- Pull requests from forks are not published, because their token can't push.
- **One-time setup:** after the first workflow run creates the `gh-pages` branch, go to **Settings → Pages → Build and deployment**. Set **Source: Deploy from a branch**, **Branch: `gh-pages` / `(root)`**, and save.
- **Visibility:** on a private repository, GitHub Pages needs a paid plan (Pro, Team or Enterprise). Unless you're on Enterprise Cloud with *private Pages*, the site is **public on the internet** even when the repo is private. Reports contain screenshots and generated test data.

### CI stability measures

CI emulators run on small runners with software-only graphics, which causes problems a local emulator doesn't have. The framework handles them like this:

| Problem on CI | Handling |
|---|---|
| Android shows **"System UI isn't responding"** over the app when the emulator is starved of CPU | The emulator uses the plain AOSP image (`ANDROID_TARGET: default`, no Google Play Services). [scripts/ci/run-on-emulator.sh](scripts/ci/run-on-emulator.sh) waits for the post-boot load to settle before testing. If the popup still appears, the patched driver taps **Wait** (never *Close app*) and logs `[mobilewright] Dismissing Android system dialog ...`. |
| A screen read returns no elements while screens switch, or fails ("no XML content found in uiautomator dump") while the UI never goes idle | The patched driver retries briefly instead of crashing (`reading 'map'`). On the order-confirmation screen the events WebView keeps redrawing, so each screen read there takes 2–5 s; waits on that screen are sized for this. |
| Everything is several times slower | `TIMEOUT_MULTIPLIER` doubles all timeouts on CI. |
| The order-confirmation screen embeds a **live third-party web page** (with a ticking countdown). Android's UI reader waits for an idle screen, so reads there took ~4.7 s locally and failed completely on CI ("no matching element found") | CI runs with the **device offline** (`DEVICE_NETWORK: 'off'`). QA Shop's flows don't need the internet; reads on that screen drop to ~0.1 s. The one test that needs the web page is tagged `@network` and skipped on CI; it runs locally. |
| The CI emulator (pixel_6 profile) has a **taller status bar** than a typical local emulator, so less of each screen fits. A title inside a scrolling form disappears off the top once the form has been scrolled, e.g. when returning to the home form after an order | Each page object's `pageIdentifier` must be visible whatever the scroll position: a fixed app bar title (Products, Cart, Checkout) or, on scrolling screens, the ScrollView itself (`scroll_form`, `scroll_confirmation`). To reproduce CI's layout locally: `adb shell cmd overlay enable com.android.internal.display.cutout.emulation.tall` (`disable` to undo). |
| Hard to diagnose failures | "Page should be displayed" errors list what was on screen instead. Failed runs save `test-results/device-logs/` (logcat, ANR lines, focused window, final screenshot). |

The driver fixes live in [patches/](patches/) and are applied automatically on `npm install` / `npm ci` by `patch-package`. The patch fits `@mobilewright/driver-mobilecli` 0.0.72 only. When you upgrade Mobilewright, re-check it or delete it if the upstream version fixes these issues.

## Writing a new test

1. Add or extend a page object in `src/pages/` and extend `BasePage`. Use `this.byId('<resource-id>')` for stable Android resource-id locators. Use `npm run inspect` to find them. For `pageIdentifier`, pick an element that stays on screen however far the page is scrolled: a fixed app bar title, or the screen's ScrollView.
2. If the page should be injectable, register it in `src/fixtures/baseTest.ts`.
3. Import `test` and `expect` from `src/fixtures/baseTest` (not from `@mobilewright/test`) in `src/tests/*.spec.ts`.

On failure the report includes a screenshot and the accessibility view tree.
