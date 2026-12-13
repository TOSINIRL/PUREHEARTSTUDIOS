import { test, expect } from './fixtures.mjs';

const modal = page => page.locator('#bookingModal');
const availableDay = page => page.locator('.calendar-day.available').first();
const closeControl = page => page.locator('.close-modal');
const serviceValue = page => page.locator('#bookingForm input[name="service"]');

async function expectNoOverflow(page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(dimensions.document, JSON.stringify(dimensions)).toBeLessThanOrEqual(dimensions.viewport + 1);
  expect(dimensions.body, JSON.stringify(dimensions)).toBeLessThanOrEqual(dimensions.viewport + 1);
}

const dateLabel = iso => new Intl.DateTimeFormat('en-US', {
  year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC',
}).format(new Date(`${iso}T12:00:00Z`));

async function expectBookingDate(page, day) {
  const expected = dateLabel(await day.getAttribute('data-date'));
  await day.click();
  await expect(modal(page)).toBeVisible();
  await expect(page.locator('#selectedDateDisplay')).toHaveText(expected);
  await expect(page.locator('body')).toHaveCSS('overflow', 'hidden');
  await expectNoOverflow(page);
}

test.describe('Responsive layout', () => {
  for (const width of [320, 375, 390, 480, 768, 769, 1024, 1440]) {
    test(`no horizontal overflow at ${width}px`, async ({ page }, testInfo) => {
      test.skip(testInfo.project.name !== 'desktop', 'Viewport matrix runs once');
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      // Exercise scroll reveals and layout throughout the page, not just the hero.
      for (const selector of ['#home', '#services', '#pricing', '#price-estimator', '#booking', '#prep-policies']) {
        await page.locator(selector).scrollIntoViewIfNeeded();
        await expectNoOverflow(page);
      }
      await expectBookingDate(page, availableDay(page));
    });
  }
});

test('calendar starts on the current month and navigates forward and back', async ({ page }) => {
  await page.goto('/');
  const currentMonthLabel = await page.evaluate(() => new Date().toLocaleDateString('en-US', {
    month: 'long', year: 'numeric',
  }));
  const followingMonthLabel = await page.evaluate(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 1).toLocaleDateString('en-US', {
      month: 'long', year: 'numeric',
    });
  });
  const monthHeading = page.locator('.calendar-month');
  const previousMonth = page.getByRole('button', { name: 'Previous month' });
  const nextMonth = page.getByRole('button', { name: 'Next month' });

  await expect(monthHeading).toHaveText(currentMonthLabel);
  await expect(previousMonth).toBeDisabled();
  await nextMonth.click();
  await expect(monthHeading).toHaveText(followingMonthLabel);
  await expect(previousMonth).toBeEnabled();
  await previousMonth.click();
  await expect(monthHeading).toHaveText(currentMonthLabel);
});

test('mobile menu opens, toggles closed, and closes after navigation', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Mobile-only navigation');
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Toggle navigation' });
  const menu = page.locator('#site-navigation');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).not.toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toBeVisible();
  await expectNoOverflow(page);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).not.toBeVisible();
  await toggle.click();
  await menu.getByRole('link', { name: 'Services', exact: true }).click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).not.toBeVisible();
  await expect(page.locator('#services')).toBeInViewport();
});

test('every service preselects the matching booking style', async ({ page }) => {
  test.setTimeout(60_000);
  // Each service card names a style; the booking form must receive the same style.
  const expectedStyle = {
    retwist: 'Loc Retwist',
    box_braids: 'Single Braids',
    starter: 'Starter Locs',
    cornrows: 'Cornrows with Design',
    straight_back: 'Straight Back Cornrows',
    twist: 'Twists',
    long_braids: 'Long Braids',
    medium_braids: 'Medium Braids',
    short_braids: 'Short Braids',
  };
  await page.goto('/');
  const buttons = page.locator('.select-service-btn');
  expect(await buttons.count()).toBeGreaterThan(0);
  for (const button of await buttons.all()) {
    const service = await button.getAttribute('data-service');
    expect(service).toBeTruthy();
    await button.click();
    await expect(page.locator('#booking')).toBeInViewport();
    await expectBookingDate(page, availableDay(page));
    await expect(serviceValue(page)).toHaveValue(new RegExp(`^${expectedStyle[service]}`));
    await closeControl(page).click();
    await expect(modal(page)).toBeHidden();
  }
});

test('calendar dates open the booking dialog; close and backdrop restore the page', async ({ page }) => {
  await page.goto('/');
  await expect(modal(page)).toBeHidden();
  // Unavailable days are announced as disabled and ignore pointer input.
  const unavailableDay = page.locator('.calendar-day.unavailable').first();
  await expect(unavailableDay).toHaveAttribute('aria-disabled', 'true');
  await unavailableDay.click({ force: true });
  await expect(modal(page)).toBeHidden();
  await expectBookingDate(page, availableDay(page));
  await expect(serviceValue(page)).toHaveValue('');
  await closeControl(page).click();
  await expect(modal(page)).toBeHidden();
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
  await expectBookingDate(page, page.locator('.calendar-day.available').last());
  await modal(page).click({ position: { x: 5, y: 5 } });
  await expect(modal(page)).toBeHidden();
  await expect(page.locator('body')).not.toHaveCSS('overflow', 'hidden');
});

test('service strip keeps scrolling and its pause button stays hidden', async ({ page }) => {
  await page.goto('/');
  const strip = page.locator('.style-strip');
  const track = page.locator('.style-strip-track');
  await strip.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  await expect(track).toHaveCSS('animation-name', 'studio-strip');
  // The strip after the hero runs without a pause control, on purpose.
  await expect(page.locator('.strip-toggle')).toBeHidden();
  await expect(track).toHaveCSS('animation-play-state', 'running');
  const animationTime = () => track.evaluate(element => element.getAnimations()[0].currentTime);
  const start = await animationTime();
  await expect.poll(animationTime).toBeGreaterThan(start);
  // Hovering must not stop it.
  await strip.hover();
  await expect(track).toHaveCSS('animation-play-state', 'running');
  const hovered = await animationTime();
  await expect.poll(animationTime).toBeGreaterThan(hovered);
});

test.describe('Reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('disables decorative motion without hiding content or breaking booking', async ({ page }) => {
    await page.goto('/');
    for (const selector of ['.hero-photo', '.hero-line > span', '.hero-footer', '.style-strip-track']) {
      for (const element of await page.locator(selector).all()) {
        await expect(element).toHaveCSS('animation-name', 'none');
        await expect(element).toHaveCSS('opacity', '1');
      }
    }
    await expect(page.locator('.hero-photo')).toHaveCSS('transform', 'none');
    await expect(page.locator('.style-strip-track')).toHaveCSS('transform', 'none');
    await expect(page.locator('.strip-toggle')).toBeHidden();
    await expect(page.locator('.reveal-pending')).toHaveCount(0);
    await expect(page.locator('html')).toHaveCSS('scroll-behavior', 'auto');
    await page.evaluate(() => {
      const scrollTo = window.scrollTo.bind(window);
      window.__smokeScrollBehaviors = [];
      window.scrollTo = (...args) => {
        window.__smokeScrollBehaviors.push(args[0]?.behavior);
        return scrollTo(...args);
      };
    });
    await page.locator('.cta-button').click();
    await expectBookingDate(page, availableDay(page));
    expect(await page.evaluate(() => window.__smokeScrollBehaviors)).toEqual(['auto']);
    await expect(page.locator('.hero')).toHaveCSS('--hero-shift', '0px');
    await closeControl(page).click();
    await expect(modal(page)).toBeHidden();
    await expectNoOverflow(page);
  });
});

test('switching to reduced motion stops parallax and the moving strip', async ({ page }, testInfo) => {
  await page.goto('/');
  await page.evaluate(() => window.scrollTo({ top: 300, behavior: 'instant' }));
  if (testInfo.project.name === 'desktop') {
    await expect.poll(() => page.locator('.hero').evaluate(element =>
      parseFloat(getComputedStyle(element).getPropertyValue('--hero-shift')))).toBeGreaterThan(0);
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.hero')).toHaveCSS('--hero-shift', '0px');
  await expect(page.locator('.style-strip-track')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.strip-toggle')).toBeHidden();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(page.locator('.style-strip-track')).toHaveCSS('animation-name', 'studio-strip');
  // The strip has no pause control in any motion mode.
  await expect(page.locator('.strip-toggle')).toBeHidden();
});
