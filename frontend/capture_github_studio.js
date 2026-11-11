import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const SCREENSHOT_DIR = path.resolve('screenshots', 'github_studio');

if (!fs.existsSync(SCREENSHOT_DIR)) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

async function run() {
  console.log('Launching Microsoft Edge for Masterpiece Edition Verification of GitHub Studio...');
  const browser = await puppeteer.launch({
    executablePath: EDGE_PATH,
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu'],
  });

  const page = await browser.newPage();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  try {
    // 1. Navigate to frontend at 1920x1080
    console.log('Navigating to http://localhost:5173...');
    await page.goto('http://localhost:5173', { waitUntil: 'networkidle0', timeout: 30000 });
    await page.setViewport({ width: 1920, height: 1080 });
    await sleep(1000);

    // Skip boot sequence if visible
    await page.evaluate(() => {
      const skipBtn = document.querySelector('.boot-skip-btn');
      if (skipBtn) skipBtn.click();
    });
    await sleep(1500);

    // 2. Click on 'GitHub Studio' nav item
    console.log('Navigating to GitHub Studio...');
    await page.evaluate(() => {
      const navButtons = Array.from(document.querySelectorAll('.nav-item'));
      const ghBtn = navButtons.find((btn) => btn.textContent.includes('GitHub Studio'));
      if (ghBtn) ghBtn.click();
    });
    await sleep(2500);

    // 3. ACT I: PREPARATION (Initial Connected View - RULE: ZERO VERDICT BADGES)
    console.log('Capturing 01_act1_initial_no_verdicts_1920x1080.png (verifying Final Verdict Rule before execution)...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_act1_initial_no_verdicts_1920x1080.png') });

    // 4. Click 'Prepare Execution'
    console.log("Compiling Execution Plan ('Prepare Execution')...");
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const prepBtn = buttons.find((b) => b.textContent.includes('Prepare Execution'));
      if (prepBtn) prepBtn.click();
    });
    await sleep(2000);

    console.log('Capturing 02_act1_plan_compiled_1920x1080.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_act1_plan_compiled_1920x1080.png') });

    // 5. ACT II & III: Click 'Run Security Execution'
    console.log("Triggering live security execution ('Run Security Execution')...");
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const runBtn = buttons.find((b) => b.textContent.includes('Run Security Execution'));
      if (runBtn) runBtn.click();
    });

    // Wait 2.5s for mid-flight execution capture (Active highlight, no final verdict yet)
    await sleep(2500);
    console.log('Capturing 03_act2_live_execution_midflight.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_act2_live_execution_midflight.png') });

    // Wait for the full workflow to reach terminal completion (Act V: summary banner visible)
    console.log('Waiting for terminal completion (.gh-summary-banner) and staggered verdict reveal...');
    try {
      await page.waitForSelector('.gh-summary-banner', { timeout: 15000 });
      await sleep(1000); // Allow staggered animation to complete
    } catch (e) {
      console.log('Timed out waiting for banner, waiting extra 4s...');
      await sleep(4000);
    }


    // 6. ACT V: FINAL REVEAL (Summary card + Staggered file verdicts revealed + lifecycle badge)
    console.log('Capturing 04_act5_terminal_summary_and_revealed_verdicts_1920x1080.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04_act5_terminal_summary_and_revealed_verdicts_1920x1080.png') });

    // 7. Focus on Denied node to inspect 4-Tier Forensic Inspector
    console.log('Inspecting denied node in Forensic Inspector...');
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.gh-timeline-card, .gh-node-card'));
      const deniedCard = cards.find((c) => c.classList.contains('status-DENIED') || c.textContent.includes('secrets.env'));
      if (deniedCard) deniedCard.click();
    });
    await sleep(1000);
    console.log('Capturing 05_4tier_forensic_inspector_denied.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05_4tier_forensic_inspector_denied.png') });

    // 8. Focus on Completed node to inspect authorized execution details
    console.log('Inspecting completed node in Forensic Inspector...');
    await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.gh-node-card'));
      const completedCard = cards.find((c) => c.classList.contains('status-COMPLETED') && c.textContent.includes('README.md'));
      if (completedCard) completedCard.click();
    });
    await sleep(800);
    console.log('Capturing 06_4tier_forensic_inspector_completed.png...');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06_4tier_forensic_inspector_completed.png') });

    // 9. Open Security Policy Modal
    console.log('Inspecting Security Policy modal...');
    await page.evaluate(() => {
      const buttons = Array.from(document.querySelectorAll('button'));
      const policyBtn = buttons.find((b) => b.textContent.includes('Security Policy'));
      if (policyBtn) policyBtn.click();
    });
    await sleep(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '07_security_policy_modal.png') });

    // Close Modal
    await page.evaluate(() => {
      const closeBtn = document.querySelector('.gh-modal button');
      if (closeBtn) closeBtn.click();
    });
    await sleep(500);

    // 10. Multi-resolution Responsive Verification
    // 1440x900 (Standard Laptop)
    console.log('Testing 1440x900 viewport...');
    await page.setViewport({ width: 1440, height: 900 });
    await sleep(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '08_responsive_1440x900.png') });

    // 1366x768 (Common Windows Laptop)
    console.log('Testing 1366x768 viewport...');
    await page.setViewport({ width: 1366, height: 768 });
    await sleep(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09_responsive_1366x768.png') });

    // 1280x800 (Compact Laptop)
    console.log('Testing 1280x800 viewport...');
    await page.setViewport({ width: 1280, height: 800 });
    await sleep(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10_responsive_1280x800.png') });

    // 1024x768 (Tablet Landscape / Small Desktop)
    console.log('Testing 1024x768 viewport...');
    await page.setViewport({ width: 1024, height: 768 });
    await sleep(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11_responsive_1024x768.png') });

    // 768x1024 (iPad / Tablet Portrait with Drawer)
    console.log('Testing 768x1024 tablet viewport...');
    await page.setViewport({ width: 768, height: 1024 });
    await sleep(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12_responsive_768x1024_tablet.png') });

    // 390x844 (iPhone 14 Mobile with Tab Switcher)
    console.log('Testing 390x844 mobile viewport...');
    await page.setViewport({ width: 390, height: 844 });
    await sleep(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '13_responsive_390x844_mobile.png') });

    console.log('=== All 13 Masterpiece screenshots captured successfully! ===');
  } catch (err) {
    console.error('Error during capture:', err);
  } finally {
    await browser.close();
  }
}

run();
