import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const LOCAL_DIR = path.resolve('screenshots', 'incidents_copilot');
const ARTIFACT_DIR = 'C:\\Users\\Ayush Preetham\\.gemini\\antigravity-ide\\brain\\cabe2bfd-ae48-46c1-8ac9-ccb3bd0330b4';

if (!fs.existsSync(LOCAL_DIR)) {
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
}

async function capture() {
  console.log('Launching browser to capture Incidents Page with Incident Intelligence Copilot...');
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
    await page.screenshot({ path: localPath, fullPage: false });
    fs.copyFileSync(localPath, artifactPath);
    console.log(`Saved screenshot: ${filename}`);
  };

  try {
    await page.setViewport({ width: 1920, height: 1080 });
    await page.goto('http://localhost:5173/#incidents', { waitUntil: 'networkidle0', timeout: 30000 });
    await page.evaluate(() => {
      localStorage.setItem('aegis_boot_skipped', 'true');
      localStorage.setItem('aegis_theme', 'dark');
      document.documentElement.setAttribute('data-theme', 'dark');
      const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Skip initialization'));
      if (btn) btn.click();
      window.scrollTo(0, 0);
    });
    await sleep(2000);

    // 1. Capture Full Incidents Page with Copilot expanded
    await saveScreenshot('incidents_01_copilot_expanded_1920x1080.png');

    // 2. Click "Explain" on the first incident card
    const clickedExplain = await page.evaluate(() => {
      const explainBtn = document.querySelector('.card-copilot-cta');
      if (explainBtn) {
        explainBtn.click();
        return true;
      }
      return false;
    });
    console.log('Clicked Explain on incident card:', clickedExplain);
    await sleep(3000);

    // 3. Capture response with citations
    await saveScreenshot('incidents_02_copilot_explained_response.png');

    // 4. Switch to Grok Copilot tab in dossier
    const switchedTab = await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('.dossier-tab'));
      const copilotTab = tabs.find(t => t.textContent.includes('Copilot'));
      if (copilotTab) {
        copilotTab.click();
        return true;
      }
      return false;
    });
    console.log('Switched to Dossier Copilot tab:', switchedTab);
    await sleep(1500);
    await saveScreenshot('incidents_03_dossier_copilot_tab.png');

    console.log('Visual QA captures completed successfully!');
  } catch (err) {
    console.error('Error during capture:', err);
  } finally {
    await browser.close();
  }
}

capture();
