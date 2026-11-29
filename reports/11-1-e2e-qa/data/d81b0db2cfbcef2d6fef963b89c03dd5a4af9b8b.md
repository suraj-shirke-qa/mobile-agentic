# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: checkout.spec.ts >> Checkout >> places an order for several products and shows every item and the total on the confirmation
- Location: src/tests/checkout.spec.ts:32:7

# Error details

```
LocatorError: Locator: no matching element found after 30000ms
```

# Test source

```ts
  1  | import type { Locator } from 'mobilewright';
  2  | import { env } from '../utils/env';
  3  | import { BasePage } from './BasePage';
  4  | 
  5  | export interface CancelDialogInfo {
  6  |   title: string;
  7  |   message: string;
  8  | }
  9  | 
  10 | /** "Order Placed Successfully!" screen. */
  11 | export class OrderConfirmationPage extends BasePage {
  12 |   protected readonly pageIdentifier = this.byId('tv_confirmation_title');
  13 | 
  14 |   private readonly confirmationId = this.byId('tv_confirmation_id');
  15 |   private readonly orderedItems = this.byId('tv_ordered_items');
  16 |   private readonly paidTotal = this.byId('tv_paid_total');
  17 |   private readonly cancelButton = this.byId('btn_cancel_order');
  18 |   private readonly backHomeButton = this.byId('btn_back_home');
  19 |   // The events WebView has no resource-id in the accessibility tree; its text is the loaded page's title.
  20 |   private readonly eventsWebView = this.screen.getByType('android.webkit.WebView');
  21 | 
  22 |   get title(): Locator {
  23 |     return this.pageIdentifier;
  24 |   }
  25 | 
  26 |   get orderId(): Locator {
  27 |     return this.confirmationId;
  28 |   }
  29 | 
  30 |   /** e.g. "👟 Running Shoes  x1" (one line per product) */
  31 |   get itemsOrdered(): Locator {
  32 |     return this.orderedItems;
  33 |   }
  34 | 
  35 |   /** e.g. "Amount Paid: $59.50" */
  36 |   get amountPaid(): Locator {
  37 |     return this.paidTotal;
  38 |   }
  39 | 
  40 |   async getOrderId(): Promise<string> {
  41 |     return (await this.confirmationId.getText()).trim();
  42 |   }
  43 | 
  44 |   async backToHome(): Promise<void> {
> 45 |     await this.backHomeButton.tap();
     |     ^ LocatorError: Locator: no matching element found after 30000ms
  46 |   }
  47 | 
  48 |   /**
  49 |    * Taps CANCEL ORDER and answers the confirmation dialog.
  50 |    * `confirm: false` presses "NO, KEEP ORDER", `true` presses "YES, CANCEL".
  51 |    */
  52 |   async cancelOrder({ confirm }: { confirm: boolean }): Promise<CancelDialogInfo> {
  53 |     await this.cancelButton.tap();
  54 |     // Wait after the tap: the dialog stays until answered, and polling for it in parallel with the tap
  55 |     // would double the screen reads on this screen, where each read is slow (see eventsPageTitle).
  56 |     const dialog = await this.screen.waitForEvent('dialog', { timeout: 30_000 * env.timeoutMultiplier });
  57 |     const info = { title: dialog.title(), message: dialog.message() };
  58 |     this.log.info(`Cancel dialog "${info.title}": ${info.message} -> ${confirm ? 'confirm' : 'keep order'}`);
  59 |     if (confirm) await dialog.accept();
  60 |     else await dialog.dismiss();
  61 |     return info;
  62 |   }
  63 | 
  64 |   /**
  65 |    * Title of the page loaded in the "Upcoming QA Events" WebView, once it has stopped changing
  66 |    * (while loading it goes through intermediate values such as the URL).
  67 |    * Note: the page keeps redrawing (live countdown), so Android never reports the UI as idle and
  68 |    * every screen read on this screen takes seconds instead of milliseconds.
  69 |    */
  70 |   async eventsPageTitle(timeoutMs = 30_000 * env.timeoutMultiplier): Promise<string> {
  71 |     await this.scrollUntilVisible(this.eventsWebView, { minVisibleHeight: 1 });
  72 |     const deadline = Date.now() + timeoutMs;
  73 |     let previous = '';
  74 |     while (Date.now() < deadline) {
  75 |       const current = ((await this.eventsWebView.isVisible()) ? await this.eventsWebView.getText() : '').trim();
  76 |       if (current && current === previous) return current;
  77 |       previous = current;
  78 |       await new Promise((resolve) => setTimeout(resolve, 2_000));
  79 |     }
  80 |     throw new Error(`Events WebView did not finish loading within ${timeoutMs}ms (last title: "${previous}")`);
  81 |   }
  82 | }
  83 | 
```