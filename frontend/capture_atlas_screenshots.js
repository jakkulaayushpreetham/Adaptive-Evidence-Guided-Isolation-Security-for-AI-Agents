import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const LOCAL_DIR = path.resolve('screenshots', 'atlas');
const ARTIFACT_DIR = 'C:\\Users\\Ayush Preetham\\.gemini\\antigravity-ide\\brain\\cabe2bfd-ae48-46c1-8ac9-ccb3bd0330b4';

if (!fs.existsSync(LOCAL_DIR)) {
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
}

async function capture() {
  console.log('Launching Edge for ATLAS Visual QA & Proof Verification...');
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  const saveScreenshot = async (filename) => {
    const localPath = path.join(LOCAL_DIR, filename);
    const artifactPath = path.join(ARTIFACT_DIR, filename);
    await page.screenshot({ path: localPath });
    fs.copyFileSync(localPath, artifactPath);
    console.log(`Saved: ${filename}`);
  };

  try {
    // 1. Prime page
    await page.goto('http://localhost:5173/#analytics', { waitUntil: 'networkidle0', timeout: 30000 });
    await page.evaluate(() => {
      localStorage.setItem('aegis_boot_skipped', 'true');
      localStorage.setItem('aegis_theme', 'dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    });
    await page.goto('http://localhost:5173/#analytics', { waitUntil: 'networkidle0', timeout: 30000 });
    await sleep(2000);

    // Switch to rich completed execution run RUN-20261012_203924 in the select dropdown if present
    const switched = await page.evaluate(() => {
      const select = document.querySelector('.atlas-run-dropdown');
      if (select) {
        const option = Array.from(select.options).find(o => o.value.includes('203924') || o.value.includes('185443'));
        if (option) {
          const setter = Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype, 'value').set;
          setter.call(select, option.value);
          select.dispatchEvent(new Event('change', { bubbles: true }));
          return option.value;
        }
      }
      return null;
    });
    console.log(`Switched to historical run: ${switched}`);
    await sleep(2500);

    // 1. 1920x1080 Full Overview Hero
    console.log('1. Capturing 1920x1080 Atlas Observatory Hero...');
    await page.setViewport({ width: 1920, height: 1080 });
    await sleep(800);
    await saveScreenshot('atlas_01_hero_1920x1080.png');

    // 2. 1440x900 Standard Laptop View
    console.log('2. Capturing 1440x900 Laptop Observatory View...');
    await page.setViewport({ width: 1440, height: 900 });
    await sleep(800);
    await saveScreenshot('atlas_02_hero_1440x900.png');

    // 3. Middle Section: Capabilities, Decision Stages & Causal DAG
    console.log('3. Capturing Mid-tier Forensic Architecture...');
    await page.evaluate(() => {
      const scrollParent = document.querySelector('.main-content') || window;
      const el = document.querySelector('.atlas-grid-2col');
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'start' });
    });
    await sleep(800);
    await saveScreenshot('atlas_03_capability_decision_1440.png');

    // 4. Lower Section: Resource Access Matrix & Outcome Latency
    console.log('4. Capturing Resource Matrix & Latency Analytics...');
    await page.evaluate(() => {
      const el = document.querySelector('.atlas-resource-table') || document.querySelector('.atlas-matrix-table');
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await sleep(800);
    await saveScreenshot('atlas_04_matrix_latency_1440.png');

    // 5. Cross-Chart Synchronized Selection with Forensic Inspector
    console.log('5. Testing Cross-chart selection on denied event...');
    await page.setViewport({ width: 1920, height: 1080 });
    await page.evaluate(() => {
      const el = document.querySelector('.atlas-events-table');
      if (el) el.scrollIntoView({ behavior: 'instant', block: 'center' });
    });
    await sleep(500);
    const clicked = await page.evaluate(() => {
      const rows = Array.from(document.querySelectorAll('.atlas-events-table tbody tr'));
      const targetRow = rows.find(r => r.textContent.includes('DENY') || r.textContent.includes('DENIED') || r.textContent.includes('REVOKED')) || rows[0];
      if (targetRow) {
        targetRow.click();
        return true;
      }
      return false;
    });
    console.log(`Event row clicked: ${clicked}`);
    await sleep(800);
    await saveScreenshot('atlas_05_event_selected_inspector_1920.png');

    // 6. Responsive 1024x768 (Tablet Landscape)
    console.log('6. Capturing Responsive Tablet Landscape (1024x768)...');
    await page.setViewport({ width: 1024, height: 768 });
    await page.evaluate(() => {
      const main = document.querySelector('.main-content');
      if (main) main.scrollTop = 0;
      window.scrollTo(0, 0);
    });
    await sleep(800);
    await saveScreenshot('atlas_06_responsive_1024x768.png');

    // 7. Responsive 768x1024 (Tablet Portrait)
    console.log('7. Capturing Responsive Tablet Portrait (768x1024)...');
    await page.setViewport({ width: 768, height: 1024 });
    await sleep(800);
    await saveScreenshot('atlas_07_responsive_768x1024.png');

    // 8. Responsive 390x844 (Mobile)
    console.log('8. Capturing Responsive Mobile (390x844)...');
    await page.setViewport({ width: 390, height: 844 });
    await sleep(800);
    await saveScreenshot('atlas_08_responsive_390x844.png');

    // 9. Run Compare Modal
    console.log('9. Capturing Run Comparison Modal...');
    await page.setViewport({ width: 1440, height: 900 });
    await page.evaluate(() => {
      const main = document.querySelector('.main-content');
      if (main) main.scrollTop = 0;
      window.scrollTo(0, 0);
    });
    await sleep(400);
    await page.evaluate(() => {
      const compareBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Compare'));
      if (compareBtn) compareBtn.click();
    });
    await sleep(1000);
    await saveScreenshot('atlas_09_run_compare_modal.png');

    console.log('Atlas QA visual captures completed successfully!');
  } catch (err) {
    console.error('Error during capture:', err);
  } finally {
    await browser.close();
  }
}

capture();
