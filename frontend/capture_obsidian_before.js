import puppeteer from 'puppeteer-core';
import path from 'path';
import fs from 'fs';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT_DIR = path.resolve('screenshots', 'api_security', 'before');

if (!fs.existsSync(OUT_DIR)) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
}

async function run() {
  console.log('Capturing baseline BEFORE screenshots of API Security...');
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto('http://localhost:5173/#api-security', { waitUntil: 'networkidle0', timeout: 30000 });
  await new Promise(r => setTimeout(r, 1500));

  // Skip boot screen if present
  await page.evaluate(() => {
    const skipBtn = document.querySelector('.boot-skip-btn') || Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Skip'));
    if (skipBtn) skipBtn.click();
  });
  await new Promise(r => setTimeout(r, 1200));

  // Navigate to API Security explicitly
  await page.evaluate(() => {
    const navButtons = Array.from(document.querySelectorAll('.nav-item, button'));
    const apiBtn = navButtons.find(b => b.textContent.includes('API Security'));
    if (apiBtn) apiBtn.click();
  });
  await new Promise(r => setTimeout(r, 1500));

  // 1. Overview Tab
  await page.screenshot({ path: path.join(OUT_DIR, '01_before_overview_1920x1080.png') });
  console.log('Captured 01_before_overview_1920x1080.png');

  // 2. Keys & Gateways Tab
  await page.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('.api-sec-tab-btn'));
    const t = tabs.find(b => b.textContent.includes('API Keys'));
    if (t) t.click();
  });
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: path.join(OUT_DIR, '02_before_keys_1920x1080.png') });
  console.log('Captured 02_before_keys_1920x1080.png');

  // 3. Request Workspace Tab
  await page.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('.api-sec-tab-btn'));
    const t = tabs.find(b => b.textContent.includes('Request Workspace'));
    if (t) t.click();
  });
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: path.join(OUT_DIR, '03_before_workspace_1920x1080.png') });
  console.log('Captured 03_before_workspace_1920x1080.png');

  // 4. Security Audit Tab
  await page.evaluate(() => {
    const tabs = Array.from(document.querySelectorAll('.api-sec-tab-btn'));
    const t = tabs.find(b => b.textContent.includes('Security Audit'));
    if (t) t.click();
  });
  await new Promise(r => setTimeout(r, 1200));
  await page.screenshot({ path: path.join(OUT_DIR, '04_before_audit_1920x1080.png') });
  console.log('Captured 04_before_audit_1920x1080.png');

  await browser.close();
  console.log('BEFORE screenshots complete!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
