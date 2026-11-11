import puppeteer from 'puppeteer-core';
import path from 'path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const ARTIFACTS_DIR = 'C:\\Users\\Ayush Preetham\\.gemini\\antigravity-ide\\brain\\56eafa26-32d6-46b6-9540-0d2f99261a76';

async function run() {
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.goto('http://localhost:5173/#api-security', { waitUntil: 'networkidle0', timeout: 30000 });
  await new Promise(r => setTimeout(r, 1200));

  // Check for boot screen / skip button
  const buttons = await page.$$('button');
  for (const b of buttons) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.includes('Skip')) {
      await b.click();
      await new Promise(r => setTimeout(r, 1200));
      break;
    }
  }

  // Find and click the 'API Security' topbar button explicitly
  const navButtons = await page.$$('button');
  for (const b of navButtons) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.trim() === 'API Security') {
      console.log('Clicking API Security nav button...');
      await b.click();
      await new Promise(r => setTimeout(r, 1500));
      break;
    }
  }

  // 1. Overview Tab
  await page.screenshot({ path: path.join(ARTIFACTS_DIR, '01_api_security_overview_1920x1080.png'), fullPage: false });
  console.log('Captured 01_api_security_overview_1920x1080.png');

  // 2. Click Connections Tab
  const tabButtons = await page.$$('.api-sec-tab-btn');
  for (const tb of tabButtons) {
    const text = await page.evaluate(el => el.textContent, tb);
    if (text && text.includes('Connections')) {
      await tb.click();
      await new Promise(r => setTimeout(r, 1000));
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, '02_api_security_connections_1920x1080.png'), fullPage: false });
      console.log('Captured 02_api_security_connections_1920x1080.png');
      break;
    }
  }

  // 3. Click Request Workspace Tab
  for (const tb of tabButtons) {
    const text = await page.evaluate(el => el.textContent, tb);
    if (text && text.includes('Request Workspace')) {
      await tb.click();
      await new Promise(r => setTimeout(r, 1000));
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, '03_api_security_workspace_1920x1080.png'), fullPage: false });
      console.log('Captured 03_api_security_workspace_1920x1080.png');
      break;
    }
  }

  // 4. Click Execution Observatory Tab
  for (const tb of tabButtons) {
    const text = await page.evaluate(el => el.textContent, tb);
    if (text && text.includes('Execution Observatory')) {
      await tb.click();
      await new Promise(r => setTimeout(r, 1000));
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, '04_api_security_observatory_1920x1080.png'), fullPage: false });
      console.log('Captured 04_api_security_observatory_1920x1080.png');
      break;
    }
  }

  // 5. Click Security Audit Tab
  for (const tb of tabButtons) {
    const text = await page.evaluate(el => el.textContent, tb);
    if (text && text.includes('Security Audit')) {
      await tb.click();
      await new Promise(r => setTimeout(r, 1000));
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, '05_api_security_audit_1920x1080.png'), fullPage: false });
      console.log('Captured 05_api_security_audit_1920x1080.png');
      break;
    }
  }

  // 6. Responsive viewports on Overview Tab
  // Click back to Overview
  for (const tb of tabButtons) {
    const text = await page.evaluate(el => el.textContent, tb);
    if (text && text.includes('Overview')) {
      await tb.click();
      await new Promise(r => setTimeout(r, 800));
      break;
    }
  }

  const viewports = [
    { name: '06_responsive_1440x900', width: 1440, height: 900 },
    { name: '07_responsive_1366x768', width: 1366, height: 768 },
    { name: '08_responsive_1024x768', width: 1024, height: 768 },
    { name: '09_responsive_768x1024_tablet', width: 768, height: 1024 },
    { name: '10_responsive_390x844_mobile', width: 390, height: 844 },
  ];

  for (const vp of viewports) {
    await page.setViewport({ width: vp.width, height: vp.height });
    await new Promise(r => setTimeout(r, 800));
    await page.screenshot({ path: path.join(ARTIFACTS_DIR, `${vp.name}.png`), fullPage: false });
    console.log(`Captured ${vp.name}.png`);
  }

  await browser.close();
  console.log('ALL API SECURITY VISUAL CAPTURES FINISHED!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
