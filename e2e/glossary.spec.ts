import { expect, test, type Page, type TestInfo } from '@playwright/test';

/**
 * UI glossary (T45, SPEC §13 D30), level RL2, at a 360x740 phone viewport: the settings home, the
 * Recorder take actions and the Tuner's Advanced panel show the glossary words in EN, ES and FR.
 * One screenshot per item and language is attached as evidence.
 */
test.use({
  viewport: { width: 360, height: 740 },
  launchOptions: {
    ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--autoplay-policy=no-user-gesture-required',
    ],
  },
  permissions: ['microphone'],
});

async function shot(page: Page, testInfo: TestInfo, name: string) {
  const path = testInfo.outputPath(`${name}.png`);
  await page.screenshot({ path });
  await testInfo.attach(name, { path, contentType: 'image/png' });
}

const WORDS = {
  en: { group: 'App', looper: 'Looper', openLooper: 'Open in Looper', a4: 'A4 reference' },
  es: { group: 'App', looper: 'Looper', openLooper: 'Abrir en el Looper', a4: 'Referencia La4' },
  fr: { group: 'App', looper: 'Looper', openLooper: 'Ouvrir dans le Looper', a4: 'Référence La4' },
} as const;

for (const lang of ['en', 'es', 'fr'] as const) {
  test(`glossary words in ${lang}`, async ({ page }, testInfo) => {
    const w = WORDS[lang];
    await page.goto('./');
    await page.getByTestId(`first-lang-${lang}`).click();
    await page.getByTestId('first-next').click();
    await page.getByTestId('first-done').click();

    // Settings home: the group is "App", the Looper drawer is "Looper".
    await page.getByTestId('open-menu').click();
    await page.getByTestId('open-settings').click();
    const screen = page.getByTestId('settings-screen');
    await expect(screen.getByRole('heading', { level: 3 }).last()).toHaveText(w.group);
    await expect(screen.locator('[data-drawer="looper"] .name')).toHaveText(w.looper);
    await shot(page, testInfo, `t45-settings-home-${lang}`);
    await page.getByTestId('settings-close').click();

    // Tuner Advanced panel: A4 reference.
    await page.getByTestId('launch-all').click();
    await page.getByRole('tab').first().click();
    await page.getByTestId('advanced-open').click();
    await expect(page.getByTestId('advanced-panel')).toContainText(w.a4);
    await shot(page, testInfo, `t45-tuner-panel-${lang}`);
    await page.getByTestId('advanced-close').click();

    // Recorder take actions: the Looper button.
    await page.getByRole('tab').nth(3).click();
    await page.getByTestId('recorder-toggle').click();
    await page.waitForTimeout(2200);
    await page.getByTestId('recorder-toggle').click();
    await expect(page.getByTestId('recorder-take')).toHaveCount(1);
    await page.getByTestId('recorder-take').click();
    await expect(page.getByTestId('recorder-open-looper')).toHaveText(w.openLooper);
    await page.getByTestId('recorder-open-looper').scrollIntoViewIfNeeded();
    await shot(page, testInfo, `t45-recorder-actions-${lang}`);
  });
}
