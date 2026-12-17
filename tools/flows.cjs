// Checks the title screen, save and continue, restart, ending, collection and reset flows. Usage: node tools/flows.cjs [url]
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }); const p = await ctx.newPage();
  const errs = []; p.on('console', (m) => m.type() === 'error' && errs.push(m.text())); p.on('pageerror', (e) => errs.push(e.message));
  const R = (k, ok, d = '') => console.log((ok ? 'PASS ' : 'FAIL ') + k + (d ? ' ' + d : ''));
  await p.goto((process.argv[2] || 'http://127.0.0.1:4173/')); await p.waitForTimeout(1500); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(2000);
  R('title shows Play, no Continue', await p.locator('.menu .btn.primary').textContent() === 'Play');
  R('title shows 12 endings and 15 minutes', (await p.locator('.chips').textContent()).includes('12 endings') && (await p.locator('.chips').textContent()).includes('About 15 minutes'));
  await p.click('.sound-toggle'); const sOff = await p.evaluate(() => JSON.parse(localStorage.getItem('os95.settings')).sound); await p.click('.sound-toggle');
  R('sound toggle saves', sOff === false && await p.evaluate(() => JSON.parse(localStorage.getItem('os95.settings')).sound) === true);
  await p.click('text=How to play'); await p.waitForTimeout(400); R('how to play opens', (await p.locator('.screen').first().textContent()).includes('Got it')); await p.click('text=Got it'); await p.waitForTimeout(400);
  await p.click('text=Endings 0 of 12'); await p.waitForTimeout(400); R('collection opens', (await p.locator('.screen h2').first().textContent()).includes('Endings: 0 of 12')); await p.click('text=Back'); await p.waitForTimeout(400);
  await p.click('.menu .btn.primary'); await p.fill('#pname', 'Tester'); await p.click('text=Clock in'); await p.waitForTimeout(2500);
  await p.evaluate(() => { void window.__app.debugStart('finance'); }); await p.waitForTimeout(3000);
  const saved = await p.evaluate(() => JSON.parse(localStorage.getItem('os95.save') || 'null'));
  R('save written', saved && saved.chapter === 'finance', saved && saved.chapter);
  await p.reload(); await p.waitForTimeout(2500);
  const cont = await p.locator('.menu .btn.primary').textContent();
  R('Continue shows name, time, chapter', /Continue/.test(cont) && /Tester/.test(cont) && /Finance/.test(cont), JSON.stringify(cont));
  await p.click('.menu .btn.primary'); await p.waitForTimeout(2500);
  R('continue restores chapter', await p.evaluate(() => window.__app.state.chapter) === 'finance');
  // close any dialogue
  for (let i = 0; i < 10 && await p.evaluate(() => window.__app.dialogue.isOpen); i++) { await p.keyboard.press('e'); await p.waitForTimeout(250); }
  await p.keyboard.press('Escape'); await p.waitForTimeout(500);
  await p.click('text=Restart the day'); await p.waitForTimeout(300);
  const confirm = p.locator('.screen .btn', { hasText: /Yes|Restart/ }).last(); await confirm.click(); await p.waitForTimeout(2500);
  R('restart the day goes back to Clock In', await p.evaluate(() => window.__app.state.chapter) === 'clockin');
  // Ending, collection and reset: finish a day straight from Clock Out.
  await p.evaluate(() => { void window.__app.debugStart('clockout', { stats: { performance: 75, reputation: 65, energy: 80 }, flags: { emergencyResolved: true } }); });
  await p.waitForTimeout(2500);
  for (let i = 0; i < 80; i++) {
    const st = await p.evaluate(() => ({ d: window.__app.dialogue.isOpen, c: document.querySelectorAll('.choices .choice').length, end: !!document.querySelector('.ending'), sum: !!document.querySelector('.summary') }));
    if (st.end) break;
    if (st.sum) { await p.click('text=See your ending'); await p.waitForTimeout(800); continue; }
    if (st.d && st.c) { await p.keyboard.press('1'); }
    else if (st.d) await p.keyboard.press('e');
    else { const tgt = await p.evaluate(() => window.__app.state.currentTask?.target); if (tgt) await p.evaluate((t) => { window.__app.scene.walkToAndUse(t); }, tgt); await p.waitForTimeout(1500); }
    await p.waitForTimeout(300);
  }
  const title = await p.locator('.ending h2').textContent().catch(() => null);
  R('ending screen shown', !!title, title);
  R('next-try hint shown', (await p.locator('.next-try').textContent().catch(() => '')).includes('still locked'));
  R('ending recorded', await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('os95.endings') || '{}')).length) === 1);
  R('save cleared after ending', await p.evaluate(() => localStorage.getItem('os95.save')) === null);
  await p.click('text=Main menu'); await p.waitForTimeout(1500);
  R('menu shows 1 of 12', (await p.locator('.menu').textContent()).includes('Endings 1 of 12'));
  await p.click('text=Settings'); await p.waitForTimeout(300);
  await p.click('text=Reset (1 found)'); await p.click('text=Tap again to confirm'); await p.waitForTimeout(200);
  R('reset endings', await p.evaluate(() => localStorage.getItem('os95.endings')) === null);
  await p.click('text=Done'); await p.waitForTimeout(800);
  R('menu shows 0 of 12 after reset', (await p.locator('.menu').textContent()).includes('Endings 0 of 12'));
  await b.close();
  console.log('ERRORS', errs.length ? errs : 'none');
})();
