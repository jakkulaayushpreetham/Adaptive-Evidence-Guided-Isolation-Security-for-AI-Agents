import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACT_DIR = 'C:\\Users\\Ayush Preetham\\.gemini\\antigravity-ide\\brain\\e6df40b2-68ce-4441-8c74-858cd67dc5d8';

async function captureScreenshots() {
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  await page.goto('http://localhost:5173', { waitUntil: 'networkidle0', timeout: 30000 });
  await page.evaluate(() => {
    localStorage.setItem('aegis_boot_skipped', 'true');
    localStorage.setItem('aegis_theme', 'dark');
  });
  await page.reload({ waitUntil: 'networkidle0' });
  await sleep(1500);

  // 1. Overview in Dark Theme at 3 resolutions
  const overviewTargets = [
    { name: 'phase2_overview_1440x900.png', width: 1440, height: 900 },
    { name: 'phase2_overview_1920x1080.png', width: 1920, height: 1080 },
    { name: 'phase2_overview_1366x768.png', width: 1366, height: 768 },
  ];

  for (const t of overviewTargets) {
    await page.setViewport({ width: t.width, height: t.height });
    await sleep(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, t.name) });
    console.log(`Saved: ${t.name}`);
  }

  // 2. Tasks Page in Dark Theme
  // Click on "Tasks" tab in TopBar
  await page.evaluate(() => {
    const navButtons = Array.from(document.querySelectorAll('.nav-item'));
    const tasksBtn = navButtons.find((b) => b.textContent.includes('Tasks'));
    if (tasksBtn) tasksBtn.click();
  });
  await sleep(800);

  const tasksTargets = [
    { name: 'phase4_tasks_1440x900.png', width: 1440, height: 900 },
    { name: 'phase4_tasks_1366x768.png', width: 1366, height: 768 },
  ];

  for (const t of tasksTargets) {
    await page.setViewport({ width: t.width, height: t.height });
    await sleep(600);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, t.name) });
    console.log(`Saved: ${t.name}`);
  }

  // 3. Switch to Light Theme and capture Overview & Tasks
  await page.evaluate(() => {
    const themeBtn = document.querySelector('.theme-toggle-btn');
    if (themeBtn) themeBtn.click();
    const navButtons = Array.from(document.querySelectorAll('.nav-item'));
    const overviewBtn = navButtons.find((b) => b.textContent.includes('Overview'));
    if (overviewBtn) overviewBtn.click();
  });
  await sleep(800);

  await page.setViewport({ width: 1440, height: 900 });
  await page.screenshot({ path: path.join(ARTIFACT_DIR, 'phase2_overview_light_1440x900.png') });
  console.log('Saved: phase2_overview_light_1440x900.png');

  // Switch back to dark theme
  await page.evaluate(() => {
    const themeBtn = document.querySelector('.theme-toggle-btn');
    if (themeBtn) themeBtn.click();
  });
  await sleep(300);

  await browser.close();
  console.log('Done capturing all screenshots.');
}

captureScreenshots().catch((err) => {
  console.error('Error in captureScreenshots:', err);
  process.exit(1);
});
