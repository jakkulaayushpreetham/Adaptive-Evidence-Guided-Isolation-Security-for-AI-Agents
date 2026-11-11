import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACT_DIR = 'C:\\Users\\Ayush Preetham\\.gemini\\antigravity-ide\\brain\\e6df40b2-68ce-4441-8c74-858cd67dc5d8';

async function testViewports() {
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

  const viewports = [
    { name: '1366x768', w: 1366, h: 768 },
    { name: '1440x900', w: 1440, h: 900 },
    { name: '1920x1080', w: 1920, h: 1080 },
  ];

  for (const vp of viewports) {
    await page.setViewport({ width: vp.w, height: vp.h });
    await sleep(600);
    const rings = await page.$('.protection-rings-panel');
    if (rings) {
      await rings.screenshot({ path: path.join(ARTIFACT_DIR, `test_rings_${vp.name}_dark.png`) });
    }
  }

  // Switch to light theme
  await page.evaluate(() => {
    document.documentElement.setAttribute('data-theme', 'light');
    localStorage.setItem('aegis_theme', 'light');
  });
  await sleep(500);

  for (const vp of viewports) {
    await page.setViewport({ width: vp.w, height: vp.h });
    await sleep(600);
    const rings = await page.$('.protection-rings-panel');
    if (rings) {
      await rings.screenshot({ path: path.join(ARTIFACT_DIR, `test_rings_${vp.name}_light.png`) });
    }
  }

  await browser.close();
  console.log('Finished capturing viewports.');
}

testViewports().catch(console.error);
