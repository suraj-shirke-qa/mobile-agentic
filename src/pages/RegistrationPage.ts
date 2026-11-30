import { expect } from '@mobilewright/test';
import type { Locator } from 'mobilewright';
import type { Interest, RegistrationForm, UserProfile } from '../types/testData.types';
import { BasePage } from './BasePage';

/** "Tell us about yourself" form shown when QA Shop starts. */
export class RegistrationPage extends BasePage {
  // The form's ScrollView, not its title: the title scrolls off screen once the form has been scrolled
  // (e.g. when returning here from the order confirmation), but the ScrollView fills the screen whenever it is shown.
  protected readonly pageIdentifier = this.byId('scroll_form');

  private readonly nameInput = this.byId('et_full_name');
  private readonly emailInput = this.byId('et_email');
  private readonly phoneInput = this.byId('et_phone');
  private readonly countryDropdown = this.byId('spinner_country');
  private readonly genderGroup = this.byId('rg_gender');
  private readonly submitButton = this.byId('btn_submit');
  private readonly welcomeSummary = this.byId('tv_form_summary');
  private readonly shopNowButton = this.byId('btn_shop_now');

  private interestCheckbox(interest: Interest): Locator {
    return this.byId(`cb_${interest.toLowerCase()}`);
  }

  async enterFullName(name: string): Promise<void> {
    await this.type(this.nameInput, name, 'Name');
  }

  async enterEmail(email: string): Promise<void> {
    await this.type(this.emailInput, email, 'Email');
  }

  async enterPhone(phone: string): Promise<void> {
    await this.type(this.phoneInput, phone, 'Phone');
  }

  async selectCountry(country: string): Promise<void> {
    await this.selectDropdownOption(this.countryDropdown, country, 'Country');
  }

  async selectGender(gender: UserProfile['gender']): Promise<void> {
    await this.check(this.genderGroup.getByText(gender, { exact: true }), `Gender "${gender}"`);
  }

  async selectInterests(interests: Interest[]): Promise<void> {
    for (const interest of interests) {
      await this.check(this.interestCheckbox(interest), `Interest "${interest}"`);
    }
  }

  async fillForm(form: RegistrationForm): Promise<void> {
    this.log.info(`Filling registration form for ${form.fullName || '(no name)'}`);
    if (form.fullName) await this.enterFullName(form.fullName);
    if (form.email) await this.enterEmail(form.email);
    if (form.phone) await this.enterPhone(form.phone);
    await this.hideKeyboard();
    if (form.country) await this.selectCountry(form.country);
    if (form.gender) await this.selectGender(form.gender);
    if (form.interests?.length) await this.selectInterests(form.interests);
  }

  async submit(): Promise<void> {
    await this.scrollUntilVisible(this.submitButton);
    await this.submitButton.tap();
  }

  /** Fills and submits a valid form and waits until the app accepts it. */
  async registerSuccessfully(form: RegistrationForm): Promise<void> {
    await this.fillForm(form);
    await this.submit();
    await expect(this.welcomeSummary, 'Registration should be accepted').toBeVisible();
  }

  /** Summary shown after a successful submit, e.g. "Welcome Jo Doe! (Male, India)\nInterests: Books". */
  get welcomeMessage(): Locator {
    return this.welcomeSummary;
  }

  async shopNow(): Promise<void> {
    await this.scrollUntilVisible(this.shopNowButton);
    await this.shopNowButton.tap();
  }
}
