// Responsive smoke tests: every main screen at phone, tablet and desktop widths.
// For each one: no horizontal scrolling, plus a full-page capture in tests/captures/.
const { test, expect } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

const VIEWPORTS = [
  { name: '360',            width: 360,  height: 780,  mobile: true },
  { name: '390',            width: 390,  height: 844,  mobile: true },
  { name: '430',            width: 430,  height: 932,  mobile: true },
  { name: '768',            width: 768,  height: 1024, mobile: false, touch: true },
  { name: '1024',           width: 1024, height: 1366, mobile: false, touch: true },
  { name: '1024x768-paysage', width: 1024, height: 768, mobile: false, touch: true },
  { name: '1440',           width: 1440, height: 900,  mobile: false },
];

const CAPTURES = path.join(__dirname, 'captures');
fs.mkdirSync(CAPTURES, { recursive: true });

// html/body use overflow-x:hidden as a safety net, which would hide any overflow
// from scrollWidth. Lift it so the check sees the real layout width.
async function assertNoHorizontalOverflow(page, label) {
  const m = await page.evaluate(() => {
    const s = document.createElement('style');
    s.textContent = 'html,body{overflow-x:visible!important}';
    document.head.appendChild(s);
    const de = document.documentElement;
    const res = { scrollWidth: de.scrollWidth, clientWidth: de.clientWidth, offenders: [] };
    if (res.scrollWidth > res.clientWidth) {
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (r.width && r.right > res.clientWidth + 1 && getComputedStyle(el).visibility !== 'hidden') {
          res.offenders.push(`${el.tagName.toLowerCase()}.${String(el.className).trim().split(/\s+/).join('.')}`);
          if (res.offenders.length >= 5) break;
        }
      }
    }
    s.remove();
    return res;
  });
  expect(m.scrollWidth, `${label}: horizontal overflow (${m.offenders.join(', ')})`).toBeLessThanOrEqual(m.clientWidth);
}

async function capture(page, file) {
  await page.screenshot({ path: path.join(CAPTURES, file + '.png'), fullPage: true, animations: 'disabled' });
}

for (const vp of VIEWPORTS) {
  test.describe(vp.name, () => {
    test.use({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.mobile,
      hasTouch: vp.mobile || !!vp.touch,
    });

    test('landing', async ({ page }) => {
      await page.goto('/', { waitUntil: 'networkidle' });
      await page.evaluate(() => document.querySelectorAll('.reveal').forEach((e) => e.classList.add('in')));
      await assertNoHorizontalOverflow(page, 'landing');
      await capture(page, `landing-${vp.name}`);
    });

    test('sign-in', async ({ page }) => {
      await page.goto('/sign-in', { waitUntil: 'networkidle' });
      await assertNoHorizontalOverflow(page, 'sign-in');
      await capture(page, `signin-${vp.name}`);
    });

    test('cockpit', async ({ page }) => {
      await page.goto('/dashboard', { waitUntil: 'networkidle' });
      await expect(page.locator('.ck-chiffres')).toBeVisible();
      await assertNoHorizontalOverflow(page, 'cockpit');
      await capture(page, `cockpit-${vp.name}`);
    });
  });
}
