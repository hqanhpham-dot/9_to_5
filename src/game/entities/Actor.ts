import Phaser from 'phaser';
import type { CharacterId, Dir } from '../../types';
import { charKey } from '../art/characters';
import { ART_SCALE } from '../art/pen';
import type { EmoteId, PoseId } from '../core/ctx';
import { route } from '../world/route';

/** A character in the world: the player or an NPC. */
export class Actor {
  sprite: Phaser.Physics.Arcade.Sprite;
  dir: Dir = 'down';
  private emoteImg: Phaser.GameObjects.Image | null = null;
  private emoteTimer: Phaser.Time.TimerEvent | null = null;
  private poseTimer: Phaser.Time.TimerEvent | null = null;
  posing = false;
  scripted = false;
  private walkTween: Phaser.Tweens.Tween | null = null;
  private walkToken = 0;

  constructor(public scene: Phaser.Scene, public id: CharacterId, x: number, y: number) {
    this.sprite = scene.physics.add.sprite(x, y, charKey(id, 'down', 'stand'));
    this.sprite.setScale(1 / ART_SCALE);
    this.sprite.setOrigin(0.5, 0.94);
    const body = this.sprite.body as Phaser.Physics.Arcade.Body;
    // Body is in texture pixels (2x). A small box at the feet.
    body.setSize(22 * ART_SCALE, 12 * ART_SCALE);
    body.setOffset(13 * ART_SCALE, 50 * ART_SCALE);
    this.sprite.setDepth(y);
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }

  face(d: Dir) {
    this.dir = d;
    if (!this.posing && !this.sprite.anims.isPlaying) this.sprite.setTexture(charKey(this.id, d, 'stand'));
  }

  faceTowards(x: number, y: number) {
    const dx = x - this.x;
    const dy = y - this.y;
    this.face(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');
  }

  /** Update walk animation from a velocity vector. */
  animate(vx: number, vy: number) {
    if (this.posing) return;
    if (Math.abs(vx) < 1 && Math.abs(vy) < 1) {
      if (this.sprite.anims.isPlaying) this.sprite.anims.stop();
      this.sprite.setTexture(charKey(this.id, this.dir, 'stand'));
      return;
    }
    const d: Dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : vy < 0 ? 'up' : 'down';
    this.dir = d;
    const key = `walk_${this.id}_${d}`;
    if (this.sprite.anims.currentAnim?.key !== key || !this.sprite.anims.isPlaying) this.sprite.anims.play(key, true);
  }

  syncDepth() {
    this.sprite.setDepth(this.sprite.y);
    if (this.emoteImg) {
      this.emoteImg.setPosition(this.sprite.x + 10, this.sprite.y - 66);
      this.emoteImg.setDepth(100000);
    }
  }

  emote(e: EmoteId, ms = 1800) {
    this.emoteImg?.destroy();
    this.emoteTimer?.remove();
    const img = this.scene.add.image(this.x + 10, this.y - 66, 'emote_' + e).setScale(0).setDepth(100000);
    this.emoteImg = img;
    this.scene.tweens.add({ targets: img, scale: 1 / ART_SCALE, duration: 220, ease: 'Back.Out' });
    this.emoteTimer = this.scene.time.delayedCall(ms, () => {
      this.scene.tweens.add({ targets: img, scale: 0, duration: 160, onComplete: () => img.destroy() });
      if (this.emoteImg === img) this.emoteImg = null;
    });
  }

  pose(p: PoseId, ms = 1400) {
    this.poseTimer?.remove();
    this.sprite.anims.stop();
    if (p === 'stand') {
      this.posing = false;
      this.sprite.setTexture(charKey(this.id, this.dir, 'stand'));
      return;
    }
    this.posing = true;
    if (p === 'type') {
      this.dir = 'up';
      this.sprite.anims.play(`type_${this.id}`, true);
    } else {
      this.dir = 'down';
      this.sprite.setTexture(charKey(this.id, 'down', p === 'cheer' ? 'cheer' : p === 'panic' ? 'panic' : p === 'tired' ? 'tired' : 'read'));
      if (p === 'cheer') this.scene.tweens.add({ targets: this.sprite, y: this.sprite.y - 10, yoyo: true, repeat: 2, duration: 160, ease: 'Quad.Out' });
      if (p === 'panic') this.scene.tweens.add({ targets: this.sprite, x: this.sprite.x + 3, yoyo: true, repeat: 5, duration: 50 });
    }
    if (ms > 0) this.poseTimer = this.scene.time.delayedCall(ms, () => this.pose('stand'));
  }

  stopWalk() {
    this.walkToken++;
    this.walkTween?.stop();
    this.walkTween = null;
    this.animate(0, 0);
  }

  /** Scripted walk along a route (ignores physics). Resolves on arrival. */
  async walkTo(x: number, y: number, speed = 150): Promise<boolean> {
    this.stopWalk();
    const token = this.walkToken;
    this.posing = false;
    const pts = route(this.x, this.y, x, y);
    for (const p of pts) {
      if (token !== this.walkToken) return false;
      await new Promise<void>((res) => {
        const dist = Math.hypot(p.x - this.x, p.y - this.y);
        if (dist < 2) return res();
        this.animate(p.x - this.x, p.y - this.y);
        this.walkTween = this.scene.tweens.add({
          targets: this.sprite, x: p.x, y: p.y, duration: (dist / speed) * 1000,
          onUpdate: () => this.syncDepth(),
          onComplete: () => res(),
          onStop: () => res(),
        });
      });
    }
    if (token !== this.walkToken) return false;
    this.animate(0, 0);
    return true;
  }

  place(x: number, y: number, d?: Dir) {
    this.stopWalk();
    this.sprite.setPosition(x, y);
    (this.sprite.body as Phaser.Physics.Arcade.Body).reset(x, y);
    if (d) this.face(d);
    this.syncDepth();
  }

  setVisible(v: boolean) {
    this.sprite.setVisible(v);
    (this.sprite.body as Phaser.Physics.Arcade.Body).enable = v;
  }
}
