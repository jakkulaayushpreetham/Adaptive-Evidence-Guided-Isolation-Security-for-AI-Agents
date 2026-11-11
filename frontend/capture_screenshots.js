import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const SCREENSHOT_DIR = path.resolve('screenshots');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function capture() {
  console.log('Launching browser with Edge executable...');
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // Helper to set viewport and theme
  const setup = async (width, height, theme = 'dark') => {
    await page.setViewport({ width, height });
    await page.evaluate((t) => {
      document.documentElement.setAttribute('data-theme', t);
      localStorage.setItem('aegis_theme', t);
    }, theme);
    await sleep(600);
  };

  // 1. Capture Boot Sequence (clear localStorage first)
  console.log('1. Capturing Cinematic Boot Sequence...');
  await page.goto('http://localhost:5173', { waitUntil: 'networkidle0', timeout: 30000 });
  await page.evaluate(() => localStorage.removeItem('aegis_boot_skipped'));
  await page.reload({ waitUntil: 'networkidle0' });
  await page.setViewport({ width: 1440, height: 900 });
  await sleep(1800);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'flagship_boot_sequence_1440.png') });

  // Skip boot to load main console
  await page.evaluate(() => {
    const btn = document.querySelector('.boot-skip-btn');
    if (btn) btn.click();
  });
  await sleep(2500);

  // 2. Command Center Overview (NORMAL 1440p with 3D Core, 3D Belief Space, Full-Width Time Machine)
  console.log('2. Capturing Flagship Overview in NORMAL state with 3D scenes...');
  await setup(1440, 900, 'dark');
  await sleep(1500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'flagship_overview_1440_normal.png') });

  // 3. Command Palette Modal (Ctrl+K)
  console.log('3. Capturing Universal Command Palette Modal (Ctrl+K)...');
  await page.evaluate(() => {
    const btn = document.querySelector('.cmdk-hint-btn');
    if (btn) btn.click();
  });
  await sleep(800);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'flagship_command_palette_1440.png') });
  // Close palette
  await page.evaluate(() => {
    const backdrop = document.querySelector('.command-palette-backdrop');
    if (backdrop) backdrop.click();
  });
  await sleep(600);

  // 4. Presentation Mode (125% enlarged typography with bottom storyboard caption)
  console.log('4. Capturing Viva Presentation Mode...');
  await page.evaluate(() => {
    const btn = document.querySelector('.present-btn');
    if (btn) btn.click();
  });
  await sleep(1200);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'flagship_presentation_mode_1440.png') });
  // Exit presentation mode
  await page.evaluate(() => {
    const exitBtn = document.querySelector('.pres-exit-btn');
    if (exitBtn) exitBtn.click();
  });
  await sleep(400);

  // 5. Trigger Attack in Scenario Lab
  console.log('5. Capturing Scenario Lab Threat Personas & Execution...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('.nav-item'));
    const scenBtn = btns.find((b) => b.textContent.includes('Agents') || b.textContent.includes('Scenario'));
    if (scenBtn) scenBtn.click();
  });
  await sleep(800);

  // Select Prompt injection card
  await page.evaluate(() => {
    const cards = Array.from(document.querySelectorAll('.scenario-card-item'));
    const injection = cards.find((r) => r.textContent.includes('injection') || r.textContent.includes('Injection'));
    if (injection) injection.click();
  });
  await sleep(600);

  // Step 1
  await page.evaluate(() => {
    const stepBtn = document.querySelectorAll('.timeline-actions button')[0];
    if (stepBtn) stepBtn.click();
  });
  await sleep(1000);

  // Step 2 (Violation triggers escalation)
  await page.evaluate(() => {
    const stepBtn = document.querySelectorAll('.timeline-actions button')[0];
    if (stepBtn) stepBtn.click();
  });
  await sleep(1500);

  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'flagship_scenario_attack_1440.png') });

  // 6. Return to Overview in RESTRICTED / CRITICAL state with ambient color wash & cracked lease
  console.log('6. Capturing Overview under RESTRICTED posture...');
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('.nav-item'));
    const overBtn = btns.find((b) => b.textContent.includes('Overview'));
    if (overBtn) overBtn.click();
  });
  await sleep(1200);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'flagship_overview_1440_restricted.png') });

  // 7. Trigger CRITICAL Containment Freeze Modal
  console.log('7. Capturing Zero-Trust Containment Freeze Modal...');
  await page.evaluate(() => {
    // Open command palette and force CRITICAL state
    const btn = document.querySelector('.cmdk-hint-btn');
    if (btn) btn.click();
  });
  await sleep(500);
  await page.evaluate(() => {
    const items = Array.from(document.querySelectorAll('.command-item'));
    const critItem = items.find((i) => i.textContent.includes('CRITICAL (Freeze)'));
    if (critItem) critItem.click();
  });
  await sleep(1200);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'flagship_containment_freeze_1440.png') });

  // Click initiate resume protocol
  await page.evaluate(() => {
    const btn = document.querySelector('.freeze-action-row button');
    if (btn) btn.click();
  });
  await sleep(500);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'flagship_containment_resume_dialog_1440.png') });

  // Enter reason and confirm
  await page.type('#operator-reason', 'Injected vectors cleansed. Memory dump preserved. Tokens restored.');
  await sleep(300);
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('.confirm-actions button'));
    const confirmBtn = btns.find((b) => b.textContent.includes('Confirm'));
    if (confirmBtn) confirmBtn.click();
  });
  await sleep(1200);

  // 8. Open Causal Forensic Storyboard
  console.log('8. Capturing Forensic Storyboard Drawer with Dempster-Shafer math...');
  await page.evaluate(() => {
    const row = document.querySelector('.activity-table-scroll table tbody tr');
    if (row) row.click();
  });
  await sleep(800);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'flagship_forensic_storyboard_1440.png') });

  console.log('All award-grade screenshots captured successfully!');
  await browser.close();
}

capture().catch((err) => {
  console.error('Capture script error:', err);
  process.exit(1);
});
