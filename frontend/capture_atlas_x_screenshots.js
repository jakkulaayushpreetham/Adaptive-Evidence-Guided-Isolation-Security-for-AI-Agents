import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const LOCAL_DIR = path.resolve('screenshots', 'atlas_x');
const ARTIFACT_DIR = 'C:\\Users\\Ayush Preetham\\.gemini\\antigravity-ide\\brain\\cabe2bfd-ae48-46c1-8ac9-ccb3bd0330b4';

if (!fs.existsSync(LOCAL_DIR)) {
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
}

async function capture() {
  console.log('Launching Edge for ATLAS X Visual QA & Proof Verification...');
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
    await page.goto('http://localhost:5173/#atlas-x', { waitUntil: 'networkidle0', timeout: 30000 });
    await page.evaluate(() => {
      localStorage.setItem('aegis_boot_skipped', 'true');
      localStorage.setItem('aegis_theme', 'dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    });
    await page.goto('http://localhost:5173/#atlas-x', { waitUntil: 'networkidle0', timeout: 30000 });
    await sleep(2500);

    // Switch to rich completed execution run RUN-20261012_203924 in dropdown if present
    const switched = await page.evaluate(() => {
      const select = document.querySelector('.ax-run-dropdown');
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
    await sleep(2000);

    // 1. 1920x1080 Full Overview Hero - Causality Constellation
    console.log('1. Capturing 1920x1080 ATLAS X Hero with Causality Constellation...');
    await page.setViewport({ width: 1920, height: 1080 });
    await sleep(800);
    await saveScreenshot('atlas_x_01_hero_1920x1080.png');

    // 2. Stage II: Adaptive Trust Terrain (3D Ribbons)
    console.log('2. Switching to Stage II: Adaptive Trust Terrain...');
    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('.ax-stage-tab'));
      const terrainTab = tabs.find(t => t.textContent.includes('Adaptive Trust Terrain') || t.textContent.includes('II.'));
      if (terrainTab) terrainTab.click();
    });
    await sleep(1000);
    await saveScreenshot('atlas_x_02_trust_terrain_1440.png');

    // 3. Stage III: Authorization Flow Atlas (Sankey)
    console.log('3. Switching to Stage III: Authorization Flow Atlas...');
    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('.ax-stage-tab'));
      const flowTab = tabs.find(t => t.textContent.includes('Authorization Flow Atlas') || t.textContent.includes('III.'));
      if (flowTab) flowTab.click();
    });
    await sleep(1000);
    await saveScreenshot('atlas_x_03_flow_atlas_1440.png');

    // 4. Stage IV: Security Event Space-Time Observatory
    console.log('4. Switching to Stage IV: Space-Time Observatory...');
    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('.ax-stage-tab'));
      const stTab = tabs.find(t => t.textContent.includes('Space-Time Observatory') || t.textContent.includes('IV.'));
      if (stTab) stTab.click();
    });
    await sleep(1000);
    await saveScreenshot('atlas_x_04_spacetime_1440.png');

    // 5. Grok-Powered Copilot Active Conversation
    console.log('5. Triggering Copilot Forensic Reasoning Query...');
    await page.setViewport({ width: 1920, height: 1080 });
    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('.ax-stage-tab'));
      if (tabs[0]) tabs[0].click(); // Back to all instruments
    });
    await sleep(600);
    await page.evaluate(() => {
      const promptBtn = document.querySelector('.ax-prompt-trigger-pill') || document.querySelector('.ax-suggestion-chip');
      if (promptBtn) promptBtn.click();
    });
    await sleep(2500);
    await saveScreenshot('atlas_x_05_grok_copilot_active_1920.png');

    // 6. Responsive Tablet Landscape (1024x768)
    console.log('6. Capturing Responsive Tablet Landscape (1024x768)...');
    await page.setViewport({ width: 1024, height: 768 });
    await sleep(800);
    await saveScreenshot('atlas_x_06_responsive_1024x768.png');

    // 7. Responsive Tablet Portrait (768x1024)
    console.log('7. Capturing Responsive Tablet Portrait (768x1024)...');
    await page.setViewport({ width: 768, height: 1024 });
    await sleep(800);
    await saveScreenshot('atlas_x_07_responsive_768x1024.png');

    // 8. Responsive Mobile (390x844)
    console.log('8. Capturing Responsive Mobile (390x844)...');
    await page.setViewport({ width: 390, height: 844 });
    await sleep(800);
    await saveScreenshot('atlas_x_08_responsive_390x844.png');

    console.log('ATLAS X visual QA captures completed successfully!');
  } catch (err) {
    console.error('Error during capture:', err);
  } finally {
    await browser.close();
  }
}

capture();
