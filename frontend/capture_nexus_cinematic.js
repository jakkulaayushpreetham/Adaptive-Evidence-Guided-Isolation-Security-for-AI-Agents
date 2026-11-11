import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const SCREENSHOT_DIR = path.resolve('screenshots', 'nexus_cinematic');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function run() {
  console.log('Launching Edge for Cinematic Nexus Verification...');
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  try {
    console.log('Navigating to http://localhost:5173...');
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle0', timeout: 30000 });
    await page.setViewport({ width: 1920, height: 1080 });
    await sleep(1000);

    // Skip boot sequence if visible
    await page.evaluate(() => {
      const skipBtn = document.querySelector('.boot-skip-btn');
      if (skipBtn) skipBtn.click();
    });
    await sleep(1500);

    // Navigate to Nexus tab
    console.log('Navigating to Nexus...');
    await page.evaluate(() => {
      // Find nav button with NEXUS
      const buttons = Array.from(document.querySelectorAll('button, a, .nav-item'));
      const nexusBtn = buttons.find(b => b.textContent && b.textContent.includes('NEXUS'));
      if (nexusBtn) nexusBtn.click();
    });
    await sleep(2500);

    // Take screenshot of constellation view
    const p1 = path.join(SCREENSHOT_DIR, '01_constellation_overview.png');
    await page.screenshot({ path: p1, fullPage: false });
    console.log(`Saved screenshot 1: ${p1}`);

    // Click on SAI node or Focus Attack button
    console.log('Clicking Focus Attack Traps button...');
    await page.evaluate(() => {
      const focusBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Focus Attack Traps'));
      if (focusBtn) focusBtn.click();
    });
    await sleep(1500);

    const p2 = path.join(SCREENSHOT_DIR, '02_attack_focus_and_dossier.png');
    await page.screenshot({ path: p2, fullPage: false });
    console.log(`Saved screenshot 2: ${p2}`);

    // Click on Invariants tab in drawer
    console.log('Switching to Invariants tab...');
    await page.evaluate(() => {
      const invTab = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Invariants'));
      if (invTab) invTab.click();
    });
    await sleep(800);

    const p3 = path.join(SCREENSHOT_DIR, '03_invariants_tab.png');
    await page.screenshot({ path: p3, fullPage: false });
    console.log(`Saved screenshot 3: ${p3}`);

    // Click on Blast Radius tab in drawer
    console.log('Switching to Blast Radius tab...');
    await page.evaluate(() => {
      const blastTab = Array.from(document.querySelectorAll('button')).find(b => b.textContent && b.textContent.includes('Blast Radius'));
      if (blastTab) blastTab.click();
    });
    await sleep(800);

    const p4 = path.join(SCREENSHOT_DIR, '04_blast_radius_tab.png');
    await page.screenshot({ path: p4, fullPage: false });
    console.log(`Saved screenshot 4: ${p4}`);

    console.log('Verification completed successfully!');
  } catch (err) {
    console.error('Error during verification:', err);
  } finally {
    await browser.close();
  }
}

run();
