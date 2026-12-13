import { test, expect } from './fixtures.mjs';

const modal = page => page.locator('#bookingModal');
const picker = page => page.locator('#customServiceTrigger');
const pickerBox = page => page.locator('#phsCustomSelect');
const menu = page => page.locator('#phsCustomSelect .phs-select-menu');
const serviceValue = page => page.locator('#bookingForm input[name="service"]');

async function openBooking(page) {
  await page.goto('/');
  await page.locator('.calendar-day.available').first().click();
  await expect(modal(page)).toBeVisible();
  return picker(page);
}

test('the style picker saves the choice in the real booking form', async ({ page }) => {
  const trigger = await openBooking(page);
  await page.locator('#clientName').fill('Picker Test');
  await page.locator('#clientEmail').fill('picker@example.invalid');
  await page.locator('#clientPhone').fill('4165550111');
  await trigger.click();
  await expect(pickerBox(page)).toHaveClass(/is-open/);
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect(menu(page).getByRole('listitem')).toHaveCount(11);
  await menu(page).getByRole('listitem').filter({ hasText: 'Loc Retwist (Medium)' }).click();
  await expect(serviceValue(page)).toHaveValue('Loc Retwist (Medium) - $80');
  await expect(trigger).toContainText('Loc Retwist (Medium) - $80');
  await expect(pickerBox(page)).not.toHaveClass(/is-open/);
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  // The sticky bar shows the chosen style so the client can double-check it.
  await expect(page.locator('#sticky-bar-title')).toHaveText('Loc Retwist (Medium) - $80');
  expect(await page.locator('#bookingForm').evaluate(form => new FormData(form).get('service')))
    .toBe('Loc Retwist (Medium) - $80');
});

test('the style picker opens and closes on the trigger and outside clicks', async ({ page }) => {
  const trigger = await openBooking(page);
  await trigger.click();
  await expect(pickerBox(page)).toHaveClass(/is-open/);
  await trigger.click();
  await expect(pickerBox(page)).not.toHaveClass(/is-open/);
  await trigger.click();
  await expect(pickerBox(page)).toHaveClass(/is-open/);
  await page.getByRole('heading', { name: 'Complete Your Booking' }).click();
  await expect(pickerBox(page)).not.toHaveClass(/is-open/);
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
});

test('an incomplete form sends no booking', async ({ page }) => {
  await openBooking(page);
  await expect(modal(page)).toBeVisible();
  // The form keeps its native required checks; nothing may reach the server.
  expect(await page.locator('#bookingForm').evaluate(form => form.checkValidity())).toBe(false);
  await page.locator('#bookingForm').evaluate(form => form.requestSubmit());
  await expect(page.locator('#mobile-sticky-btn')).toBeDisabled();
  await expect(modal(page)).toBeVisible();
});
