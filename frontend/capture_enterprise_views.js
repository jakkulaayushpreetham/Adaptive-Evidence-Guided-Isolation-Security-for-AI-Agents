import puppeteer from 'puppeteer-core';

async function run() {
  const browser = await puppeteer.launch({
    executablePath: 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('aegis_boot_skipped', 'true');
    localStorage.setItem('aegis_last_nav', 'api-security');
  });
  await page.goto('http://localhost:5174/#api-security', { waitUntil: 'networkidle0' });
  await new Promise(r => setTimeout(r, 1200));

  const tabBtns = await page.$$('.api-sec-tab-btn');
  for (const b of tabBtns) {
    const t = await page.evaluate(el => el.textContent, b);
    if (t.includes('Connections')) {
      await b.click();
      await new Promise(r => setTimeout(r, 800));
      await page.screenshot({ path: 'C:\\Users\\Ayush Preetham\\.gemini\\antigravity-ide\\brain\\56eafa26-32d6-46b6-9540-0d2f99261a76\\verify_enterprise_connections.png' });
      break;
    }
  }

  for (const b of tabBtns) {
    const t = await page.evaluate(el => el.textContent, b);
    if (t.includes('Observatory')) {
      await b.click();
      await new Promise(r => setTimeout(r, 800));
      await page.screenshot({ path: 'C:\\Users\\Ayush Preetham\\.gemini\\antigravity-ide\\brain\\56eafa26-32d6-46b6-9540-0d2f99261a76\\verify_enterprise_observatory.png' });
      break;
    }
  }

  await browser.close();
  console.log('Capture script finished!');
}

run().catch(console.error);
