import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACT_DIR = 'C:\\Users\\Ayush Preetham\\.gemini\\antigravity-ide\\brain\\e6df40b2-68ce-4441-8c74-858cd67dc5d8';

async function run() {
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  async function clickWhenReady(selector) {
    await page.waitForFunction(
      (sel) => {
        const btn = document.querySelector(sel);
        return btn && !btn.disabled;
      },
      { timeout: 10000 },
      selector
    );
    await sleep(200);
    const btn = await page.$(selector);
    await btn.click();
    await sleep(2600); // Full animation & state propagation
  }

  // 1. Initial page load at 1440x900 viewport
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle0', timeout: 30000 });
  await page.evaluate(() => {
    localStorage.setItem('aegis_boot_skipped', 'true');
    localStorage.setItem('aegis_theme', 'dark');
  });
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(1500);

  await page.setViewport({ width: 1440, height: 900 });
  await sleep(600);

  // STATE 1: Fresh Agent
  console.log('Capturing State 1: Fresh Agent (Compact)...');
  const bmEl1 = await page.$('.belief-map-root');
  if (bmEl1) await bmEl1.screenshot({ path: path.join(ARTIFACT_DIR, 'belief_map_1_fresh_compact.png') });

  const postureEl1 = await page.$('.posture-hero-panel');
  if (postureEl1) await postureEl1.screenshot({ path: path.join(ARTIFACT_DIR, 'posture_card_fresh_compact.png') });

  // Test Kernel Architecture button & modal
  console.log('Testing Kernel Architecture button and modal popup...');
  const kaBtn = await page.$('.kernel-arch-screen-btn');
  if (kaBtn) {
    await kaBtn.click();
    await sleep(400);
    const kaModal = await page.$('.kernel-arch-modal-dialog');
    if (kaModal) await kaModal.screenshot({ path: path.join(ARTIFACT_DIR, 'kernel_arch_modal_open.png') });
    const closeBtn = await page.$('.rings-modal-close-btn');
    if (closeBtn) await closeBtn.click();
    await sleep(300);
  }

  const trajEl1 = await page.$('.trajectory-panel');
  if (trajEl1) await trajEl1.screenshot({ path: path.join(ARTIFACT_DIR, 'trajectory_chart_fresh_compact.png') });

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'dashboard_fresh_1440x900_dark.png') });

  // Light theme capture
  console.log('Switching to Light Theme...');
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    localStorage.setItem('aegis_theme', 'light');
  });
  await sleep(600);

  // Test Search Palette in Light Theme
  console.log('Testing Search / Command Palette in Light Theme...');
  const cmdkBtn = await page.$('.cmdk-hint-btn');
  if (cmdkBtn) {
    await cmdkBtn.click();
    await sleep(400);
    const cmdkModal = await page.$('.command-palette-modal');
    if (cmdkModal) await cmdkModal.screenshot({ path: path.join(ARTIFACT_DIR, 'search_palette_light_theme.png') });
    await page.keyboard.press('Escape');
    await sleep(300);
  }

  const bmEl1Light = await page.$('.belief-map-root');
  if (bmEl1Light) await bmEl1Light.screenshot({ path: path.join(ARTIFACT_DIR, 'belief_map_1_fresh_light_compact.png') });

  const postureEl1Light = await page.$('.posture-hero-panel');
  if (postureEl1Light) await postureEl1Light.screenshot({ path: path.join(ARTIFACT_DIR, 'posture_card_fresh_light_compact.png') });

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'dashboard_fresh_1440x900_light.png') });

  // Switch back to dark for interactive test
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
    localStorage.setItem('aegis_theme', 'dark');
  });
  await sleep(400);

  // STATE 2: 4 Test Allows
  console.log('Executing 4 Test Allows...');
  for (let i = 1; i <= 4; i++) {
    console.log(`Test Allow #${i}...`);
    await clickWhenReady('.test-btn-allow');
  }

  console.log('Capturing State 2: Trusted Agent (Compact)...');
  const bmEl2 = await page.$('.belief-map-root');
  if (bmEl2) await bmEl2.screenshot({ path: path.join(ARTIFACT_DIR, 'belief_map_2_trusted_compact.png') });

  const postureEl2 = await page.$('.posture-hero-panel');
  if (postureEl2) await postureEl2.screenshot({ path: path.join(ARTIFACT_DIR, 'posture_card_trusted_compact.png') });

  // STATE 3: 3 Test Denies
  console.log('Executing 3 Test Denies...');
  for (let i = 1; i <= 3; i++) {
    console.log(`Test Deny #${i}...`);
    await clickWhenReady('.test-btn-deny');
  }

  console.log('Capturing State 3: Restricted Agent (Compact)...');
  const bmEl3 = await page.$('.belief-map-root');
  if (bmEl3) await bmEl3.screenshot({ path: path.join(ARTIFACT_DIR, 'belief_map_3_restricted_compact.png') });

  const postureEl3 = await page.$('.posture-hero-panel');
  if (postureEl3) await postureEl3.screenshot({ path: path.join(ARTIFACT_DIR, 'posture_card_restricted_compact.png') });

  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'dashboard_restricted_1440x900_dark.png') });

  await browser.close();
  console.log('Finished capturing compact verification screenshots.');
}

run().catch(console.error);
