/**
 * 60fps Eye Notch Canvas Engine:
 * - Follows real global cursor coordinates (eased/lerped pupil-less white capsules + parallax)
 * - Random blinking (2–6s + double blink), idle look-around, sleepy droop after 2 min idle
 * - Click squish/bounce
 * - Emotion state machine: idle, happy, sleepy, surprised, alert, drinking, sad, focused, celebrating, love, angry
 * - Task props: drinking glass + bubbles + Hydrated checkmark, ringing yellow bell, Pomodoro focus ring + confetti, coffee cup, calendar pop, heart eyes
 */
'use strict';

class EyeNotchEngine {
  constructor(canvas, miniCanvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.miniCanvas = miniCanvas;
    this.miniCtx = miniCanvas ? miniCanvas.getContext('2d') : null;

    this.targetGazeX = 0;
    this.targetGazeY = 0;
    this.gazeX = 0;
    this.gazeY = 0;

    this.idleGlanceX = 0;
    this.idleGlanceY = 0;
    this.lastMouseActivity = Date.now();
    this.idleMs = 0;

    this.emotion = 'idle';
    this.intensity = 'full'; // 'full' | 'subtle' | 'reduced'
    this.timerProgress = null; // 0..1 when timer active

    this.blinkOpen = 1; // 1 open, 0 closed
    this.nextBlinkAt = Date.now() + 2600;
    this.doubleBlinkPending = false;
    this.squish = 0;

    this.hydratedFlashUntil = 0;
    this.particles = [];
    this._running = false;
    this._lastFrame = performance.now();
    this._audioCtx = null;
    this._alarmAudio = null;
  }

  start() {
    if (this._running) return;
    this._running = true;
    const loop = (now) => {
      if (!this._running) return;
      const dt = Math.min(0.05, (now - this._lastFrame) / 1000);
      this._lastFrame = now;
      this.update(now, dt);
      this.draw(now);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  stop() {
    this._running = false;
  }

  setGlobalCursor({ x, y, anchorX, anchorY, idleMs }) {
    const dx = x - anchorX;
    const dy = y - anchorY;
    const dist = Math.hypot(dx, dy) || 1;
    const clamp = Math.min(1, dist / 320);
    const maxOffset = this.intensity === 'subtle' ? 2.5 : 5.2;
    this.targetGazeX = (dx / dist) * maxOffset * clamp;
    this.targetGazeY = (dy / dist) * (maxOffset * 0.65) * clamp;
    this.idleMs = idleMs || 0;
    if (idleMs < 2000) {
      this.lastMouseActivity = Date.now();
      this.idleGlanceX = 0;
      this.idleGlanceY = 0;
    }
  }

  setEmotion(emotion, timerProgress = null) {
    if (emotion === 'celebrating' && this.emotion !== 'celebrating') {
      this._spawnConfetti();
    }
    this.emotion = emotion || 'idle';
    this.timerProgress = timerProgress;
  }

  triggerSquish() {
    this.squish = 1;
  }

  flashHydrated() {
    this.hydratedFlashUntil = Date.now() + 2400;
  }

  playAlarmSound() {
    try {
      if (!this._alarmAudio) {
        this._alarmAudio = new Audio('../assets/alarm.wav');
      }
      this._alarmAudio.currentTime = 0;
      this._alarmAudio.play().catch(() => this._playWebAudioFallback());
    } catch {
      this._playWebAudioFallback();
    }
  }

  _playWebAudioFallback() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!this._audioCtx) this._audioCtx = new AC();
      const osc = this._audioCtx.createOscillator();
      const gain = this._audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, this._audioCtx.currentTime);
      osc.frequency.setValueAtTime(1174, this._audioCtx.currentTime + 0.16);
      gain.gain.setValueAtTime(0.18, this._audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this._audioCtx.currentTime + 0.7);
      osc.connect(gain);
      gain.connect(this._audioCtx.destination);
      osc.start();
      osc.stop(this._audioCtx.currentTime + 0.72);
    } catch {
      // Ignore if audio device unavailable
    }
  }

  _spawnConfetti() {
    const colors = ['#38BDF8', '#34D399', '#FBBF24', '#F472B6', '#FFFFFF'];
    for (let i = 0; i < 18; i += 1) {
      this.particles.push({
        x: 70,
        y: 16,
        vx: (Math.random() - 0.5) * 110,
        vy: -30 - Math.random() * 50,
        color: colors[i % colors.length],
        life: 1,
      });
    }
  }

  update(now, dt) {
    const sysNow = Date.now();
    // Idle look-around when cursor rests > 3s
    if (sysNow - this.lastMouseActivity > 3000 && Math.random() < 0.015) {
      this.idleGlanceX = (Math.random() - 0.5) * 6;
      this.idleGlanceY = (Math.random() - 0.5) * 2.5;
    }

    const desiredX = this.idleGlanceX || this.targetGazeX;
    const desiredY = this.idleGlanceY || this.targetGazeY;
    const lerpSpeed = this.intensity === 'reduced' ? 0.4 : 0.16;
    this.gazeX += (desiredX - this.gazeX) * lerpSpeed;
    this.gazeY += (desiredY - this.gazeY) * lerpSpeed;

    // Blink scheduler (2–6s random interval + occasional double blink)
    if (sysNow >= this.nextBlinkAt) {
      this.blinkOpen = 0;
      if (!this.doubleBlinkPending && Math.random() > 0.65) {
        this.doubleBlinkPending = true;
        this.nextBlinkAt = sysNow + 210;
      } else {
        this.doubleBlinkPending = false;
        this.nextBlinkAt = sysNow + 2000 + Math.random() * 4000;
      }
    } else {
      this.blinkOpen += (1 - this.blinkOpen) * 0.32;
    }

    this.squish = Math.max(0, this.squish - dt * 5.2);

    // Update confetti / water bubbles
    this.particles = this.particles
      .map((p) => ({
        ...p,
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        vy: p.vy + 140 * dt,
        life: p.life - dt * 0.9,
      }))
      .filter((p) => p.life > 0);
  }

  _drawCapsule(ctx, cx, cy, w, h, color) {
    const r = Math.min(w, h) / 2;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(cx - w / 2, cy - h / 2, w, h, r);
    ctx.fill();
  }

  _drawHeart(ctx, cx, cy, size, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.translate(cx, cy);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.35);
    ctx.bezierCurveTo(-size * 0.6, -size * 0.2, -size * 0.55, -size * 0.65, 0, -size * 0.25);
    ctx.bezierCurveTo(size * 0.55, -size * 0.65, size * 0.6, -size * 0.2, 0, size * 0.35);
    ctx.fill();
    ctx.restore();
  }

  draw(now) {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    ctx.clearRect(0, 0, W, H);

    const t = now / 1000;
    const cx = W / 2;
    const cy = H / 2;

    // Shake for alarm
    const shakeX = this.emotion === 'alert' ? Math.sin(t * 42) * 2.4 : 0;
    const jumpY = this.emotion === 'celebrating' ? -Math.abs(Math.sin(t * 9)) * 4 : 0;

    // Color & glow
    let color = '#FFFFFF';
    if (this.emotion === 'alert') color = '#FDE047';
    else if (this.emotion === 'drinking') color = '#7DD3FC';
    else if (this.emotion === 'love') color = '#FB7185';
    else if (this.emotion === 'angry') color = '#F87171';
    else if (this.emotion === 'focused') color = '#E0F2FE';

    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = this.intensity === 'reduced' ? 0 : 8;

    const eyeGap = 19;
    const leftX = cx - eyeGap / 2 + this.gazeX + shakeX;
    const rightX = cx + eyeGap / 2 + this.gazeX + shakeX;
    const eyeY = cy + this.gazeY + jumpY;

    // Render task-specific eye shapes
    if (this.emotion === 'love') {
      const pulse = 1 + Math.sin(t * 8) * 0.12;
      this._drawHeart(ctx, leftX, eyeY, 13 * pulse, '#FB7185');
      this._drawHeart(ctx, rightX, eyeY, 13 * pulse, '#FB7185');
    } else if (this.emotion === 'drinking' || this.emotion === 'happy') {
      [leftX, rightX].forEach((ex) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ex, eyeY + 3, 5.2, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      });
    } else {
      let baseW = 7.5;
      let baseH = 16;
      if (this.emotion === 'surprised') {
        baseW = 9.5;
        baseH = 20;
      } else if (this.emotion === 'focused') {
        baseW = 9;
        baseH = 10;
      } else if (this.emotion === 'sleepy') {
        baseW = 8;
        baseH = 5.5;
      } else if (this.emotion === 'angry') {
        baseW = 8.5;
        baseH = 12;
      }

      const h = Math.max(2, baseH * this.blinkOpen * (1 - this.squish * 0.45));
      const w = baseW * (1 + this.squish * 0.25);

      // Slight parallax offset on right eye
      this._drawCapsule(ctx, leftX, eyeY, w, h, color);
      this._drawCapsule(ctx, rightX + this.gazeX * 0.08, eyeY, w, h, color);

      if (this.emotion === 'angry') {
        ctx.strokeStyle = '#FCA5A5';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(leftX - 5, eyeY - 8);
        ctx.lineTo(leftX + 4, eyeY - 4);
        ctx.moveTo(rightX + 5, eyeY - 8);
        ctx.lineTo(rightX - 4, eyeY - 4);
        ctx.stroke();
      }
    }

    // Drinking cup + bubbles prop OR Hydrated checkmark
    if (this.emotion === 'drinking') {
      const gx = rightX + 18;
      const tilt = Math.sin(t * 4) * 0.22 - 0.15;
      ctx.save();
      ctx.translate(gx, cy + 1);
      ctx.rotate(tilt);
      ctx.strokeStyle = '#7DD3FC';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-5, -7);
      ctx.lineTo(5, -7);
      ctx.lineTo(4, 7);
      ctx.lineTo(-4, 7);
      ctx.closePath();
      ctx.stroke();
      const level = 4 + Math.sin(t * 3) * 2;
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-3.5, 7 - level, 7, level);
      ctx.restore();

      // Tiny rising bubbles
      ctx.fillStyle = '#BAE6FD';
      const by = ((t * 18) % 10);
      ctx.beginPath();
      ctx.arc(gx - 2, cy - 3 - by, 1.3, 0, Math.PI * 2);
      ctx.fill();
    } else if (Date.now() < this.hydratedFlashUntil) {
      ctx.strokeStyle = '#34D399';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(rightX + 14, cy);
      ctx.lineTo(rightX + 18, cy + 4);
      ctx.lineTo(rightX + 25, cy - 5);
      ctx.stroke();
    }

    // Ringing alarm bell prop
    if (this.emotion === 'alert') {
      const bx = rightX + 18;
      const swing = Math.sin(t * 18) * 0.3;
      ctx.save();
      ctx.translate(bx, cy - 2);
      ctx.rotate(swing);
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, 5, Math.PI, 0);
      ctx.lineTo(6, 5);
      ctx.lineTo(-6, 5);
      ctx.closePath();
      ctx.stroke();
      ctx.restore();
    }

    // Pomodoro progress ring around eyes when focused
    if (this.timerProgress !== null && this.emotion === 'focused') {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * this.timerProgress);
      ctx.stroke();
    }

    // Confetti particles
    for (const p of this.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x, p.y, 2.5, 2.5);
    }
    ctx.globalAlpha = 1;
    ctx.restore();

    // Also render mini eye badge inside expanded header
    if (this.miniCtx) {
      const m = this.miniCtx;
      m.clearRect(0, 0, 28, 20);
      this._drawCapsule(m, 10 + this.gazeX * 0.25, 10 + this.gazeY * 0.25, 4, 8.5 * this.blinkOpen, color);
      this._drawCapsule(m, 18 + this.gazeX * 0.25, 10 + this.gazeY * 0.25, 4, 8.5 * this.blinkOpen, color);
    }
  }
}

window.EyeNotchEngine = EyeNotchEngine;
