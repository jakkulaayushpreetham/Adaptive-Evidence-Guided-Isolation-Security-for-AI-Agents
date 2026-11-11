import puppeteer from 'puppeteer-core';
import fs from 'fs';
import path from 'path';

const EDGE_PATH = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const LOCAL_DIR = path.resolve('screenshots', 'sentinel_experience');
const ARTIFACT_DIR = 'C:\\Users\\Ayush Preetham\\.gemini\\antigravity-ide\\brain\\36d01cc9-4bf5-48fc-b623-3c935e51b523';

if (!fs.existsSync(LOCAL_DIR)) {
  fs.mkdirSync(LOCAL_DIR, { recursive: true });
}

async function runVerification() {
  console.log('>>> Launching Edge for Sentinel Experience In-Depth Verification...');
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
    console.log(`[Screenshot Saved] -> ${filename}`);
  };

  const results = {
    checks: [],
    errors: [],
  };

  try {
    // 1. Desktop Viewport 1920x1080
    await page.setViewport({ width: 1920, height: 1080 });
    console.log('Navigating to http://localhost:5173/#incidents...');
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

    // Verify floating Sentinel launcher
    const launcherFound = await page.evaluate(() => {
      const el = document.querySelector('.sentinel-floating-launcher');
      return !!el && window.getComputedStyle(el).display !== 'none';
    });
    results.checks.push({ name: 'Floating Launcher Present', passed: launcherFound });
    console.log(`- Floating launcher present: ${launcherFound}`);

    await saveScreenshot('01_incidents_page_with_sentinel_launcher_1920x1080.png');

    // 2. Click Launcher to open Sentinel Drawer
    console.log('Clicking Sentinel Launcher to open vertical drawer...');
    await page.click('.sentinel-floating-launcher');
    await sleep(800);

    const drawerOpen = await page.evaluate(() => {
      const drawer = document.querySelector('.sentinel-drawer.is-open');
      const title = document.querySelector('.sentinel-brand-title');
      const sub = document.querySelector('.sentinel-brand-subtitle');
      const runSelect = document.querySelector('#sentinel-run-selector');
      return {
        isOpen: !!drawer,
        title: title ? title.textContent.trim() : null,
        subtitle: sub ? sub.textContent.trim() : null,
        selectedRun: runSelect ? runSelect.value : null,
      };
    });
    results.checks.push({ name: 'Drawer Opens Smoothly', passed: drawerOpen.isOpen, details: drawerOpen });
    console.log('- Drawer open state:', drawerOpen);

    // Select the rich forensic run with recorded denials (RUN-20261012_203924) if present
    console.log('Selecting historical run with denials for forensic analysis...');
    await page.evaluate(() => {
      const select = document.querySelector('#sentinel-run-selector');
      if (select) {
        const option = Array.from(select.options).find(o => o.value.includes('203924'));
        if (option) {
          select.value = option.value;
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
      }
    });
    await sleep(1000);

    await saveScreenshot('02_sentinel_drawer_open_welcome_1920x1080.png');

    // 3. Click first recommendation prompt: "Why was the latest operation denied?"
    console.log('Clicking recommendation: "Why was the latest operation denied?"...');
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('.sentinel-welcome-prompt-btn'));
      const denialBtn = btns.find(b => b.textContent.includes('denied'));
      if (denialBtn) denialBtn.click();
    });

    // Wait for response to render
    console.log('Waiting for Sentinel response to prompt #1...');
    await sleep(4000);

    // Inspect rendered typography and response content
    const response1 = await page.evaluate(() => {
      const contentEl = document.querySelector('.sentinel-editorial-content');
      const p = contentEl ? contentEl.querySelector('p') : null;
      const citation = document.querySelector('.sentinel-citation-pill');
      if (!contentEl) return null;

      const pStyle = p ? window.getComputedStyle(p) : window.getComputedStyle(contentEl);

      return {
        fontFamily: pStyle.fontFamily,
        fontSize: pStyle.fontSize,
        lineHeight: pStyle.lineHeight,
        hasCitation: !!citation,
        citationCount: document.querySelectorAll('.sentinel-citation-pill').length,
        textSnippet: contentEl.textContent.slice(0, 350),
      };
    });
    console.log('- Response #1 Typography & Formatting:', response1);

    const isTimesNewRoman = response1 && response1.fontFamily.toLowerCase().includes('times');
    results.checks.push({
      name: 'Assistant Response Uses Times New Roman',
      passed: !!isTimesNewRoman,
      fontFamily: response1?.fontFamily,
      fontSize: response1?.fontSize,
    });

    await saveScreenshot('03_sentinel_denial_analysis_times_new_roman.png');

    // 4. Test Second Question via Composer: "Did the external API receive the request?"
    console.log('Typing second question into message composer via real keystrokes...');
    await page.click('#sentinel-composer-textarea');
    await page.type('#sentinel-composer-textarea', 'Did the external API receive the request?', { delay: 20 });
    await sleep(300);

    console.log('Clicking send button...');
    await page.click('#sentinel-send-btn');
    await sleep(4000);

    const response2 = await page.evaluate(() => {
      const assistantMsgs = Array.from(document.querySelectorAll('.sentinel-message-card.is-assistant .sentinel-editorial-content'));
      if (assistantMsgs.length < 2) return null;
      const last = assistantMsgs[assistantMsgs.length - 1];
      return {
        count: assistantMsgs.length,
        textSnippet: last.textContent.slice(0, 350),
      };
    });
    console.log('- Response #2 Details:', response2);

    const distinct1and2 = response1 && response2 && (response1.textSnippet !== response2.textSnippet);
    results.checks.push({
      name: 'Repeated-Answer Bug Resolved (Question 1 vs Question 2 Distinct)',
      passed: !!distinct1and2,
      response1Snippet: response1?.textSnippet?.slice(0, 70),
      response2Snippet: response2?.textSnippet?.slice(0, 70),
    });

    // 5. Test Third Question via follow-up suggestion: "Which capability was revoked?"
    console.log('Clicking follow-up suggestion: "Which capability was revoked?"...');
    await page.evaluate(() => {
      const pills = Array.from(document.querySelectorAll('.sentinel-suggestion-chip'));
      const revokePill = pills.find(p => p.textContent.includes('revoked'));
      if (revokePill) revokePill.click();
    });
    await sleep(4000);

    const response3 = await page.evaluate(() => {
      const assistantMsgs = Array.from(document.querySelectorAll('.sentinel-message-card.is-assistant .sentinel-editorial-content'));
      if (assistantMsgs.length < 3) return null;
      const last = assistantMsgs[assistantMsgs.length - 1];
      return {
        count: assistantMsgs.length,
        textSnippet: last.textContent.slice(0, 350),
      };
    });
    console.log('- Response #3 Details:', response3);

    const distinct2and3 = response2 && response3 && (response2.textSnippet !== response3.textSnippet);
    results.checks.push({
      name: 'Follow-Up Context Works (Question 2 vs Question 3 Distinct)',
      passed: !!distinct2and3,
      response3Snippet: response3?.textSnippet?.slice(0, 70),
    });

    await saveScreenshot('04_sentinel_three_distinct_answers_conversation.png');

    // 6. Test Evidence Citation Click
    console.log('Testing Evidence Citation click...');
    const citationResult = await page.evaluate(() => {
      const pill = document.querySelector('.sentinel-citation-pill');
      if (!pill) return { found: false };
      const text = pill.textContent.trim();
      pill.click();
      return { found: true, text };
    });
    console.log('- Clicked Citation Pill:', citationResult);
    await sleep(1000);

    const chatState = await page.evaluate(() => {
      const msgs = document.querySelectorAll('.sentinel-message-card');
      return {
        messageCount: msgs.length,
        isPreserved: msgs.length >= 3,
      };
    });
    results.checks.push({
      name: 'Citation Click Preserves Conversation',
      passed: chatState.isPreserved,
      details: chatState,
    });
    console.log('- Conversation Preserved After Citation Click:', chatState);

    // 7. Responsive Viewport Tests
    // A. 1440x900
    await page.setViewport({ width: 1440, height: 900 });
    await sleep(500);
    await saveScreenshot('05_sentinel_viewport_1440x900.png');

    // B. 1024x768
    await page.setViewport({ width: 1024, height: 768 });
    await sleep(500);
    await saveScreenshot('06_sentinel_viewport_1024x768.png');

    // C. 768x1024 (Tablet Portrait)
    await page.setViewport({ width: 768, height: 1024 });
    await sleep(500);
    await saveScreenshot('07_sentinel_viewport_768x1024_tablet.png');

    // D. 390x844 (Mobile Phone)
    await page.setViewport({ width: 390, height: 844 });
    await sleep(800);
    const mobileDrawer = await page.evaluate(() => {
      const drawer = document.querySelector('.sentinel-drawer.is-open');
      if (!drawer) return null;
      const style = window.getComputedStyle(drawer);
      return {
        width: style.width,
        maxWidth: style.maxWidth,
      };
    });
    console.log('- Mobile drawer computed style:', mobileDrawer);
    results.checks.push({
      name: 'Mobile Full-Width Responsive Drawer',
      passed: mobileDrawer?.width === '390px' || mobileDrawer?.maxWidth === '100vw' || mobileDrawer?.width === '100%',
      details: mobileDrawer,
    });

    await saveScreenshot('08_sentinel_viewport_390x844_mobile.png');

    console.log('\n================ COMPLETE VERIFICATION SUMMARY ================');
    console.log(JSON.stringify(results, null, 2));
    console.log('=================================================================\n');

  } catch (err) {
    console.error('Verification failed with error:', err);
    results.errors.push(err.message);
  } finally {
    await browser.close();
    fs.writeFileSync(
      path.join(ARTIFACT_DIR, 'sentinel_verification_results.json'),
      JSON.stringify(results, null, 2)
    );
  }
}

runVerification();
