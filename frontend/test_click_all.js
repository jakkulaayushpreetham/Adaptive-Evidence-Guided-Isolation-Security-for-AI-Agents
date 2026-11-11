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
  
  const consoleMessages = [];
  page.on('console', msg => consoleMessages.push(`[${msg.type()}] ${msg.text()}`));
  page.on('pageerror', err => consoleMessages.push(`[PAGE ERROR] ${err.message}`));

  await page.goto('http://localhost:5173/#api-security', { waitUntil: 'networkidle0', timeout: 30000 });
  await new Promise(r => setTimeout(r, 1200));

  // Skip boot if needed
  const buttons = await page.$$('button');
  for (const b of buttons) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.includes('Skip')) {
      await b.click();
      await new Promise(r => setTimeout(r, 1000));
      break;
    }
  }

  // API Security nav
  for (const b of await page.$$('button')) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.trim() === 'API Security') {
      await b.click();
      await new Promise(r => setTimeout(r, 1000));
      break;
    }
  }

  // 1. Overview tab
  await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'diag_01_overview.png') });

  // 2. Click "+ Create API Key" button
  for (const b of await page.$$('button')) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.includes('Create API Key')) {
      await b.click();
      await new Promise(r => setTimeout(r, 800));
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'diag_02_create_key_modal.png') });
      break;
    }
  }

  // Close modal by clicking Cancel
  for (const b of await page.$$('.api-modal-actions button')) {
    const text = await page.evaluate(el => el.textContent, b);
    if (text && text.includes('Cancel')) {
      await b.click();
      await new Promise(r => setTimeout(r, 600));
      break;
    }
  }

  // 3. Click API Keys & Gateways tab
  for (const tb of await page.$$('.api-sec-tab-btn')) {
    const text = await page.evaluate(el => el.textContent, tb);
    if (text && text.includes('API Keys & Gateways')) {
      await tb.click();
      await new Promise(r => setTimeout(r, 800));
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'diag_03_keys_tab.png') });
      break;
    }
  }

  // 4. Click Request Workspace tab
  for (const tb of await page.$$('.api-sec-tab-btn')) {
    const text = await page.evaluate(el => el.textContent, tb);
    if (text && text.includes('Request Workspace')) {
      await tb.click();
      await new Promise(r => setTimeout(r, 800));
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'diag_04_workspace_initial.png') });

      // Click Send Request in workspace
      for (const sb of await page.$$('.api-btn-send-request')) {
        await sb.click();
        await new Promise(r => setTimeout(r, 1500));
        await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'diag_05_workspace_sent.png') });
        break;
      }
      break;
    }
  }

  // 5. Click Security Audit tab
  for (const tb of await page.$$('.api-sec-tab-btn')) {
    const text = await page.evaluate(el => el.textContent, tb);
    if (text && text.includes('Security Audit')) {
      await tb.click();
      await new Promise(r => setTimeout(r, 800));
      await page.screenshot({ path: path.join(ARTIFACTS_DIR, 'diag_06_audit_tab.png') });
      break;
    }
  }

  console.log('CONSOLE LOGS:\n' + consoleMessages.join('\n'));
  await browser.close();
}

run().catch(err => {
  console.error('Diagnostic error:', err);
  process.exit(1);
});
