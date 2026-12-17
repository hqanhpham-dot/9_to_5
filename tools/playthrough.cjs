/**
 * Automated playthrough bot. Plays a whole day through the real UI
 * (keyboard presses and clicks), using a small debug hook only to walk to targets.
 * Usage: node tools/playthrough.cjs <strategy> [url] [w] [h]
 * strategies: good, boundaries, overtime, lazy, chaos, napper, villain, circleback, startup, resign, ceo, intern, mobile
 */
const { chromium, devices } = require('playwright');
const fs = require('fs');

const strategy = process.argv[2] || 'good';
const url = process.argv[3] || 'http://127.0.0.1:5173/';
const W = +(process.argv[4] || 1280), H = +(process.argv[5] || 800);
const out = `shots/${strategy}${process.env.MOVE ? '-' + process.env.MOVE : ''}${process.argv[4] ? '-' + process.argv[4] : ''}${process.env.TAG ? '-' + process.env.TAG : ''}`;
fs.mkdirSync(out, { recursive: true });

const INBOX = { 'URGENT: Lunch location changed!!': 3, '(no subject)': 1, 'RE: RE: RE: RE: Thanks': 3, 'Your password expires in 5 minutes!!!': 4, 'Need the March approval by 10 AM': 1, 'Mandatory 3-hour quick sync': 2, 'FREE coffee voucher, click here!': 4, 'Quick question': 2, 'Invoice attached': 4, 'Contract signed, countersign by noon': 1, 'Newsletter: Meet our new printer!': 3, 'Q3 strategy deck (draft 9)': 2 };
const INVOICE = { 'INV-301': 1, 'INV-288': 2, 'INV-305': 3, 'INV-???': 4, "Luigi's Lunch": 5, 'INV-312': 1, 'INV-9999': 5 };

// Dialogue choice policy per strategy: match on choice text, else default index.
// Each strategy is a kind of player: what they pick in conversations, how well they play the
// mini-games, and what they do at lunch. Choices are matched by regex against the visible labels;
// the first matching choice (in screen order) is picked, otherwise the first choice.
const re = (parts) => new RegExp(parts.join('|'));
// A careful, kind worker. Used as the base for most strategies.
const CAREFUL = ['Excited', 'On it', 'Thanks, Theo', 'Help Theo', 'duplicates first', 'Which three', 'Open every panel', 'sandwich', 'My lips', 'Water Greg',
  'Read it first', 'Help him check', 'Okay. Breathe', 'Short and honest', 'Read the manual', 'Keep it short', 'Ask:', 'follow up', 'Show him', '"I\'ll do better', 'That was me',
  'Close the lid', 'Respect the chair', '"Paperclips', 'Gambling at work'];
const LEAVE = 'heading out at five';
const DEDICATED = ["I'm in", 'Start working again early', "Sure, I'll do both", 'Accept', 'Join in'];
const GOOD_PLAY = { inbox: 'good', invoice: 'good', recon: 'good', deck: 'good' };
const GOOD_LUNCH = ['fridge', 'npc:mei', 'npc:rosa', 'npc:sunny', 'theo_plant', 'suggestion_box', 'noticeboard', 'counter'];
const S = {
  // High performer who takes on the extra work and still leaves at five.
  good: { prefs: re([...CAREFUL, ...DEDICATED, LEAVE]), ...GOOD_PLAY, lunch: [...GOOD_LUNCH, 'player_desk'] },
  // Good work plus deliberate "no"s: pushes back on Derek, keeps lunch, declines the pointless invite.
  boundaries: { prefs: re([...CAREFUL, 'catch the next', 'I can, if', 'Decline politely', 'Not yet', 'in the middle of something', LEAVE]), ...GOOD_PLAY, lunch: [...GOOD_LUNCH, 'player_desk'] },
  // Says yes to everything and stays late.
  overtime: { prefs: re([...CAREFUL, ...DEDICATED, "Sure\\. I'll stay"]), ...GOOD_PLAY, lunch: [...GOOD_LUNCH, 'player_desk'] },
  lazy: { prefs: re(['Nervous', 'What noise', 'Not now', 'Honestly\\?', 'Could this meeting', 'Ask Theo', 'Power nap', 'Skip lunch', 'Walk away', 'catch the next', 'Hand it back', 'Welcome to', "Sure, I'll do both", 'Accept', 'Light drizzle', "What's a yogurt", 'Pick 7', LEAVE]),
    inbox: 'lazy', invoice: 'bad', recon: 'bad', deck: 'bad', lunch: ['couch', 'npc:theo', 'noticeboard'] },
  chaos: { prefs: re(['Is there coffee', 'circle back', 'Per my last', 'synergies', 'Hit it', "Derek's yogurt", 'telling Theo', 'Reply-all', 'Tell Derek', 'Sit in it', 'Spin around', 'Take it', 'Sign it without', 'Full thunderstorm', 'Rosa started', 'Turn around', 'Pick 13', 'Unplug', 'Strategic', '47', 'Forty-two', 'I quit', 'Tentative', '"I was hoping', '"All true']),
    inbox: 'chaos', invoice: 'bad', recon: 'bad', deck: 'chaos', lunch: ['npc:rosa', 'fridge', 'boss_chair', 'noticeboard', 'counter', 'counter', 'counter', 'counter', 'counter', 'safe'] },
  // Naps at lunch, twice.
  napper: { prefs: re([...CAREFUL, 'Power nap', ...DEDICATED, LEAVE]), ...GOOD_PLAY, lunch: ['couch', 'couch', 'couch', 'fridge'] },
  // Honest with money, terrible to people: gossip, yogurt, blame Theo, reply-all.
  villain: { prefs: re(['telling Theo', "Derek's yogurt", 'Theo had a yogurt', 'Tell Derek it was Theo', 'Rosa started', 'Full thunderstorm', 'Turn around', 'Sit in it', 'Spin around', '"All true', 'Not now', ...CAREFUL.filter((x) => !/My lips|That was me|Okay. Breathe|I'll do better|Respect the chair/.test(x)), LEAVE]),
    inbox: 'replyall', invoice: 'good', recon: 'good', deck: 'good', lunch: ['npc:rosa', 'fridge', 'boss_chair', 'npc:theo', 'noticeboard'] },
  // Speaks fluent buzzword, out loud and on the slides, but never touches the money.
  circleback: { prefs: re(['circle back', 'synergies', 'Absolutely. Strategic', '"Synergy', 'Sit in it', "Let's align", 'Tentative', 'Strategy is everywhere', 'Add 44 slides', 'Add the word "Strategic"', '"Per my last email."$',
    ...CAREFUL.filter((x) => !/follow up|Ask:|Keep it short|Respect the chair|"Paperclips|Which three|On it/.test(x)), LEAVE]),
    ...GOOD_PLAY, lunch: [...GOOD_LUNCH.slice(0, 3), 'boss_chair', 'noticeboard'] },
  // Buys ticket 13 and cashes out.
  startup: { prefs: re([...CAREFUL.filter((x) => x !== 'Gambling at work'), 'Pick 13', 'I just won', ...DEDICATED]), ...GOOD_PLAY, lunch: GOOD_LUNCH },
  resign: { prefs: re([...CAREFUL, ...DEDICATED, 'I quit']), ...GOOD_PLAY, lunch: GOOD_LUNCH },
  // Charms Ms. Whitlock: "Paperclips", sits in Derek's chair, gives a clear presentation.
  ceo: { prefs: re([...CAREFUL.filter((x) => x !== 'Respect the chair'), 'Sit in it', 'Spin around', '"All true', ...DEDICATED, LEAVE]), ...GOOD_PLAY, lunch: ['fridge', 'boss_chair', 'npc:mei', 'npc:sunny', 'noticeboard'] },
  // Fine. Just fine. Decent choices, mediocre mini-games.
  intern: { prefs: re(['Nervous', 'Thanks, Theo', 'On it', 'Ask Theo', 'sandwich', 'Leave Greg', "Leave it", 'Welcome to', 'Hand it back', 'Accept', "I'll catch the next", 'Gambling at work', 'Give it a pep talk', 'Respect the chair', 'Tentative', 'Light drizzle', 'Keep it short', LEAVE]),
    inbox: 'lazy', invoice: 'good', recon: 'bad', deck: 'bad', lunch: ['fridge', 'npc:theo', 'noticeboard'] },
};
S.mobile = S.good;
const P = S[strategy];
if (!P) { console.error('Unknown strategy ' + strategy + '. Use one of: ' + Object.keys(S).join(', ')); process.exit(2); }
const PREFS = Object.fromEntries(Object.entries(S).map(([k, v]) => [k, [v.prefs]]));

(async () => {
  const browser = await chromium.launch();
  const ctxOpts = strategy === 'mobile' ? { ...devices['iPhone 13'] } : { viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1) };
  const context = await browser.newContext(ctxOpts);
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  const log = [];
  fs.writeFileSync(`${out}/live.txt`, '');
  const _push = log.push.bind(log);
  log.push = (...a) => { fs.appendFileSync(`${out}/live.txt`, a.join('\n') + '\n'); return _push(...a); };
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  await page.goto(url);
  await page.waitForTimeout(1500);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(1500);
  const tap = async (sel) => { const el = page.locator(sel).first(); try { if (strategy === 'mobile') await el.tap(); else await el.click(); } catch (e) { log.push('  tap failed: ' + sel); } };
  await tap('.menu .btn.primary');
  await page.fill('#pname', 'Nhim');
  await tap('text=Clock in');
  // MOVE=teleport (fast, default) | keys (arrow keys only) | mouse (clicks only). TIME=clock multiplier.
  const MOVE = process.env.MOVE || 'teleport';
  const CLICKY = strategy === 'mobile' || MOVE === 'mouse';
  const TIME = +(process.env.TIME || (MOVE === 'teleport' ? 12 : 1));
  await page.evaluate((t) => { window.__timeScale = t; }, TIME);
  if (process.env.START) { await page.waitForTimeout(1200); page.evaluate((c) => window.__app.debugStart(c, { flags: { emergencyResolved: true } }), process.env.START).catch(() => {}); await page.waitForTimeout(2500); }

  const shotAt = new Set();
  let lastChapter = '';
  let steps = 0;
  let stuck = 0;
  let chapterSteps = 0;
  let lastSig = '';
  const t0 = Date.now();
  const lunchPlan = P.lunch;
  let lunchIdx = 0;
  let lunchRetry = 0;
  let searchIdx = 0;
  const searchOrder = ['npc:rosa', 'fridge', 'bookshelf', 'couch', 'filing', 'printer'];

  while (steps++ < 2500) {
    const st = await page.evaluate(() => {
      const a = window.__app;
      const s = a.state;
      const q = (x) => document.querySelector(x);
      return {
        chapter: s ? s.data.chapter : null,
        minutes: s ? s.data.minutes : 0,
        stats: s ? s.data.stats : null,
        target: s && s.currentTask ? s.currentTask.target || null : null,
        task: s && s.currentTask ? s.currentTask.label : null,
        dialogue: a.dialogue.isOpen,
        choices: [...document.querySelectorAll('.choices .choice')].map((b) => b.textContent),
        mg: q('.mg') ? q('.mg-bar .title').textContent : null,
        screen: q('.summary') ? 'summary' : q('.ending') ? 'ending' : q('.banner') ? 'banner' : null,
        busy: a.busy,
        overlay: a.overlay,
        playing: a.playing,
        pos: [a.scene.player.x | 0, a.scene.player.y | 0],
        acc: a.acc,
        screens: [...document.querySelectorAll('#ui .screen')].map((e) => e.className).join('|'),
        emergency: s ? s.data.flags.emergency : null,
        flags: s ? s.data.flags : {},
      };
    });
    if (st.chapter && st.chapter !== lastChapter) {
      lastChapter = st.chapter;
      chapterSteps = 0;
      log.push(`-- chapter ${st.chapter} at ${st.minutes} stats ${JSON.stringify(st.stats)} t=${((Date.now() - t0) / 1000).toFixed(0)}s`);
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${out}/ch-${st.chapter}.png` });
    }
    if (process.env.ROTATE && steps % 40 === 0) {
      // Flip between portrait and landscape mid-play (device emulation), like turning a phone.
      const vp = page.viewportSize();
      await page.setViewportSize({ width: vp.height, height: vp.width });
      log.push(`  rotate to ${vp.height}x${vp.width} at ${st.chapter} ${st.minutes}`);
      await page.waitForTimeout(400);
    }
    const sig = JSON.stringify([st.chapter, st.minutes, st.dialogue, st.choices, st.mg, st.screen, st.task]);
    if (sig === lastSig) stuck++; else stuck = 0;
    lastSig = sig;
    if (stuck > 60) { log.push('STUCK: ' + sig + ' overlay=' + st.overlay + ' playing=' + st.playing + ' pos=' + st.pos + ' acc=' + st.acc + ' tgt=' + st.target + ' screens=' + st.screens); await page.screenshot({ path: `${out}/stuck.png` });
      const diag = async () => page.evaluate(() => { const a = window.__app; const g = a.scene.game; return { frame: g.loop.frame, active: a.scene.sys.isActive(), paused: a.scene.sys.isPaused(), sleeping: a.scene.sys.isSleeping(), attract: a.scene.attract, tvx: a.touch.vx, tvy: a.touch.vy, locked: a.scene.bridge.locked(), hidden: document.hidden, cam: a.scene.cameras.main._follow ? [a.scene.cameras.main._follow.x|0, a.scene.cameras.main._follow.y|0] : null, now: a.scene.time.now|0 }; });
      log.push('DIAG1 ' + JSON.stringify(await diag())); await page.waitForTimeout(1500); log.push('DIAG2 ' + JSON.stringify(await diag()));
      break; }
    chapterSteps++;
    if (chapterSteps > (MOVE === 'teleport' ? 500 : 3000)) { log.push('STUCK IN CHAPTER: ' + sig); await page.screenshot({ path: `${out}/stuck.png` }); break; }

    if (st.screen === 'summary') {
      await page.screenshot({ path: `${out}/summary.png` });
      await tap('text=See your ending');
      await page.waitForTimeout(800);
      continue;
    }
    if (st.screen === 'ending') {
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${out}/ending.png`, fullPage: false });
      const title = await page.textContent('.ending h2');
      log.push(`ENDING: ${title}`);
      log.push(`final stats ${JSON.stringify(st.stats)} flags ${JSON.stringify(st.flags)}`);
      break;
    }
    if (st.screen === 'banner') { await page.waitForTimeout(400); continue; }

    if (st.mg) {
      const phase = await page.evaluate(() => ({
        intro: !!document.querySelector('.mg-intro .kicker'),
        result: !!document.querySelector('.mg-result'),
      }));
      if (phase.result) {
        if (!shotAt.has(st.mg + 'r')) { shotAt.add(st.mg + 'r'); await page.screenshot({ path: `${out}/mg-${st.mg.split(':')[0].replace(/\s/g, '')}-result.png` }); }
        await tap('.mg-result .btn');
        await page.waitForTimeout(500);
        continue;
      }
      if (phase.intro) {
        if (!shotAt.has(st.mg)) { shotAt.add(st.mg); await page.screenshot({ path: `${out}/mg-${st.mg.split(':')[0].replace(/\s/g, '')}-intro.png` }); }
        await tap('.mg-intro .btn.primary');
        await page.waitForTimeout(400);
        continue;
      }
      if (st.mg.startsWith('Outlook')) {
        const subj = await page.textContent('.email .subj').catch(() => null);
        if (!shotAt.has('inboxplay')) { shotAt.add('inboxplay'); await page.screenshot({ path: `${out}/mg-inbox-play.png` }); }
        if (subj) {
          if ((P.inbox === 'chaos' || P.inbox === 'replyall') && subj.includes('Thanks')) { const b = page.locator('text=Reply All').first(); if (await b.count()) await tap('text=Reply All'); }
          if (P.inbox === 'chaos' && subj.includes('password')) { const b = page.locator('text=Keep my account').first(); if (await b.count()) await tap('text=Keep my account'); }
          let k = INBOX[subj] || 3;
          if (P.inbox === 'lazy') k = 3;
          if (P.inbox === 'chaos' && Math.random() < 0.4) k = 1 + Math.floor(Math.random() * 4);
          if (CLICKY) { await tap(`.bin:nth-child(${k})`); } else await page.keyboard.press(String(k));
        }
        await page.waitForTimeout(250);
        continue;
      }
      if (st.mg.startsWith('Invoice')) {
        if (!shotAt.has('invplay')) { shotAt.add('invplay'); await page.screenshot({ path: `${out}/mg-invoice-play.png` }); }
        const t = await page.evaluate(() => { const d = document.querySelector('.doc[data-kind="inv"] h4'); return d ? d.firstChild.textContent : null; });
        let k = INVOICE[t] || 1;
        if (P.invoice === 'bad') k = 1;
        if (CLICKY) await tap(`.stamps .stamp:nth-of-type(${k})`); else await page.keyboard.press(String(k));
        await page.waitForTimeout(2300);
        continue;
      }
      if (st.mg.startsWith('Bank')) {
        if (!shotAt.has('reconplay')) { shotAt.add('reconplay'); await page.screenshot({ path: `${out}/mg-recon-play.png` }); }
        const plan = P.recon === 'good'
          ? [['COMFY SEATS CO', 'Office chairs'], ['CAFE ROYALE', 'ergonomic coffee'], ['BAGEL BROS', 'Team breakfast'], ['BAGEL BROS'], ['NORTHWIND LTD'], ['Northwind payment'], ['HELP'], ['Toner']]
          : [['COMFY SEATS CO', 'Office chairs'], ['NORTHWIND LTD', 'Northwind payment'], ['HELP']];
        for (const p of plan) {
          await tap(`.txrow:not([disabled]):has-text("${p[0]}")`);
          await page.waitForTimeout(150);
          if (p[1]) await tap(`.txrow:not([disabled]):has-text("${p[1]}")`);
          else await tap('text=Flag selected line');
          await page.waitForTimeout(350);
        }
        if (await page.locator('.recon-actions .btn.primary').count()) await tap('.recon-actions .btn.primary');
        await page.waitForTimeout(800);
        continue;
      }
      if (st.mg.startsWith('Presentation')) {
        const stepTxt = await page.textContent('.mg-bar .meta');
        if (!shotAt.has(stepTxt)) { shotAt.add(stepTxt); await page.screenshot({ path: `${out}/mg-pres-${stepTxt.replace(/[^0-9a-z]/gi, '')}.png` }); }
        if (stepTxt.includes('Step 1')) {
          const wants = P.deck === 'good' ? ['Invoices checked', 'Bank lines', 'Errors caught'] : ['Coffees', 'Team vibes', 'Emails sorted'];
          for (const w of wants) await tap(`.pick:has-text("${w}")`);
          await tap('text=Next: charts');
        } else if (stepTxt.includes('Step 2')) {
          for (let i = 0; i < 3; i++) {
            await tap(`.thumb >> nth=${i}`);
            await tap(P.deck === 'chaos' ? '.pick:has-text("3D exploding pie")' : '.pick:has-text("One big number")');
            await page.waitForTimeout(450);
          }
          await tap('text=Next: order');
        } else if (stepTxt.includes('Step 3')) {
          if (P.deck === 'good') {
            // Move "Questions?" (first) to the bottom and the title (last) to the top.
            await tap('.thumb >> nth=0');
            for (let i = 0; i < 4; i++) await tap('text=Move down');
            await tap('.thumb >> nth=3');
            for (let i = 0; i < 3; i++) await tap('text=Move up');
          }
          await tap('text=Present it');
        } else {
          const live = await page.evaluate(() => ({ cable: !!document.querySelector('.live .btn.yellow'), n: document.querySelectorAll('.live .choice').length }));
          if (live.cable) { for (let i = 0; i < 6; i++) { const c = page.locator('.live .btn.yellow'); if (await c.count()) await c.click().catch(() => {}); await page.waitForTimeout(60); } }
          else if (live.n) {
            const texts = await page.$$eval('.live .choice', (bs) => bs.map((b) => b.textContent));
            const re = PREFS[strategy] ? PREFS[strategy][0] : null;
            let idx = 0;
            const pref = (PREFS[strategy] || PREFS.good)[0];
            idx = Math.max(0, texts.findIndex((t) => pref.test(t)));
            await tap(`.live .choice >> nth=${idx}`);
          }
        }
        await page.waitForTimeout(500);
        continue;
      }
    }

    if (st.dialogue) {
      if (st.choices.length) {
        const pref = (PREFS[strategy] || PREFS.good)[0];
        let idx = st.choices.findIndex((t) => pref.test(t));
        if (idx < 0) idx = 0;
        log.push(`  [${st.chapter} ${st.minutes}] choose "${st.choices[idx].slice(1, 70)}"`);
        if (CLICKY) await tap(`.choices .choice >> nth=${idx}`); else await page.keyboard.press(String(idx + 1));
      } else {
        if (CLICKY) await (strategy === 'mobile' ? page.locator('.dialogue').first().tap({ position: { x: 24, y: 18 } }) : page.locator('.dialogue').first().click({ position: { x: 24, y: 18 } })).catch(() => log.push('  tap failed: dialogue corner')); else await page.keyboard.press('e');
      }
      await page.waitForTimeout(140);
      continue;
    }
    if (st.busy) { await page.waitForTimeout(200); continue; }

    // Free roam: decide where to go.
    let target = st.target;
    if (st.chapter === 'lunch') {
      if (lunchIdx < lunchPlan.length) target = lunchPlan[lunchIdx++];
      else { await page.waitForTimeout(300); continue; } // wait for lunch to end
    }
    if (st.chapter === 'emergency' && st.emergency === 'missing_invoice' && !st.flags.emergencyResolved) {
      target = searchOrder[Math.min(searchIdx++, searchOrder.length - 1)];
    }
    if (!target) { await page.waitForTimeout(300); continue; }
    let ok = false, label = null;
    const promptNow = () => page.evaluate(() => document.querySelector('.prompt:not(.hidden)')?.textContent || null);
    const interrupted = () => page.evaluate(() => window.__app.dialogue.isOpen || window.__app.busy > 0 || !!document.querySelector('.mg, .screen'));
    const pos = () => page.evaluate(() => [window.__app.scene.player.x, window.__app.scene.player.y]);
    if (MOVE === 'keys') {
      const pts = await page.evaluate((t) => window.__app.scene.pathTo(t), target);
      ok = !!pts;
      for (const p of pts || []) {
        let best = 1e9, still = 0;
        for (let k = 0; k < 120; k++) {
          if (await interrupted()) break;
          const [x, y] = await pos();
          const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy);
          if (d < 10) break;
          if (d < best - 2) { best = d; still = 0; } else if (++still > 12) break;
          const keys = [];
          if (dx > 5) keys.push('ArrowRight'); else if (dx < -5) keys.push('ArrowLeft');
          if (dy > 5) keys.push('ArrowDown'); else if (dy < -5) keys.push('ArrowUp');
          for (const kk of keys) await page.keyboard.down(kk);
          await page.waitForTimeout(Math.min(160, Math.max(40, d * 2)));
          for (const kk of keys) await page.keyboard.up(kk);
        }
        if (await interrupted()) break;
      }
      steps += 1;
      label = await promptNow();
      // Nudge until the prompt names the target (another thing nearby can steal the focus).
      const want = await page.evaluate((t) => window.__app.scene.bridge.label(t), target);
      for (let n = 0; n < 8 && label && want && !label.endsWith(want) && !(await interrupted()); n++) {
        const [x, y] = await pos();
        const c = await page.evaluate((t) => { const r = window.__app.scene.targetPos(t).rect; return [r.x + r.w / 2, r.y + r.h / 2]; }, target);
        const keys = [];
        if (c[0] - x > 6) keys.push('ArrowRight'); else if (c[0] - x < -6) keys.push('ArrowLeft');
        if (c[1] - y > 6) keys.push('ArrowDown'); else if (c[1] - y < -6) keys.push('ArrowUp');
        for (const kk of keys) await page.keyboard.down(kk);
        await page.waitForTimeout(90);
        for (const kk of keys) await page.keyboard.up(kk);
        label = await promptNow();
      }
      if (label && want && !label.endsWith(want)) log.push(`  keys: prompt "${label}" but wanted "${want}" at ${(await pos()).map((v) => v | 0)}`);
    } else if (MOVE === 'mouse') {
      ok = true;
      for (let k = 0; k < 12; k++) {
        if (await interrupted()) break;
        // Is the target on screen? Click it (walks up and uses it). Otherwise click the floor along the way.
        const info = await page.evaluate((t) => {
          const a = window.__app, sc = a.scene, cam = sc.cameras.main, tp = sc.targetPos(t);
          if (!tp) return null;
          const toScreen = (x, y) => ({ x: (x - cam.worldView.x) * cam.zoom, y: (y - cam.worldView.y) * cam.zoom });
          const r = tp.rect, c = toScreen(r.x + r.w / 2, r.y + r.h / 2 - 8);
          const inView = (q) => q.x > 20 && q.y > 130 && q.x < innerWidth - 20 && q.y < innerHeight - 60;
          if (inView(c)) return { click: c, onTarget: true, isObjective: a.state.currentTask && a.state.currentTask.target === t };
          const pts = sc.pathTo(t) || [];
          let far = null;
          for (const p of pts) { const q = toScreen(p.x, p.y); if (inView(q)) far = q; else if (far) break; }
          return { click: far, onTarget: false, isObjective: a.state.currentTask && a.state.currentTask.target === t };
        }, target);
        if (!info) { ok = false; break; }
        if (info.isObjective && !info.onTarget) {
          await tap('.hud-objective');
        } else if (info.click) {
          await page.mouse.click(info.click.x, info.click.y);
        } else { await tap('.hud-objective'); }
        for (let w = 0; w < 30; w++) { await page.waitForTimeout(250); if (await interrupted()) break; const mv = await page.evaluate(() => !!window.__app.scene.auto); if (!mv) break; }
        if (info.onTarget || await interrupted()) break;
      }
      steps += 1;
      label = 'mouse';
      if (!(await interrupted())) { label = await promptNow(); if (label) await page.mouse.click(...(await page.evaluate(() => { const r = document.querySelector('.prompt').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }))); }
      await page.waitForTimeout(300);
      continue;
    } else for (let attempt = 0; attempt < 4 && !label; attempt++) {
      ok = await page.evaluate(([t, k]) => {
        const a = window.__app;
        const tp = a.scene.targetPos(t);
        if (!tp) return false;
        const r = tp.rect;
        const spots = [
          [r.x + r.w / 2, t.startsWith('npc:') ? r.y + r.h + 14 : r.y + r.h + 18, 'up'],
          [r.x - 22, r.y + r.h - 4, 'right'],
          [r.x + r.w + 22, r.y + r.h - 4, 'left'],
          [r.x + r.w / 2, r.y - 12, 'down'],
        ];
        const [x, y, d] = spots[k];
        a.scene.player.place(x, y, d);
        return true;
      }, [target, attempt]);
      if (!ok) break;
      await page.waitForTimeout(250);
      label = await promptNow();
    }
    if (!ok) { log.push('no target pos ' + target); await page.waitForTimeout(300); continue; }
    if (!label) { log.push(`  no prompt near ${target}`); }
    if (CLICKY) await tap('.act-btn'); else await page.keyboard.press('e');
    if (st.chapter === 'lunch' && lunchIdx > 0) {
      // Lunch stops are one-shot; if nothing opened (an event or walking NPC got in the way), try that stop again.
      await page.waitForTimeout(500);
      if (!(await interrupted()) && lunchRetry < 3) { lunchIdx--; lunchRetry++; log.push(`  lunch: retry ${target}`); } else lunchRetry = 0;
    }
    await page.waitForTimeout(300);
  }
  const wd = await page.evaluate(() => window.__clockDiag || []).catch(() => []);
  log.push('WATCHDOG: ' + (wd.length ? JSON.stringify(wd) : 'none'));
  log.push(`steps ${steps}, time ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  log.push('ERRORS: ' + (errors.length ? errors.join(' | ') : 'none'));
  fs.writeFileSync(`${out}/log.txt`, log.join('\n'));
  console.log(log.filter((l) => !l.startsWith('  [')).join('\n'));
  await browser.close();
})();
