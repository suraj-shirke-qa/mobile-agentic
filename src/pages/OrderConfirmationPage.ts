import type { Locator } from 'mobilewright';
import { env } from '../utils/env';
import { BasePage } from './BasePage';

export interface CancelDialogInfo {
  title: string;
  message: string;
}

/** "Order Placed Successfully!" screen. */
export class OrderConfirmationPage extends BasePage {
  // The screen's ScrollView rather than the title, which scrolls off screen (see RegistrationPage).
  protected readonly pageIdentifier = this.byId('scroll_confirmation');

  private readonly confirmationTitle = this.byId('tv_confirmation_title');
  private readonly confirmationId = this.byId('tv_confirmation_id');
  private readonly orderedItems = this.byId('tv_ordered_items');
  private readonly paidTotal = this.byId('tv_paid_total');
  private readonly cancelButton = this.byId('btn_cancel_order');
  private readonly backHomeButton = this.byId('btn_back_home');
  // The events WebView has no resource-id in the accessibility tree; its text is the loaded page's title.
  private readonly eventsWebView = this.screen.getByType('android.webkit.WebView');

  get title(): Locator {
    return this.confirmationTitle;
  }

  get orderId(): Locator {
    return this.confirmationId;
  }

  /** e.g. "👟 Running Shoes  x1" (one line per product) */
  get itemsOrdered(): Locator {
    return this.orderedItems;
  }

  /** e.g. "Amount Paid: $59.50" */
  get amountPaid(): Locator {
    return this.paidTotal;
  }

  async getOrderId(): Promise<string> {
    return (await this.confirmationId.getText()).trim();
  }

  async backToHome(): Promise<void> {
    await this.backHomeButton.tap();
  }

  /**
   * Taps CANCEL ORDER and answers the confirmation dialog.
   * `confirm: false` presses "NO, KEEP ORDER", `true` presses "YES, CANCEL".
   */
  async cancelOrder({ confirm }: { confirm: boolean }): Promise<CancelDialogInfo> {
    await this.cancelButton.tap();
    // Wait after the tap: the dialog stays until answered, and polling for it in parallel with the tap
    // would double the screen reads on this screen, where each read is slow (see eventsPageTitle).
    const dialog = await this.screen.waitForEvent('dialog', { timeout: 30_000 * env.timeoutMultiplier });
    const info = { title: dialog.title(), message: dialog.message() };
    this.log.info(`Cancel dialog "${info.title}": ${info.message} -> ${confirm ? 'confirm' : 'keep order'}`);
    if (confirm) await dialog.accept();
    else await dialog.dismiss();
    return info;
  }

  /**
   * Title of the page loaded in the "Upcoming QA Events" WebView, once it has stopped changing
   * (while loading it goes through intermediate values such as the URL).
   * Note: the page keeps redrawing (live countdown), so Android never reports the UI as idle and
   * every screen read on this screen takes seconds instead of milliseconds.
   */
  async eventsPageTitle(timeoutMs = 30_000 * env.timeoutMultiplier): Promise<string> {
    await this.scrollUntilVisible(this.eventsWebView, { minVisibleHeight: 1 });
    const deadline = Date.now() + timeoutMs;
    let previous = '';
    while (Date.now() < deadline) {
      const current = ((await this.eventsWebView.isVisible()) ? await this.eventsWebView.getText() : '').trim();
      if (current && current === previous) return current;
      previous = current;
      await new Promise((resolve) => setTimeout(resolve, 2_000));
    }
    throw new Error(`Events WebView did not finish loading within ${timeoutMs}ms (last title: "${previous}")`);
  }
}
