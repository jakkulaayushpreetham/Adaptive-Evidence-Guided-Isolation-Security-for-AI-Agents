import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const SCREENSHOT_DIR = path.resolve('screenshots', 'drive_studio');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function run() {
  console.log('Launching Microsoft Edge for Google Drive Sovereign Intelligence Studio Verification...');
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  try {
    // 1. Navigate to frontend at 1920x1080
    console.log('Navigating to http://localhost:5173/#drive-studio...');
    await page.goto('http://localhost:5173/#drive-studio', { waitUntil: 'networkidle0', timeout: 30000 });
    await page.setViewport({ width: 1920, height: 1080 });
    await sleep(1500);

    // Skip boot sequence if visible
    await page.evaluate(() => {
      const skipBtn = document.querySelector('.boot-skip-btn');
      if (skipBtn) skipBtn.click();
    });
    await sleep(1500);

    // Click Google Drive nav item
    await page.evaluate(() => {
      const navButtons = Array.from(document.querySelectorAll('.nav-item'));
      const driveBtn = navButtons.find((btn) => btn.textContent.includes('Google Drive'));
      if (driveBtn) driveBtn.click();
    });
    await sleep(2000);

    // Capture 01: Initial Workspace Studio View
    console.log('Capturing 01_drive_studio_workspace_1920x1080.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_drive_studio_workspace_1920x1080.png') });

    // Open Account & Scopes Connection Modal
    console.log('Opening Connection Surface modal...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const accBtn = btns.find((b) => b.textContent.includes('Account & Scopes'));
      if (accBtn) accBtn.click();
    });
    await sleep(1500);

    console.log('Capturing 02_drive_studio_connection_modal.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_drive_studio_connection_modal.png') });

    // Close modal specifically inside drive-modal-card
    await page.evaluate(() => {
      const modal = document.querySelector('.drive-modal-card');
      if (modal) {
        const closeBtn = Array.from(modal.querySelectorAll('button')).find((b) => b.textContent.includes('Close') || b.querySelector('svg'));
        if (closeBtn) closeBtn.click();
      }
    });
    await sleep(1000);
    await page.keyboard.press('Escape');
    await sleep(500);

    // Select second document in explorer to preview
    console.log('Previewing second document (Zero_Trust_Capability_Benchmark_Results.gsheet)...');
    await page.evaluate(() => {
      const fileItems = Array.from(document.querySelectorAll('.drive-file-item'));
      if (fileItems[1]) fileItems[1].click();
    });
    await sleep(1500);

    console.log('Capturing 03_drive_studio_document_reading.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_drive_studio_document_reading.png') });

    // Click 'Authorize & Execute' to launch task
    console.log('Launching Authorize & Execute task in Drive Studio...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button'));
      const execBtn = btns.find((b) => b.textContent.includes('Authorize & Execute'));
      if (execBtn) execBtn.click();
    });
    await sleep(4000);

    console.log('Capturing 04_drive_studio_task_executing.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_drive_studio_task_executing.png') });

    // Wait for task completion
    await sleep(6500);

    console.log('Capturing 05_drive_studio_task_completed.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_drive_studio_task_completed.png') });

    // Switch to Execution Theatre view mode
    console.log('Switching to THEATRE view mode...');
    await page.evaluate(() => {
      const modeBtns = Array.from(document.querySelectorAll('.drive-mode-btn'));
      const theatreBtn = modeBtns.find((b) => b.textContent.includes('THEATRE'));
      if (theatreBtn) theatreBtn.click();
    });
    await sleep(1500);

    console.log('Capturing 06_drive_studio_theatre_mode.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06_drive_studio_theatre_mode.png') });

    // Switch to Discover view mode
    console.log('Switching to DISCOVER view mode...');
    await page.evaluate(() => {
      const modeBtns = Array.from(document.querySelectorAll('.drive-mode-btn'));
      const discoverBtn = modeBtns.find((b) => b.textContent.includes('DISCOVER'));
      if (discoverBtn) discoverBtn.click();
    });
    await sleep(1500);

    console.log('Capturing 07_drive_studio_discover_mode.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07_drive_studio_discover_mode.png') });

    // Switch to Configure view mode
    console.log('Switching to CONFIGURE view mode...');
    await page.evaluate(() => {
      const modeBtns = Array.from(document.querySelectorAll('.drive-mode-btn'));
      const confBtn = modeBtns.find((b) => b.textContent.includes('CONFIGURE'));
      if (confBtn) confBtn.click();
    });
    await sleep(1500);

    console.log('Capturing 08_drive_studio_configure_mode.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08_drive_studio_configure_mode.png') });

    // Switch back to Studio mode and then Access Matrix tab
    console.log('Switching to Access Matrix & Trust Evidence tab...');
    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('.drive-tab-btn'));
      const matrixTab = tabs.find((t) => t.textContent.includes('Access Matrix'));
      if (matrixTab) matrixTab.click();
    });
    await sleep(1500);

    console.log('Capturing 09_drive_studio_access_matrix.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09_drive_studio_access_matrix.png') });

    // Responsive Mobile Test at 390x844 (iPhone 12/13/14)
    console.log('Setting viewport to 390x844 for mobile QA...');
    await page.setViewport({ width: 390, height: 844 });
    await page.evaluate(() => {
      const tabs = Array.from(document.querySelectorAll('.drive-tab-btn'));
      if (tabs[0]) tabs[0].click();
      const modeBtns = Array.from(document.querySelectorAll('.drive-mode-btn'));
      if (modeBtns[0]) modeBtns[0].click();
    });
    await sleep(1500);

    console.log('Capturing 10_drive_studio_mobile_390x844.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10_drive_studio_mobile_390x844.png') });

    console.log('All Google Drive Studio visual verification screenshots captured successfully!');
  } catch (err) {
    console.error('Error during capture:', err);
  } finally {
    await browser.close();
  }
}

run();
