import Phaser from 'phaser';
import type { NpcId } from '../../types';
import { generateCharacterTextures, portraitKey } from '../art/characters';
import { generateEmoteTextures } from '../art/emotes';
import { generateFurnitureTextures } from '../art/furniture';
import { ART_SCALE } from '../art/pen';
import { Actor } from '../entities/Actor';
import { buildWorld, type BuiltWorld } from '../world/build';
import { NPC_HOMES, roomAt, SPOTS, WORLD_H, WORLD_W, type NpcPlan, type Rect } from '../world/map';
import { setPortraitSource } from '../../ui/portraits';
import { route } from '../world/route';
import type { TouchControls } from '../../ui/touch';

export interface SceneBridge {
  locked(): boolean;
  talking(): boolean;
  label(id: string): string | null;
  interact(id: string): void;
  tick(dtMs: number): void;
  enterRoom(name: string): void;
  marker(): string | null;
  speed(): number;
  promptEl: HTMLElement;
  feedback(text: string): void;
  touch: TouchControls;
}

const NPC_IDS: NpcId[] = ['derek', 'mei', 'sunny', 'theo', 'rosa', 'whitlock'];
const RANGE = 44;

export class OfficeScene extends Phaser.Scene {
  bridge!: SceneBridge;
  world!: BuiltWorld;
  player!: Actor;
  npcs = {} as Record<NpcId, Actor>;
  private wander = {} as Record<NpcId, { pts: { x: number; y: number }[]; next: number; i: number }>;
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private focusId: string | null = null;
  private ring!: Phaser.GameObjects.Image;
  private marker!: Phaser.GameObjects.Image;
  private night!: Phaser.GameObjects.Rectangle;
  private lastRoom = '';
  attract = true;
  private attractT = 0;
  onReady: () => void = () => undefined;

  constructor() { super('office'); }

  create() {
    generateCharacterTextures(this);
    generateFurnitureTextures(this);
    generateEmoteTextures(this);
    setPortraitSource((id, mood) => this.textures.getBase64(portraitKey(id, mood)) as string);

    this.world = buildWorld(this);
    this.player = new Actor(this, 'player', SPOTS.spawn.x, SPOTS.spawn.y);
    this.player.sprite.setCollideWorldBounds(true);
    this.physics.world.setBounds(0, 0, WORLD_W, WORLD_H);
    this.physics.add.collider(this.player.sprite, this.world.walls);
    // Mouse: click the floor to walk there, click a person or object to walk up and use it.
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => { if (p.button === 0) this.onWorldClick(p.worldX, p.worldY); });

    for (const id of NPC_IDS) {
      const home = NPC_HOMES[id];
      const a = new Actor(this, id, home.x, home.y);
      const body = a.sprite.body as Phaser.Physics.Arcade.Body;
      body.setImmovable(true);
      body.pushable = false;
      this.npcs[id] = a;
      this.physics.add.collider(this.player.sprite, a.sprite);
      this.wander[id] = { pts: home.wander ?? [], next: 2000 + Math.random() * 3000, i: 0 };
      if (home.hidden) a.setVisible(false);
    }

    this.ring = this.add.image(0, 0, 'ring').setScale(1 / ART_SCALE).setDepth(-700).setVisible(false);
    this.tweens.add({ targets: this.ring, alpha: 0.45, yoyo: true, repeat: -1, duration: 600 });
    this.marker = this.add.image(0, 0, 'marker').setScale(1 / ART_SCALE).setDepth(200000).setVisible(false);
    this.night = this.add.rectangle(0, 0, 10, 10, 0x0f1530, 0.5).setOrigin(0).setScrollFactor(0).setDepth(150000).setVisible(false);

    const kb = this.input.keyboard!;
    this.keys = kb.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,E,SPACE,ENTER', false) as Record<string, Phaser.Input.Keyboard.Key>;

    const cam = this.cameras.main;
    cam.setBounds(0, 0, WORLD_W, WORLD_H);
    cam.setBackgroundColor('#23304a');
    this.scale.on('resize', this.fitCamera, this);
    this.fitCamera();
    cam.centerOn(960, 640);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off('resize', this.fitCamera, this));
    this.onReady();
  }

  fitCamera() {
    const w = this.scale.width;
    const h = this.scale.height;
    const zoom = Phaser.Math.Clamp(Math.min(w / 940, h / 640), 0.62, 1.7);
    this.cameras.main.setZoom(zoom);
    this.night.setSize(w, h);
  }

  // ---------------- modes ----------------
  setAttract(on: boolean) {
    this.attract = on;
    const cam = this.cameras.main;
    if (on) {
      cam.stopFollow();
      this.player.setVisible(false);
    } else {
      this.player.setVisible(true);
      cam.startFollow(this.player.sprite, true, 0.12, 0.12);
    }
  }

  setNight(on: boolean) { this.night.setVisible(on); }

  /** Put NPCs where the current chapter wants them. */
  applyPlans(plans: Partial<Record<NpcId, NpcPlan>>) {
    for (const id of NPC_IDS) {
      const plan = plans[id] ?? NPC_HOMES[id];
      const a = this.npcs[id];
      a.scripted = false;
      a.pose('stand', 0);
      a.place(plan.x, plan.y, plan.face ?? 'down');
      a.setVisible(!plan.hidden);
      this.wander[id] = { pts: plan.wander ?? [], next: 1500 + Math.random() * 3000, i: 0 };
    }
  }

  setPrinter(angry: boolean) {
    this.world.objects.get('printer')?.sprite.setTexture(angry ? 'f_printer_angry' : 'f_printer');
  }

  setPlantMood(chaos: number) {
    const k = chaos >= 65 ? 2 : chaos >= 35 ? 1 : 0;
    this.world.objects.get('theo_plant')?.sprite.setTexture('f_plant_theo_' + k);
  }

  /** World position of an interactable (for markers and camera). */
  targetPos(id: string): { x: number; y: number; rect: Rect } | null {
    if (id.startsWith('npc:')) {
      const a = this.npcs[id.slice(4) as NpcId];
      if (!a || !a.sprite.visible) return null;
      return { x: a.x, y: a.y - 60, rect: { x: a.x - 16, y: a.y - 14, w: 32, h: 20 } };
    }
    const o = this.world.objects.get(id);
    if (!o) return null;
    // The projector sits on the meeting table: let people use it from the front edge of the table.
    if (id === 'projector') return { x: o.rect.x + o.rect.w / 2, y: o.rect.y - 4, rect: { x: o.rect.x - 12, y: o.rect.y, w: o.rect.w + 24, h: 96 } };
    return { x: o.rect.x + o.rect.w / 2, y: o.rect.y - 4, rect: o.rect };
  }

  private allTargets(): string[] {
    const ids = [...this.world.objects.keys()];
    for (const id of NPC_IDS) if (this.npcs[id].sprite.visible) ids.push('npc:' + id);
    return ids;
  }

  private distToRect(x: number, y: number, r: Rect) {
    const dx = Math.max(r.x - x, 0, x - (r.x + r.w));
    const dy = Math.max(r.y - y, 0, y - (r.y + r.h));
    return Math.hypot(dx, dy);
  }

  // ---------------- mouse walking ----------------
  private auto: { pts: { x: number; y: number }[]; i: number; target: string | null; best: number; stuck: number; retries?: number } | null = null;
  private lastNothing = 0;

  private clickedTarget(wx: number, wy: number): string | null {
    let best: string | null = null;
    let bd = Infinity;
    for (const id of this.allTargets()) {
      if (!this.bridge.label(id)) continue;
      const tp = this.targetPos(id);
      if (!tp) continue;
      const r = tp.rect;
      const top = id.startsWith('npc:') ? 56 : 48;
      const box = { x: r.x - 8, y: r.y - top, w: r.w + 16, h: r.h + top + 8 };
      if (wx < box.x || wx > box.x + box.w || wy < box.y || wy > box.y + box.h) continue;
      const d = Math.hypot(wx - (r.x + r.w / 2), wy - (r.y + r.h / 2));
      if (d < bd) { bd = d; best = id; }
    }
    return best;
  }

  /** A free spot to stand at when using a target: below it if possible, else beside or above, nearest to the player. */
  approachPoint(target: string): { x: number; y: number } | null {
    const tp = this.targetPos(target);
    if (!tp) return null;
    const r = tp.rect;
    const body = this.player.sprite.body as Phaser.Physics.Arcade.Body;
    const ox = body.x - this.player.x, oy = body.y - this.player.y;
    const free = (x: number, y: number) => this.physics.overlapRect(x + ox, y + oy, body.width, body.height, false, true).length === 0;
    const below = target.startsWith('npc:') ? 14 : 18;
    const cands: { x: number; y: number }[] = [];
    for (const f of [0.5, 0.25, 0.75, 0, 1]) cands.push({ x: r.x + r.w * f, y: r.y + r.h + below });
    for (const f of [0.5, 0.25, 0.75]) cands.push({ x: r.x + r.w * f, y: r.y + r.h + below + 14 });
    for (const f of [0.8, 0.5, 0.2]) { cands.push({ x: r.x - 20, y: r.y + r.h * f }); cands.push({ x: r.x + r.w + 20, y: r.y + r.h * f }); }
    for (const f of [0.5, 0.25, 0.75]) cands.push({ x: r.x + r.w * f, y: r.y - 14 });
    const ok = cands.filter((c) => c.x > 8 && c.y > 8 && c.x < WORLD_W - 8 && c.y < WORLD_H - 8 && free(c.x, c.y));
    if (!ok.length) return { x: r.x + r.w / 2, y: r.y + r.h + below };
    // Prefer below the thing; among equals, the one closest to the player.
    const score = (c: { x: number; y: number }) => (cands.indexOf(c) < 8 ? 0 : 120) + Math.hypot(c.x - this.player.x, c.y - this.player.y) * 0.25;
    return ok.reduce((a, c) => (score(c) < score(a) ? c : a), ok[0]);
  }

  /** Route to the spot in front of a target (used by the QA bot to steer with real key presses). */
  pathTo(target: string): { x: number; y: number }[] | null {
    const g = this.approachPoint(target);
    return g ? route(this.player.x, this.player.y, g.x, g.y) : null;
  }

  /** Walk up to an interactable thing or person and use it. Returns false if it can't be found. */
  walkToAndUse(target: string): boolean {
    if (this.attract || this.bridge.locked()) return false;
    const tp = this.targetPos(target);
    if (!tp) return false;
    if (this.distToRect(this.player.x, this.player.y, tp.rect) < RANGE) { this.useTarget(target); return true; }
    const g = this.approachPoint(target)!;
    this.auto = { pts: route(this.player.x, this.player.y, g.x, g.y), i: 0, target, best: Infinity, stuck: 0 };
    return true;
  }

  private onWorldClick(wx: number, wy: number) {
    if (this.attract || this.bridge.locked()) return;
    const target = this.clickedTarget(wx, wy);
    if (target) {
      const tp = this.targetPos(target)!;
      if (this.distToRect(this.player.x, this.player.y, tp.rect) < RANGE) { this.useTarget(target); return; }
      const g = this.approachPoint(target)!;
      this.auto = { pts: route(this.player.x, this.player.y, g.x, g.y), i: 0, target, best: Infinity, stuck: 0 };
    } else {
      this.auto = { pts: route(this.player.x, this.player.y, wx, wy), i: 0, target: null, best: Infinity, stuck: 0 };
    }
  }

  /** Steer along the click path. Returns the velocity to use, or null when not auto-walking. */
  private steerAuto(dt: number): { vx: number; vy: number } | null {
    const a = this.auto;
    if (!a) return null;
    if (a.target) {
      const tp = this.targetPos(a.target);
      if (!tp || !this.bridge.label(a.target)) { this.auto = null; return null; }
      if (this.distToRect(this.player.x, this.player.y, tp.rect) < RANGE - 6) {
        this.auto = null;
        this.useTarget(a.target);
        return { vx: 0, vy: 0 };
      }
    }
    const p = a.pts[a.i];
    if (!p) {
      // People move around: re-plan to where the target is now, a couple of times.
      if (a.target && (a.retries ?? 0) < 2) {
        const g = this.approachPoint(a.target);
        if (g) { this.auto = { pts: route(this.player.x, this.player.y, g.x, g.y), i: 0, target: a.target, best: Infinity, stuck: 0, retries: (a.retries ?? 0) + 1 }; return this.steerAuto(dt); }
      }
      this.auto = null;
      if (a.target) this.bridge.feedback('Can\'t quite reach that from here. Try walking a bit closer.');
      return null;
    }
    const dx = p.x - this.player.x;
    const dy = p.y - this.player.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) { a.i++; a.best = Infinity; a.stuck = 0; return this.steerAuto(dt); }
    if (d < a.best - 1) { a.best = d; a.stuck = 0; } else a.stuck += dt;
    if (a.stuck > 600) { a.i++; a.best = Infinity; a.stuck = 0; return this.steerAuto(dt); }
    return { vx: dx / d, vy: dy / d };
  }

  private useTarget(id: string) {
    this.focusId = id;
    this.tryInteract();
  }

  /** Press the interact button. */
  tryInteract() {
    if (this.attract || this.bridge.locked()) return;
    if (this.focusId) {
      const id = this.focusId;
      if (id.startsWith('npc:')) {
        const a = this.npcs[id.slice(4) as NpcId];
        if (!a.scripted) { a.stopWalk(); a.faceTowards(this.player.x, this.player.y); }
        this.player.faceTowards(a.x, a.y);
      }
      this.player.sprite.setVelocity(0, 0);
      this.player.animate(0, 0);
      this.bridge.interact(id);
    } else if (this.time.now - this.lastNothing > 1500) {
      this.lastNothing = this.time.now;
      this.bridge.feedback('Nothing to use here. Walk up to someone or something until a prompt appears.');
    }
  }

  update(_t: number, dtRaw: number) {
    const dt = Math.min(dtRaw, 50);
    if (!this.bridge) return;
    const locked = this.attract || this.bridge.locked();
    // Lift the view while the dialogue box covers the bottom of the screen.
    const cam = this.cameras.main;
    const wantY = !this.attract && this.bridge.talking() ? -Math.min(120, cam.height * 0.16) : 0;
    cam.followOffset.y += (wantY - cam.followOffset.y) * Math.min(1, dt / 120);

    // NPC idle wandering.
    for (const id of NPC_IDS) {
      const a = this.npcs[id];
      a.syncDepth();
      if (!a.sprite.visible || a.scripted) continue;
      const w = this.wander[id];
      const near = !this.attract && Math.hypot(a.x - this.player.x, a.y - this.player.y) < 80;
      if (near && !locked) {
        a.stopWalk();
        a.faceTowards(this.player.x, this.player.y);
        continue;
      }
      if (w.pts.length > 1 && !locked) {
        w.next -= dt;
        if (w.next <= 0) {
          w.i = (w.i + 1) % w.pts.length;
          const p = w.pts[w.i];
          void a.walkTo(p.x, p.y, 70);
          w.next = 4000 + Math.random() * 5000;
        }
      }
    }

    if (this.attract) {
      this.attractT += dt / 1000;
      const cam = this.cameras.main;
      const cx = 960 + Math.sin(this.attractT * 0.12) * 520;
      const cy = 640 + Math.sin(this.attractT * 0.09 + 1) * 300;
      cam.centerOn(cx, cy);
      this.hidePrompt();
      return;
    }

    const body = this.player.sprite.body as Phaser.Physics.Arcade.Body;
    if (locked) {
      this.auto = null;
      body.setVelocity(0, 0);
      if (!this.player.posing) this.player.animate(0, 0);
      this.player.syncDepth();
      this.hidePrompt();
      this.updateMarker();
      return;
    }

    // Movement.
    const k = this.keys;
    let vx = (k.A.isDown || k.LEFT.isDown ? -1 : 0) + (k.D.isDown || k.RIGHT.isDown ? 1 : 0);
    let vy = (k.W.isDown || k.UP.isDown ? -1 : 0) + (k.S.isDown || k.DOWN.isDown ? 1 : 0);
    const t = this.bridge.touch;
    if (t.vx || t.vy) { vx = t.vx; vy = t.vy; }
    if (vx || vy) this.auto = null;
    else { const st = this.steerAuto(dt); if (st) { vx = st.vx; vy = st.vy; } }
    const len = Math.hypot(vx, vy);
    if (len > 1) { vx /= len; vy /= len; }
    const speed = 190 * this.bridge.speed();
    if (len > 0.05 && this.player.posing) this.player.pose('stand', 0);
    body.setVelocity(vx * speed, vy * speed);
    this.player.animate(vx, vy);
    this.player.syncDepth();

    // Room label.
    const room = roomAt(this.player.x, this.player.y);
    if (room && room.name !== this.lastRoom) {
      this.lastRoom = room.name;
      this.bridge.enterRoom(room.name);
    }

    // Interaction focus.
    let best: string | null = null;
    let bd = RANGE;
    for (const id of this.allTargets()) {
      const tp = this.targetPos(id);
      if (!tp) continue;
      const d = this.distToRect(this.player.x, this.player.y, tp.rect);
      if (d < bd && this.bridge.label(id)) { bd = d; best = id; }
    }
    // If the current objective is in reach, it wins over anything else nearby.
    const goal = this.bridge.marker();
    if (goal && best !== goal) {
      const gp = this.targetPos(goal);
      if (gp && this.bridge.label(goal) && this.distToRect(this.player.x, this.player.y, gp.rect) < RANGE) best = goal;
    }
    this.focusId = best;
    if (best) {
      const tp = this.targetPos(best)!;
      this.ring.setVisible(true).setPosition(tp.rect.x + tp.rect.w / 2, tp.rect.y + tp.rect.h - 2);
      this.ring.setDisplaySize(Math.max(40, tp.rect.w + 10), Math.max(16, Math.min(40, tp.rect.h * 0.4)));
      this.showPrompt(this.bridge.label(best)!, tp.x, tp.y);
    } else this.hidePrompt();
    t.setLabel(best ? this.bridge.label(best) : null);

    if (Phaser.Input.Keyboard.JustDown(k.E) || Phaser.Input.Keyboard.JustDown(k.SPACE) || Phaser.Input.Keyboard.JustDown(k.ENTER)) this.tryInteract();

    this.updateMarker();
    this.bridge.tick(dt);
  }

  private showPrompt(label: string, wx: number, wy: number) {
    const cam = this.cameras.main;
    const p = this.bridge.promptEl;
    const sx = (wx - cam.worldView.x) * cam.zoom;
    const sy = (wy - cam.worldView.y) * cam.zoom;
    p.classList.remove('hidden');
    // Keep the prompt on screen and below the HUD cards, so it never hides under them.
    const half = (p.offsetWidth || 160) / 2 + 8;
    const minTop = window.innerWidth <= 520 ? 146 : 128;
    p.style.left = `${Math.min(Math.max(sx, half), window.innerWidth - half)}px`;
    p.style.top = `${Math.max(sy - 6, minTop)}px`;
    const span = p.querySelector('span:last-child') as HTMLElement;
    if (span.textContent !== label) span.textContent = label;
  }

  private hidePrompt() {
    this.ring.setVisible(false);
    this.bridge.promptEl.classList.add('hidden');
  }

  private updateMarker() {
    const id = this.bridge.marker();
    const tp = id ? this.targetPos(id) : null;
    if (!tp || this.attract) { this.marker.setVisible(false); return; }
    const v = this.cameras.main.worldView;
    const bob = Math.sin(this.time.now / 180) * 4;
    const m = 30;
    const inside = tp.x > v.x + m && tp.x < v.right - m && tp.y > v.y + m && tp.y < v.bottom - m;
    this.marker.setVisible(true);
    if (inside) {
      this.marker.setPosition(tp.x, tp.y - 26 + bob).setRotation(0);
    } else {
      const cx = Phaser.Math.Clamp(tp.x, v.x + m, v.right - m);
      const cy = Phaser.Math.Clamp(tp.y, v.y + m + 40, v.bottom - m);
      const ang = Math.atan2(tp.y - cy, tp.x - cx);
      this.marker.setPosition(cx, cy).setRotation(ang - Math.PI / 2);
    }
  }
}
