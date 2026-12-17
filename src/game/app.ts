import Phaser from 'phaser';
import type { ChapterId, MinigameId, NpcId, SaveData } from '../types';
import { CHAPTERS, chapterById, nextChapter } from '../data/chapters';
import { CHAT_CALM, CHAT_CHAOS, CHAT_MESSY, EVENTS } from '../data/events';
import { evaluateEnding } from '../data/endings';
import { INTERACTIONS } from '../data/interactions';
import { emergencyIntro, emergencyTimeout, lotteryDraw } from '../data/afternoon';
import { MINIGAMES } from '../minigames';
import { Dialogue } from '../ui/dialogue';
import { fill, h, isTouch, uiRoot } from '../ui/dom';
import { banner, fadeThrough, Hud } from '../ui/hud';
import * as Screens from '../ui/screens';
import { settings } from '../ui/settingsStore';
import { TouchControls } from '../ui/touch';
import { PlaytestPanel, playtestEnabled, takePendingJump, type PendingJump } from '../ui/playtest';
import type { Ctx } from './core/ctx';
import { clearSave, loadEndings, loadSave, recordEnding, writeSave } from './core/save';
import { GameState, newSave } from './core/state';
import { OfficeScene } from './scenes/OfficeScene';
import { sfx } from './systems/audio';
import { ChaosEngine } from './systems/chaos';
import { NPC_HOMES, SPOTS } from './world/map';

const MS_PER_GAME_MINUTE = 2000;

/**
 * Owns one Phaser game, the UI, and the current day. Story scripts run through
 * run(), which locks input, and then checks whether the chapter is finished.
 */
export class App {
  game!: Phaser.Game;
  scene!: OfficeScene;
  state: GameState | null = null;
  engine: ChaosEngine | null = null;
  hud: Hud | null = null;
  dialogue = new Dialogue();
  touch = new TouchControls();
  promptEl: HTMLElement;
  private busy = 0;
  private chapterSnap: SaveData | null = null;
  private overlay = 0;
  private acc = 0;
  private sinceCheck = 0;
  private sinceChat = 0;
  private capHandled = false;
  private capNoticed = false;
  private unsubs: (() => void)[] = [];
  private playing = false;
  /** True while fading between chapters: the clock and random events wait. */
  private transitioning = false;
  private watch = { lastMin: -1, movingFor: 0, lastBeat: 0, stallWarned: false, overlaySince: 0, busySince: 0, busyWarned: false, frame: -1, frameSince: 0 };

  constructor() {
    this.promptEl = h('button', { class: 'prompt hidden', type: 'button', title: 'Use (E)' }, h('span', { class: 'kbd' }, isTouch() ? 'Use' : 'E'), h('span', {}, ''));
    uiRoot().append(this.promptEl);
    this.promptEl.addEventListener('click', () => { (this.promptEl as HTMLButtonElement).blur(); this.scene?.tryInteract(); });
    settings.applyNow();
    window.setInterval(() => this.watchdog(), 1000);
  }

  start() {
    const scene = new OfficeScene();
    this.scene = scene;
    scene.bridge = {
      locked: () => this.busy > 0 || this.overlay > 0 || !this.playing || this.transitioning,
      talking: () => this.dialogue.isOpen,
      label: (id) => (this.state ? INTERACTIONS[id]?.label(this.state) ?? null : null),
      interact: (id) => this.interact(id),
      tick: (dt) => this.tick(dt),
      enterRoom: (name) => this.hud?.showRoom(name),
      marker: () => (this.busy || !this.state ? null : this.state.currentTask?.target ?? null),
      speed: () => this.speed(),
      promptEl: this.promptEl,
      feedback: (t) => this.hud?.toast(t),
      touch: this.touch,
    };
    scene.onReady = () => {
      document.getElementById('boot')?.remove();
      const j = takePendingJump();
      if (j) void this.startFromJump(j); else void this.menu();
    };
    if (playtestEnabled()) {
      new PlaytestPanel({
        state: () => this.state,
        chapterStart: () => this.chapterSnap,
        toast: (t) => { if (this.hud) this.hud.toast(t); else console.info(t); },
      });
    }
    this.game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game',
      backgroundColor: '#23304a',
      scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
      physics: { default: 'arcade', arcade: { debug: false } },
      render: { antialias: true, roundPixels: false },
      scene: [scene],
      banner: false,
    });
    this.touch.onAction = () => scene.tryInteract();
    window.addEventListener('keydown', (e) => this.onKey(e));
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.state) writeSave(this.state.data); });
    window.addEventListener('pointerdown', () => sfx.unlock(), { once: false, passive: true });
  }

  private onKey(e: KeyboardEvent) {
    if (!this.playing || !this.state) return;
    if (e.key === 'Escape' && this.overlay === 0 && !document.querySelector('.mg')) { e.preventDefault(); void this.pause(); }
    if (e.key === 'Tab') {
      e.preventDefault();
      if (this.overlay === 0 && this.busy === 0) void this.withOverlay(() => Screens.taskList(this.state!));
    }
  }

  private async withOverlay<T>(fn: () => Promise<T>): Promise<T> {
    this.overlay++;
    try { return await fn(); } finally { this.overlay--; }
  }

  // ------------------------------------------------------------ menu & lifecycle
  async menu() {
    this.playing = false;
    this.teardownDay();
    this.scene.setAttract(true);
    this.scene.setNight(false);
    this.scene.applyPlans({});
    this.touch.show(false);
    for (;;) {
      const save = loadSave();
      const choice = await Screens.mainMenu(save ? { chapter: save.chapter, minutes: save.minutes, playerName: save.playerName } : null);
      if (choice === 'continue' && save) return this.beginDay(save, false);
      if (choice === 'new') {
        const name = await Screens.nameScreen();
        clearSave();
        return this.beginDay(newSave(name), true);
      }
      if (choice === 'endings') await Screens.collectionScreen();
      if (choice === 'settings') await Screens.settingsScreen();
      if (choice === 'howto') await Screens.howToPlay();
    }
  }

  private teardownDay() {
    this.unsubs.forEach((u) => u());
    this.unsubs = [];
    this.hud?.destroy();
    this.hud = null;
    this.dialogue.close();
    this.state = null;
    this.engine = null;
    this.busy = 0;
  }

  private async beginDay(data: SaveData, fresh: boolean) {
    this.teardownDay();
    const state = new GameState(data);
    this.state = state;
    this.engine = new ChaosEngine(state, EVENTS);
    this.dialogue.playerName = data.playerName;
    this.hud = new Hud(state);
    this.hud.onTasks = () => { if (this.overlay === 0 && this.busy === 0) void this.withOverlay(() => Screens.taskList(state)); };
    this.hud.onObjective = () => {
      const t = state.currentTask?.target;
      if (this.overlay === 0 && this.busy === 0 && t && this.scene.walkToAndUse(t)) return;
      if (this.overlay === 0 && this.busy === 0) void this.withOverlay(() => Screens.taskList(state));
    };
    this.hud.onPause = () => { if (this.overlay === 0) void this.pause(); };
    this.unsubs.push(state.events.on('stats', () => this.scene.setPlantMood(state.stats.chaos)));
    this.unsubs.push(state.events.on('flags', (k: string) => { if (k === 'slowClock') this.hud?.setSlowClock(state.has('slowClock')); }));
    this.scene.setPlantMood(state.stats.chaos);
    this.scene.setPrinter(false);
    this.scene.setNight(state.has('stayedLate'));
    this.scene.setAttract(false);
    this.touch.show(isTouch());
    this.playing = true;
    const ch = chapterById(data.chapter);
    if (fresh) this.scene.player.place(SPOTS.spawn.x, SPOTS.spawn.y, 'up');
    else this.scene.player.place(ch.id === 'clockin' ? SPOTS.spawn.x : SPOTS.playerChair.x, ch.id === 'clockin' ? SPOTS.spawn.y : SPOTS.playerChair.y + 48, 'down');
    await this.enterChapter(data.chapter, fresh);
  }

  /** Test hook: start a fresh day at any chapter with optional flags and stats. */
  async debugStart(chapter: ChapterId, patch: { flags?: Record<string, boolean | number | string>; stats?: Partial<SaveData['stats']>; results?: SaveData['results'] } = {}) {
    document.querySelectorAll('.screen').forEach((e) => e.remove());
    const d = newSave('Tester', 7);
    d.chapter = chapter;
    Object.assign(d.flags, patch.flags ?? {});
    Object.assign(d.stats, patch.stats ?? {});
    Object.assign(d.results, patch.results ?? {});
    await this.beginDay(d, true);
  }

  private async startFromJump(j: PendingJump) {
    if (j.showEnding) {
      this.teardownDay();
      this.scene.setAttract(true);
      this.state = new GameState(j.data);
      return this.finishDay();
    }
    const go = this.beginDay(j.data, true);
    if (j.note) window.setTimeout(() => this.hud?.toast(j.note!), 2600);
    await go;
  }

  private async pause() {
    if (!this.state) return;
    writeSave(this.state.data);
    const c = await this.withOverlay(() => Screens.pauseScreen());
    if (c === 'restart') {
      const name = this.state.data.playerName;
      clearSave();
      await this.beginDay(newSave(name), true);
    } else if (c === 'menu') {
      writeSave(this.state.data);
      await this.menu();
    }
  }

  // ------------------------------------------------------------ chapters
  private async enterChapter(id: ChapterId, fresh: boolean) {
    const s = this.state!;
    const def = chapterById(id);
    s.data.chapter = id;
    if (fresh) {
      s.setTime(def.start);
      s.data.chapterStarted = false;
    }
    s.timeCap = def.cap;
    this.capHandled = false;
    this.capNoticed = false;
    this.scene.applyPlans(def.plans(s));
    this.scene.setPrinter(s.chapter === 'emergency' && s.flag('emergency') === 'printer_revolt' && !s.has('emergencyResolved'));
    this.hud?.renderAll();
    if (!s.data.chapterStarted) {
      this.chapterSnap = JSON.parse(JSON.stringify(s.data)) as SaveData;
      s.setTasks(def.tasks(s));
      s.data.chapterStarted = true;
      writeSave(s.data);
      // Never drop a chapter's opening scene because something else is still running.
      await this.whenFree();
      await this.run(async (c) => {
        await banner(def.time, def.title, def.sub);
        if (def.intro) await def.intro(c);
        if (id === 'emergency') await emergencyIntro(c);
      });
    } else {
      writeSave(s.data);
      this.hud?.toast('Welcome back. The office missed you. Mostly the printer.');
    }
  }

  private async checkProgress() {
    const s = this.state;
    if (!s || this.busy) return;
    const def = chapterById(s.chapter);
    if (s.chapter === 'report' && s.taskDone('present') && !s.has('lotteryDone') && s.flag('lotteryTicket') !== undefined) {
      s.setTime(16 * 60 + 30);
      await this.run((c) => lotteryDraw(c));
      return;
    }
    if (!def.done(s)) return;
    if (s.chapter === 'clockout') return this.finishDay();
    const next = nextChapter(s.chapter);
    if (!next) return this.finishDay();
    this.transitioning = true;
    try {
      await fadeThrough(async () => { s.setTime(next.start); });
    } finally { this.transitioning = false; }
    await this.enterChapter(next.id, true);
  }

  // ------------------------------------------------------------ scripts
  private async whenFree(maxMs = 15000) {
    const t0 = performance.now();
    while (this.busy > 0 && performance.now() - t0 < maxMs) await new Promise((r) => window.setTimeout(r, 100));
    if (this.busy > 0) this.diag('waited-for-script', { waitedMs: Math.round(performance.now() - t0) });
  }

  /** Records a reliability problem for QA: window.__clockDiag keeps the last 50. */
  private diag(kind: string, extra: Record<string, unknown> = {}) {
    const s = this.state;
    const entry = {
      at: new Date().toISOString(), kind, chapter: s?.chapter, minutes: s?.minutes, cap: s?.timeCap,
      busy: this.busy, overlay: this.overlay, playing: this.playing, transitioning: this.transitioning,
      dialogue: this.dialogue.isOpen, hidden: document.hidden, frame: this.game?.loop.frame,
      view: `${window.innerWidth}x${window.innerHeight}`, ...extra,
    };
    const w = window as unknown as { __clockDiag?: unknown[] };
    (w.__clockDiag ??= []).push(entry);
    if (w.__clockDiag.length > 50) w.__clockDiag.shift();
    console.warn('[watchdog]', kind, JSON.stringify(entry));
  }

  /**
   * Once a second: checks that the clock moves whenever it should, and repairs the two
   * states that can stop it without anything on screen (a stuck overlay counter and a
   * stopped game loop). Anything else is logged for QA.
   */
  private watchdog() {
    const w = this.watch;
    const s = this.state;
    const now = performance.now();
    const dt = w.lastBeat ? now - w.lastBeat : 0;
    w.lastBeat = now;
    if (!s || !this.playing || document.hidden) { w.movingFor = 0; w.busySince = 0; w.overlaySince = 0; w.frameSince = 0; return; }
    // 1. Game loop stopped while the page is visible (seen on some mobile browsers after a tab or orientation switch).
    const frame = this.game?.loop.frame ?? 0;
    if (frame !== w.frame) { w.frame = frame; w.frameSince = now; }
    else if (now - w.frameSince > 2500) { this.diag('loop-stopped'); w.frameSince = now; this.game?.loop.wake(); }
    // 2. Overlay counter says a screen is open, but none is.
    if (this.overlay > 0 && !document.querySelector('#ui .screen')) {
      if (!w.overlaySince) w.overlaySince = now;
      else if (now - w.overlaySince > 3000) { this.diag('overlay-without-screen'); this.overlay = 0; w.overlaySince = 0; }
    } else w.overlaySince = 0;
    // 3. A script holds the game with nothing on screen for a long time.
    const visible = this.dialogue.isOpen || !!document.querySelector('#ui .mg, #ui .banner, #ui .screen, .fade.on');
    if (this.busy > 0 && !visible) {
      if (!w.busySince) w.busySince = now;
      else if (now - w.busySince > 15000 && !w.busyWarned) { w.busyWarned = true; this.diag('script-no-ui-15s'); this.hud?.toast('Something seems stuck. If nothing happens, open Pause and restart the day.', 'bad'); }
    } else { w.busySince = 0; w.busyWarned = false; }
    // 4. The clock should be moving but is not.
    const paced = s.chapter === 'clockin' || s.chapter === 'meeting' || s.chapter === 'clockout';
    const shouldMove = !this.busy && !this.overlay && !this.transitioning && !paced && s.minutes < s.timeCap;
    if (s.minutes !== w.lastMin) { w.lastMin = s.minutes; w.movingFor = 0; w.stallWarned = false; }
    else if (shouldMove) {
      w.movingFor += dt;
      const scale = (window as unknown as { __timeScale?: number }).__timeScale ?? 1;
      if (w.movingFor > (MS_PER_GAME_MINUTE / scale) * 3 + 1500 && !w.stallWarned) { w.stallWarned = true; this.diag('clock-stalled', { stalledMs: Math.round(w.movingFor), acc: Math.round(this.acc) }); }
    } else w.movingFor = 0;
  }

  async run(script: (c: Ctx) => Promise<void>) {
    if (!this.state || this.busy) return;
    this.busy++;
    this.promptEl.classList.add('hidden');
    try {
      await script(this.ctx());
    } catch (err) {
      console.error('Script failed', err);
      this.hud?.toast('Something glitched. The office pretends nothing happened.', 'bad');
    } finally {
      this.dialogue.close();
      this.scene.player.pose('stand', 0);
      this.busy--;
    }
    if (!this.state) return;
    this.afterScript();
    writeSave(this.state.data);
    await this.checkProgress();
  }

  /** Chain follow-ups that depend on flags set during a script. */
  private afterScript() {
    const s = this.state!;
    const e = this.engine!;
    if (s.has('replyAll') && !s.has('q_replyAll')) { s.set('q_replyAll'); e.schedule('reply_all_storm', 15); }
    if (s.has('gossipSpread') && !s.has('q_gossip')) { s.set('q_gossip'); e.schedule('rumor_reaches_derek', 20); }
    if (s.has('stoleYogurt') && !s.has('q_yogurt')) { s.set('q_yogurt'); e.schedule('yogurt_hunt', 45); }
    if (s.has('missedDuplicate') && !s.has('q_dup')) { s.set('q_dup'); e.schedule('duplicate_payment', 35); }
    if (s.chapter === 'clockout' && !s.has('timeSet') && s.has('finalTalkDone')) {
      s.set('timeSet');
      if (s.has('stayedLate')) { s.timeCap = 21 * 60; s.setTime(20 * 60 + 40); this.scene.setNight(true); }
      else s.setTime(17 * 60);
    }
  }

  private interact(id: string) {
    const it = INTERACTIONS[id];
    if (!it || !this.state || this.busy || this.overlay || this.transitioning) return;
    void this.run((c) => it.run(c));
  }

  private speed() {
    const s = this.state;
    if (!s) return 1;
    const jitter = s.num('jittery') > s.minutes ? 1.35 : 1;
    const tired = s.stats.energy <= 20 ? 0.75 : 1;
    return jitter * tired;
  }

  // ------------------------------------------------------------ time & chaos
  private tick(dt: number) {
    const s = this.state;
    if (!s || this.busy || this.overlay || !this.playing || this.transitioning) return;
    if (s.chapter === 'clockin' || s.chapter === 'meeting' || s.chapter === 'clockout') {
      // Story-paced chapters: time only moves through actions.
      return;
    }
    this.acc += dt * ((window as unknown as { __timeScale?: number }).__timeScale ?? 1);
    while (this.acc >= MS_PER_GAME_MINUTE) {
      this.acc -= MS_PER_GAME_MINUTE;
      const before = s.minutes;
      s.addMinutes(1);
      if (s.minutes !== before) { this.sinceCheck++; this.sinceChat++; }
    }
    // Time cap reached.
    if (s.minutes >= s.timeCap && !this.capHandled) {
      const def = chapterById(s.chapter);
      if (def.onCap) { this.capHandled = true; void this.run((c) => def.onCap!(c)); return; }
      if (s.chapter === 'emergency' && !s.has('emergencyResolved')) { this.capHandled = true; void this.run((c) => emergencyTimeout(c)); return; }
      if (!this.capNoticed) {
        this.capNoticed = true;
        this.hud?.toast('The clock seems to be waiting for you. Work is like that.');
      }
    }
    if (this.sinceChat >= 16) {
      this.sinceChat = 0;
      if (s.chance(0.7)) {
        const pool = s.stats.chaos >= 60 ? CHAT_CHAOS : s.stats.chaos >= 30 ? CHAT_MESSY : CHAT_CALM;
        const [from, text] = s.pick(pool);
        this.hud?.chat(from, fill(text, s.data.playerName));
        sfx.play('chat');
      }
    }
    if (this.sinceCheck >= 10) {
      this.sinceCheck = 0;
      const due = this.engine!.due();
      const ev = due ?? this.engine!.roll();
      if (ev) {
        this.engine!.markFired(ev, !due);
        s.log(`${s.minutes}:${ev.id}`);
        void this.run((c) => ev.run(c, this.engine!));
      }
    }
  }

  // ------------------------------------------------------------ ending
  private async finishDay() {
    const s = this.state!;
    this.playing = false;
    this.touch.show(false);
    this.promptEl.classList.add('hidden');
    const ending = evaluateEnding(s);
    const before = loadEndings();
    const isNew = !before[ending.id];
    recordEnding(ending.id);
    clearSave();
    await fadeThrough();
    this.hud?.setVisible(false);
    await Screens.summaryScreen(s);
    const choice = await Screens.endingScreen(s, ending, isNew);
    if (choice === 'replay') {
      const name = s.data.playerName;
      await this.beginDay(newSave(name), true);
    } else await this.menu();
  }

  // ------------------------------------------------------------ script context
  private ctx(): Ctx {
    const app = this;
    const scene = this.scene;
    const s = this.state!;
    const actor = (id: string) => (id === 'player' ? scene.player : scene.npcs[id as NpcId]);
    const near = (id: NpcId) => {
      const p = scene.player;
      const a = scene.npcs[id];
      const side = a.x < p.x ? -1 : 1;
      return { x: p.x + side * 50, y: p.y + 4 };
    };
    return {
      state: s,
      name: s.data.playerName,
      say: (sp, text, mood) => app.dialogue.say(sp, text, mood),
      choose: (opts) => app.dialogue.choose(opts),
      apply: (fx) => { s.apply(fx); },
      toast: (t, k) => app.hud?.toast(fill(t, s.data.playerName), k),
      chat: (from, text) => { app.hud?.chat(from, fill(text, s.data.playerName)); sfx.play('chat'); },
      minigame: async (id: MinigameId) => {
        app.dialogue.close();
        const r = await MINIGAMES[id](s);
        s.setResult(id, r);
        writeSave(s.data);
        return r;
      },
      emote: (who, e, ms) => actor(who).emote(e, ms),
      pose: (who, p, ms) => actor(who).pose(p, ms ?? 1400),
      walkNpc: async (id, x, y) => {
        const a = scene.npcs[id];
        a.scripted = true;
        if (!a.sprite.visible) a.setVisible(true);
        await a.walkTo(x, y, 170);
        a.scripted = false;
      },
      placeNpc: (id, x, y, face) => { const a = scene.npcs[id]; a.setVisible(true); a.place(x, y, face); },
      hideNpc: (id) => scene.npcs[id].setVisible(false),
      walkPlayer: async (x, y) => { scene.player.sprite.setVelocity(0, 0); await scene.player.walkTo(x, y, 200); },
      placePlayer: (x, y, face) => scene.player.place(x, y, face),
      faceEachOther: (id) => { const a = scene.npcs[id]; a.faceTowards(scene.player.x, scene.player.y); scene.player.faceTowards(a.x, a.y); },
      wait: (ms) => new Promise((r) => window.setTimeout(r, ms)),
      shake: (i = 0.005) => { if (!settings.get().reduceMotion) scene.cameras.main.shake(250, i); },
      sfx: (n) => sfx.play(n),
      fade: (fn) => fadeThrough(fn),
      setPrinter: (a) => scene.setPrinter(a),
      playerPos: () => ({ x: scene.player.x, y: scene.player.y }),
      approach: async (id) => {
        const a = scene.npcs[id];
        a.scripted = true;
        if (!a.sprite.visible) {
          a.setVisible(true);
          a.place(scene.player.x + 220, scene.player.y + 10);
        }
        const t = near(id);
        await a.walkTo(t.x, t.y, 180);
        a.faceTowards(scene.player.x, scene.player.y);
        scene.player.faceTowards(a.x, a.y);
        a.scripted = false;
      },
      goHome: (id) => {
        const chapter = s.chapter;
        const plan = chapterById(chapter).plans(s)[id] ?? NPC_HOMES[id];
        const a = scene.npcs[id];
        a.scripted = true;
        // Only finish the trip if nothing moved this NPC meanwhile (a new chapter places everyone again).
        void a.walkTo(plan.x, plan.y, 120).then((arrived) => {
          if (!arrived || s.chapter !== chapter) return;
          a.scripted = false;
          if (plan.hidden) a.setVisible(false);
        });
      },
    };
  }
}

export const ALL_CHAPTERS = CHAPTERS.map((c) => c.id);
