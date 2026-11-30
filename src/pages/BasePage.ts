import { expect } from '@mobilewright/test';
import type { Locator, Screen } from 'mobilewright';
import { env } from '../utils/env';
import { createLogger, type Logger } from '../utils/logger';

export interface ScrollOptions {
  /** 'up' swipes up (reveals content below), 'down' reveals content above. Default 'up'. */
  direction?: 'up' | 'down';
  /** Swipes per direction before giving up. Default 6. */
  maxSwipes?: number;
  /** Visible height (px) below which an element counts as clipped and is scrolled further. Default 60. */
  minVisibleHeight?: number;
  /** Swipe distance in px. Default: mobilewright's default (half the screen). */
  distance?: number;
  /** Also search in the opposite direction if not found. Default true. */
  bothDirections?: boolean;
}

/**
 * Parent of every page object: holds the Screen and the reusable, app-agnostic
 * interactions (scrolling, dropdowns, keyboard) so page classes only describe their screen.
 */
export abstract class BasePage {
  protected readonly log: Logger;

  constructor(protected readonly screen: Screen) {
    this.log = createLogger(this.constructor.name);
  }

  /**
   * An element that is only present when this page is displayed and is on screen whatever the scroll
   * position: a fixed app bar title, or for scrollable screens the ScrollView itself (not content inside it).
   */
  protected abstract readonly pageIdentifier: Locator;

  async waitForDisplayed(timeout = 15_000 * env.timeoutMultiplier): Promise<void> {
    try {
      await expect(this.pageIdentifier, `${this.constructor.name} should be displayed`).toBeVisible({ timeout });
    } catch (error) {
      // Say what *was* on screen (e.g. a system dialog) so CI failures can be diagnosed from the log alone.
      (error as Error).message += `\n\nOn screen instead: ${await this.describeScreen()}`;
      throw error;
    }
  }

  /** Short summary of the visible texts/labels on screen, for error messages. */
  async describeScreen(maxItems = 20): Promise<string> {
    try {
      type Node = { text?: string; label?: string; isVisible: boolean; children: Node[] };
      const flatten = (nodes: Node[]): Node[] => nodes.flatMap((n) => [n, ...flatten(n.children)]);
      const texts = flatten((await this.screen.viewTree()) as Node[])
        .filter((n) => n.isVisible)
        .map((n) => (n.text ?? n.label ?? '').trim())
        .filter(Boolean);
      if (texts.length === 0) return '(no readable elements - the screen dump was empty)';
      return [...new Set(texts)].slice(0, maxItems).map((s) => JSON.stringify(s)).join(', ');
    } catch (error) {
      return `(could not read the screen: ${(error as Error).message})`;
    }
  }

  async isDisplayed(): Promise<boolean> {
    return this.pageIdentifier.isVisible();
  }

  /** Locator by Android resource-id without the package prefix, e.g. "et_email". */
  protected byId(resourceId: string): Locator {
    return this.screen.getByTestId(resourceId);
  }

  /** Android's inline field error bubble (EditText.setError), shown next to the focused invalid field. */
  fieldError(message: string): Locator {
    return this.screen.getByText(message, { exact: true });
  }

  protected async type(field: Locator, value: string, fieldName: string): Promise<void> {
    this.log.debug(`Typing into ${fieldName}: ${value}`);
    await this.scrollUntilVisible(field);
    await field.fill(value);
    await expect(field, `${fieldName} should contain the typed value`).toHaveValue(value);
  }

  async hideKeyboard(): Promise<void> {
    if (await this.screen.keyboard.isVisible()) {
      await this.screen.keyboard.hide();
    }
  }

  /**
   * Scrolls until the element is visible and not clipped at the edge of a list/popup.
   * Unlike locator.scrollIntoViewIfNeeded(), it rejects partially visible slivers
   * (their centre can land outside the list) and can search in both directions.
   */
  protected async scrollUntilVisible(locator: Locator, options: ScrollOptions = {}): Promise<void> {
    const {
      direction = 'up',
      maxSwipes = 6,
      minVisibleHeight = 60,
      distance,
      bothDirections = true,
    } = options;
    const directions: Array<'up' | 'down'> = bothDirections
      ? [direction, direction === 'up' ? 'down' : 'up']
      : [direction];

    // The first check waits a little so freshly opened screens/popups can render.
    let waitMs = 3_000 * env.timeoutMultiplier;
    for (const dir of directions) {
      for (let attempt = 0; attempt <= maxSwipes; attempt++) {
        if (await locator.isVisible({ timeout: waitMs })) {
          const box = await locator.boundingBox();
          if (box && box.height >= minVisibleHeight) return;
        }
        waitMs = 500;
        if (attempt < maxSwipes) {
          await this.screen.swipe(dir, distance ? { distance } : undefined);
        }
      }
    }
    throw new Error(`${this.constructor.name}: element not found after scrolling (${directions.join(', ')})`);
  }

  /** Opens a native dropdown (Android Spinner), scrolls to the option, selects it and verifies it. */
  protected async selectDropdownOption(dropdown: Locator, option: string, dropdownName: string): Promise<void> {
    this.log.debug(`Selecting "${option}" in ${dropdownName}`);
    await this.scrollUntilVisible(dropdown);
    await dropdown.tap();
    const optionLocator = this.screen.getByText(option, { exact: true });
    await this.scrollUntilVisible(optionLocator, { distance: 600 });
    await optionLocator.tap();
    await expect(dropdown.getByText(option, { exact: true }), `${dropdownName} should show "${option}"`).toBeVisible();
  }

  protected async check(control: Locator, controlName: string): Promise<void> {
    await this.scrollUntilVisible(control);
    await control.check();
    await expect(control, `${controlName} should be checked`).toBeChecked();
  }
}
