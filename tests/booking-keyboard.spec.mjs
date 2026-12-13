import { test, expect } from './fixtures.mjs';

const modal = page => page.locator('#bookingModal');
const dialog = page => page.locator('#bookingModal .modal-content');
const closeControl = page => page.locator('.close-modal');
const serviceTrigger = page => page.locator('#customServiceTrigger');
const stickyButton = page => page.locator('#mobile-sticky-btn');
const testMonth = new Date();
testMonth.setDate(1);
testMonth.setMonth(testMonth.getMonth() + 1);
const testDate = day => [
  testMonth.getFullYear(),
  String(testMonth.getMonth() + 1).padStart(2, '0'),
  String(day).padStart(2, '0'),
].join('-');
const dateLabel = iso => new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', {
  year: 'numeric', month: 'long', day: 'numeric',
});
const dates = {
  third: testDate(3),
  fourth: testDate(4),
  eighth: testDate(8),
  nineteenth: testDate(19),
  twentieth: testDate(20),
};
const dateButton = (page, iso = dates.third) =>
  page.locator(`.calendar-day.available[data-date="${iso}"]`);

async function openTestMonth(page) {
  await page.getByRole('button', { name: 'Next month' }).click();
}

async function openWithKeyboard(page, { key = 'Enter', iso = dates.third } = {}) {
  const day = dateButton(page, iso);
  await day.focus();
  await expect(day).toBeFocused();
  await page.keyboard.press(key);
  await expect(modal(page)).toBeVisible();
  return day;
}

async function expectDismissed(page, day, overflow = '') {
  await expect(modal(page)).toBeHidden();
  await expect(day).toBeFocused();
  await expect.poll(() => page.locator('body').evaluate(body => body.style.overflow))
    .toBe(overflow);
}

test.describe('Booking keyboard controls', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await openTestMonth(page);
  });

  for (const [key, iso] of [
    ['Enter', dates.third],
    ['Space', dates.fourth],
  ]) {
    test(`${key} activates a named calendar date and opens the booking dialog`, async ({ page }) => {
      const label = dateLabel(iso);
      const day = dateButton(page, iso);
      await expect(day).toHaveRole('button');
      await expect(day).toHaveAccessibleName(`Book ${label}`);
      await expect(day).toHaveAttribute('tabindex', '0');
      await expect(day).toHaveAttribute('aria-haspopup', 'dialog');
      await expect(day).toHaveAttribute('aria-controls', 'bookingModal');
      await openWithKeyboard(page, { key, iso });
      await expect(page.locator('#selectedDateDisplay')).toHaveText(label);
      await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
      await page.keyboard.press('Escape');
      await expectDismissed(page, day);
    });
  }

  test('opening the dialog moves focus onto its close control', async ({ page }) => {
    const day = await openWithKeyboard(page);
    // The close control is the first thing a keyboard user should reach.
    await expect(closeControl(page)).toBeFocused();
    await page.keyboard.press('Escape');
    await expectDismissed(page, day);
  });

  test('Tab and Shift+Tab visit every control and wrap in both directions', async ({ page }) => {
    await page.goto('/');
    await openTestMonth(page);
    await openWithKeyboard(page);
    const controls = [
      closeControl(page),
      page.locator('#clientName'),
      page.locator('#clientEmail'),
      page.locator('#clientPhone'),
      serviceTrigger(page),
    ];
    await page.locator('#clientName').focus();
    for (const control of [...controls.slice(2), controls[0]]) {
      await page.keyboard.press('Tab');
      await expect(control).toBeFocused();
    }
    for (const control of [...controls.slice(1).reverse(), controls[0]]) {
      await page.keyboard.press('Shift+Tab');
      await expect(control).toBeFocused();
    }
    await dialog(page).focus();
    await page.keyboard.press('Tab');
    await expect(controls[0]).toBeFocused();
    await dialog(page).focus();
    await page.keyboard.press('Shift+Tab');
    await expect(controls.at(-1)).toBeFocused();
  });

  for (const method of ['Escape', 'close control', 'backdrop']) {
    test(`${method} dismisses the dialog and restores the exact triggering date`, async ({ page }) => {
      await page.locator('body').evaluate(body => { body.style.overflow = 'scroll'; });
      const day = await openWithKeyboard(page, { iso: dates.nineteenth });
      await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
      if (method === 'Escape') {
        await page.keyboard.press('Escape');
      } else if (method === 'close control') {
        await closeControl(page).click();
      } else {
        // Clicking inside must not be mistaken for a backdrop dismissal.
        await page.getByRole('heading', { name: 'Complete Your Booking' }).click();
        await expect(modal(page)).toBeVisible();
        await modal(page).click({ position: { x: 5, y: 5 } });
      }
      await expectDismissed(page, day, 'scroll');
      await page.keyboard.press('Tab');
      await expect(dateButton(page, dates.twentieth)).toBeFocused();
    });
  }

  test('reopening a different date before the hide timer ends shows the new date', async ({ page }) => {
    const first = await openWithKeyboard(page);
    await page.keyboard.press('Escape');
    const day = dateButton(page, dates.eighth);
    await day.focus();
    await page.keyboard.press('Space');
    await expect(modal(page)).toBeVisible();
    await expect(page.locator('#selectedDateDisplay')).toHaveText(dateLabel(dates.eighth));
    await page.keyboard.press('Escape');
    await expectDismissed(page, day);
    expect(first).not.toBe(day);
  });
});

test.describe('Booking delivery with stubbed Netlify post', () => {
  test.use({ expectedEmailCalls: 1 });

  test('the sticky bar unlocks and sends the booking with its date', async ({ page, emailStub }) => {
    await page.goto('/');
    await openTestMonth(page);
    const day = await openWithKeyboard(page, { iso: dates.eighth });
    await expect(page.locator('#selectedDateDisplay')).toHaveText(dateLabel(dates.eighth));
    await expect(stickyButton(page)).toBeDisabled();
    await page.locator('#clientName').fill('Keyboard Test');
    await page.locator('#clientEmail').fill('keyboard-test@example.invalid');
    await page.locator('#clientPhone').fill('4165550199');
    await serviceTrigger(page).click();
    await page.getByRole('listbox').getByText(/Loc Retwist \(Medium\)/).click();
    await expect(stickyButton(page)).toBeEnabled();
    // The gold button keeps a pulsing animation, so skip the stability wait.
    await stickyButton(page).click({ force: true });
    await expect.poll(() => emailStub.calls.length).toBe(1);
    expect(emailStub.calls[0]).toMatchObject({
      'form-name': 'booking',
      email: 'keyboard-test@example.invalid',
      name: 'Keyboard Test',
      phone: '4165550199',
      service: 'Loc Retwist (Medium) - $80',
      date: dateLabel(dates.eighth),
    });
    emailStub.succeed();
    await expect(modal(page)).toBeHidden();
    await expect(day).toBeFocused();
  });
});
