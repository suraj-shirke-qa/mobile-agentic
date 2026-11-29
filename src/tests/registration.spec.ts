import { attachTestData, expect, markKnownDefect, test } from '../fixtures/baseTest';
import { Tag } from '../fixtures/tags';
import type { InvalidInput, RegistrationForm } from '../types/testData.types';
import { expectToStayHidden } from '../utils/assertions';
import { TestData, TestDataFactory } from '../utils/testDataManager';

const { negative, expected } = TestData.all();

/** Builds a valid, unique form and applies the change under test. */
function formWith(change: Partial<RegistrationForm>): RegistrationForm {
  return { ...TestDataFactory.createUser(), ...change };
}

/** Sanity for rules the app enforces; @known-defect (expected failure) while a bug is open. */
function tagsFor(input: InvalidInput): string[] {
  const health = input.knownDefect ? Tag.knownDefect : Tag.sanity;
  return [health, Tag.e2e, Tag.registration, Tag.validation];
}

test.describe('Registration form', () => {
  test.beforeEach(async ({ registrationPage }) => {
    await registrationPage.waitForDisplayed();
  });

  test.describe('rejects invalid input', () => {
    test(`shows "${expected.validation.nameRequired}" for an empty name`, {
      tag: [Tag.sanity, Tag.e2e, Tag.registration, Tag.validation],
    }, async ({ registrationPage }) => {
      const form = formWith({ fullName: '' });
      await attachTestData(test.info(), 'registration-form', form);

      await registrationPage.fillForm(form);
      await registrationPage.submit();

      await expect(registrationPage.fieldError(expected.validation.nameRequired)).toBeVisible();
      await expectToStayHidden(registrationPage.welcomeMessage, 'the welcome summary');
    });

    const emailCases: InvalidInput[] = [{ value: '' }, ...negative.invalidEmails];
    for (const input of emailCases) {
      test(`shows "${expected.validation.invalidEmail}" for email "${input.value}"`, {
        tag: tagsFor(input),
      }, async ({ registrationPage }) => {
        if (input.knownDefect) markKnownDefect(input.knownDefect);
        const form = formWith({ email: input.value });
        await attachTestData(test.info(), 'registration-form', form);

        await registrationPage.fillForm(form);
        await registrationPage.submit();

        await expect(registrationPage.fieldError(expected.validation.invalidEmail)).toBeVisible();
        await expectToStayHidden(registrationPage.welcomeMessage, 'the welcome summary');
      });
    }

    for (const input of negative.invalidPhones) {
      test(`is not accepted with phone "${input.value}"`, { tag: tagsFor(input) }, async ({ registrationPage }) => {
        if (input.knownDefect) markKnownDefect(input.knownDefect);
        const form = formWith({ phone: input.value });
        await attachTestData(test.info(), 'registration-form', form);

        await registrationPage.fillForm(form);
        await registrationPage.submit();

        // The expected error text is unknown (the app shows none), so the outcome is asserted.
        await expectToStayHidden(registrationPage.welcomeMessage, 'the welcome summary');
      });
    }

    // These rules are reported through a Toast, which is not part of the accessibility tree,
    // so the test asserts the outcome: the form is not accepted.
    const toastCases: Array<{ title: string; change: Partial<RegistrationForm> }> = [
      { title: 'no country selected', change: { country: undefined } },
      { title: 'no shopping interest selected', change: { interests: [] } },
    ];
    for (const { title, change } of toastCases) {
      test(`is not accepted with ${title}`, {
        tag: [Tag.sanity, Tag.e2e, Tag.registration, Tag.validation],
      }, async ({ registrationPage }) => {
        const form = formWith(change);
        await attachTestData(test.info(), 'registration-form', form);

        await registrationPage.fillForm(form);
        await registrationPage.submit();

        await expectToStayHidden(registrationPage.welcomeMessage, 'the welcome summary');
      });
    }
  });

  test('accepts a registration without gender and shows "Not specified"', {
    tag: [Tag.sanity, Tag.e2e, Tag.registration],
  }, async ({ registrationPage }) => {
    const form = formWith({ gender: undefined });
    await attachTestData(test.info(), 'registration-form', form);

    await registrationPage.registerSuccessfully(form);

    await expect(registrationPage.welcomeMessage).toContainText(
      `Welcome ${form.fullName}! (${expected.genderNotSpecified}, ${form.country})`,
    );
  });
});
