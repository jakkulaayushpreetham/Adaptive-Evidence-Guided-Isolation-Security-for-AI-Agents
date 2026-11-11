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

  const consoleLogs = [];
  page.on('console', (msg) => {
    consoleLogs.push(`[${msg.type()}] ${msg.text()}`);
  });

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

  // 1. Initial page load at 1440x1600 so entire dashboard renders with 0 scroll
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle0', timeout: 30000 });
  await page.evaluate(() => {
    localStorage.setItem('aegis_boot_skipped', 'true');
    localStorage.setItem('aegis_theme', 'dark');
  });
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(1500);

  // Set roomy viewport for element captures (no sub-scroll offset)
  await page.setViewport({ width: 1440, height: 1600 });
  await sleep(600);

  // STATE 1: Fresh Agent
  console.log('Capturing State 1: Fresh Agent...');
  const bmEl1 = await page.$('.belief-map-root');
  if (bmEl1) {
    await bmEl1.screenshot({ path: path.join(ARTIFACT_DIR, 'belief_map_1_fresh.png') });
    console.log('Saved: belief_map_1_fresh.png');
  }

  const ringsEl1 = await page.$('.protection-rings-panel');
  if (ringsEl1) {
    await ringsEl1.screenshot({ path: path.join(ARTIFACT_DIR, 'protection_rings_fresh.png') });
    console.log('Saved: protection_rings_fresh.png');
  }

  const postureEl1 = await page.$('.posture-hero-panel');
  if (postureEl1) {
    await postureEl1.screenshot({ path: path.join(ARTIFACT_DIR, 'posture_card_fresh.png') });
    console.log('Saved: posture_card_fresh.png');
  }

  // STATE 2: 4 Test Allows
  console.log('Executing 4 Test Allows...');
  for (let i = 1; i <= 4; i++) {
    console.log(`Test Allow #${i}...`);
    await clickWhenReady('.test-btn-allow');
  }

  console.log('Capturing State 2: Trusted Agent...');
  const bmEl2 = await page.$('.belief-map-root');
  if (bmEl2) {
    await bmEl2.screenshot({ path: path.join(ARTIFACT_DIR, 'belief_map_2_trusted.png') });
    console.log('Saved: belief_map_2_trusted.png');
  }

  const postureEl2 = await page.$('.posture-hero-panel');
  if (postureEl2) {
    await postureEl2.screenshot({ path: path.join(ARTIFACT_DIR, 'posture_card_trusted.png') });
    console.log('Saved: posture_card_trusted.png');
  }

  // STATE 3: 3 Test Denies
  console.log('Executing 3 Test Denies...');
  for (let i = 1; i <= 3; i++) {
    console.log(`Test Deny #${i}...`);
    await clickWhenReady('.test-btn-deny');
  }

  console.log('Capturing State 3: Restricted Agent...');
  const bmEl3 = await page.$('.belief-map-root');
  if (bmEl3) {
    await bmEl3.screenshot({ path: path.join(ARTIFACT_DIR, 'belief_map_3_restricted.png') });
    console.log('Saved: belief_map_3_restricted.png');
  }

  const postureEl3 = await page.$('.posture-hero-panel');
  if (postureEl3) {
    await postureEl3.screenshot({ path: path.join(ARTIFACT_DIR, 'posture_card_restricted.png') });
    console.log('Saved: posture_card_restricted.png');
  }

  const ringsElAfter = await page.$('.protection-rings-panel');
  if (ringsElAfter) {
    await ringsElAfter.screenshot({ path: path.join(ARTIFACT_DIR, 'protection_rings_restricted.png') });
    console.log('Saved: protection_rings_restricted.png');
  }

  // Hover over trail dot to test tooltip
  const trailDots = await page.$$('.belief-map-root circle[opacity]');
  if (trailDots.length > 1) {
    console.log('Hovering over trail dot for tooltip...');
    await trailDots[trailDots.length - 2].hover();
    await sleep(400);
    const bmElHover = await page.$('.belief-map-root');
    if (bmElHover) {
      await bmElHover.screenshot({ path: path.join(ARTIFACT_DIR, 'belief_map_hover_tooltip.png') });
      console.log('Saved: belief_map_hover_tooltip.png');
    }
  }

  // Replay animation test
  const replayBtn = await page.$('.bm-replay-btn');
  if (replayBtn) {
    console.log('Testing replay animation...');
    await replayBtn.click();
    await sleep(1800);
    const bmElReplay = await page.$('.belief-map-root');
    if (bmElReplay) {
      await bmElReplay.screenshot({ path: path.join(ARTIFACT_DIR, 'belief_map_replaying.png') });
      console.log('Saved: belief_map_replaying.png');
    }
    await sleep(4000); // let replay finish and return to live
  }

  // Capture full 1440x900 viewport
  console.log('Capturing 1440x900 standard viewport...');
  await page.setViewport({ width: 1440, height: 900 });
  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'overview_1440x900_after_denies.png') });
  console.log('Saved: overview_1440x900_after_denies.png');

  // Light Theme capture
  console.log('Testing Light Theme...');
  await page.evaluate(() => {
    const themeBtn = document.querySelector('.theme-toggle-btn');
    if (themeBtn) themeBtn.click();
  });
  await sleep(800);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'overview_light_theme_1440x900.png') });
  console.log('Saved: overview_light_theme_1440x900.png');

  // Reset back to Dark Theme
  await page.evaluate(() => {
    const themeBtn = document.querySelector('.theme-toggle-btn');
    if (themeBtn) themeBtn.click();
  });
  await sleep(400);

  // Check 1366x768 and 1920x1080 responsive viewports
  console.log('Testing 1366x768 viewport...');
  await page.setViewport({ width: 1366, height: 768 });
  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'overview_1366x768.png') });

  console.log('Testing 1920x1080 viewport...');
  await page.setViewport({ width: 1920, height: 1080 });
  await sleep(600);
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'overview_1920x1080.png') });

  await browser.close();

  const errors = consoleLogs.filter((l) => l.startsWith('[error]') && !l.includes('favicon'));
  if (errors.length > 0) {
    console.warn('Console errors:', errors);
  } else {
    console.log('Zero console errors!');
  }
  console.log('All verifications finished successfully!');
}

run().catch((err) => {
  console.error('Error running capture script:', err);
  process.exit(1);
});
