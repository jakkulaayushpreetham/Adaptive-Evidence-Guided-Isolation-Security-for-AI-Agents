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
  await new Promise(r => setTimeout(r, 1000));

  // Check for boot screen / skip button
  const buttons = await page.$$('button');
  for (const b of buttons) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.includes('Skip')) {
      await b.click();
      await new Promise(r => setTimeout(r, 1000));
      break;
    }
  }

  // Click API Security nav button
  const navButtons = await page.$$('button');
  for (const b of navButtons) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.trim() === 'API Security') {
      await b.click();
      await new Promise(r => setTimeout(r, 1200));
      break;
    }
  }

  // 1. Go to Request Workspace and execute a real request
  const tabButtons = await page.$$('.api-sec-tab-btn');
  for (const tb of tabButtons) {
    const text = await page.evaluate(el => el.textContent, tb);
    if (text && text.includes('Request Workspace')) {
      await tb.click();
      await new Promise(r => setTimeout(r, 800));
      break;
    }
  }

  // Click Execute via Reference Monitor
  const allBtns = await page.$$('button');
  for (const b of allBtns) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.includes('Execute via Reference Monitor')) {
      console.log('Executing request via Reference Monitor...');
      await b.click();
      await new Promise(r => setTimeout(r, 2000));
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, '03_api_security_workspace_executed_1920x1080.png'), fullPage: false });
      console.log('Captured 03_api_security_workspace_executed_1920x1080.png');
      break;
    }
  }

  // 2. Click Observatory Tab to inspect the 7-stage live execution graph
  const tabsAfterExec = await page.$$('.api-sec-tab-btn');
  for (const tb of tabsAfterExec) {
    const text = await page.evaluate(el => el.textContent, tb);
    if (text && text.includes('Observatory')) {
      console.log('Switching to Observatory tab...');
      await tb.click();
      await new Promise(r => setTimeout(r, 1200));
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, '04_api_security_observatory_1920x1080.png'), fullPage: false });
      console.log('Captured 04_api_security_observatory_1920x1080.png');
      break;
    }
  }

  // 3. Click Security Audit Tab
  for (const tb of tabsAfterExec) {
    const text = await page.evaluate(el => el.textContent, tb);
    if (text && text.includes('Security Audit')) {
      console.log('Switching to Security Audit tab...');
      await tb.click();
      await new Promise(r => setTimeout(r, 1200));
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, '05_api_security_audit_1920x1080.png'), fullPage: false });
      console.log('Captured 05_api_security_audit_1920x1080.png');
      break;
    }
  }

  // 4. Click Connect API modal to verify credential manager modal
  const topBtns = await page.$$('button');
  for (const b of topBtns) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.includes('Connect API')) {
      console.log('Opening Connect API modal...');
      await b.click();
      await new Promise(r => setTimeout(r, 800));
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, '06_api_security_connect_modal_1920x1080.png'), fullPage: false });
      console.log('Captured 06_api_security_connect_modal_1920x1080.png');
      break;
    }
  }

  await browser.close();
  console.log('All detailed interactive views captured!');
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
