(() => {
  'use strict';

  /**
   * Volcanic palette & visual constants shared by canvas modules.
   */
  const THEME = Object.freeze({
    basaltTop: '#0b0a0e',
    basaltMid: '#151219',
    basaltLow: '#1d161b',
    pillarFar: '#121016',
    pillarNear: '#19151d',
    pillarEdge: 'rgba(255, 134, 62, 0.12)',
    loomGrid: 'rgba(255, 168, 102, 0.045)',
    lavaCore: '#ffd280',
    lavaBright: '#ff7a29',
    lavaDeep: '#8f1f0c',
    emberColors: ['#ffd07b', '#ff8a2b', '#ff561a'],
  });

  const EMBER_COUNTS = Object.freeze({
    low: 18,
    medium: 36,
    high: 64,
  });

  /**
   * Manages responsive Canvas sizing, HiDPI scaling, and viewport callbacks.
   */
  class CanvasStage {
    /**
     * @param {HTMLCanvasElement} canvas
     * @param {HTMLElement} frame
     * @param {(width: number, height: number) => void} [onResize]
     */
    constructor(canvas, frame, onResize) {
      this.canvas = canvas;
      this.frame = frame;
      this.ctx = canvas.getContext('2d');
      this.onResize = onResize;

      this.width = 1280;
      this.height = 720;
      this.dpr = 1;

      this._resizeObserver = null;
      this._boundResize = () => this.resize();
    }

    init() {
      if (!this.ctx) {
        throw new Error('2D Canvas context could not be initialized.');
      }

      this.resize();

      if (typeof ResizeObserver === 'function') {
        this._resizeObserver = new ResizeObserver(this._boundResize);
        this._resizeObserver.observe(this.frame);
      }
      window.addEventListener('resize', this._boundResize);
    }

    resize() {
      const rect = this.frame.getBoundingClientRect();
      const cssWidth = Math.max(320, Math.floor(rect.width));
      const cssHeight = Math.max(180, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      this.width = cssWidth;
      this.height = cssHeight;
      this.dpr = dpr;

      this.canvas.width = Math.round(cssWidth * dpr);
      this.canvas.height = Math.round(cssHeight * dpr);

      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (typeof this.onResize === 'function') {
        this.onResize(this.width, this.height);
      }
    }

    destroy() {
      if (this._resizeObserver) {
        this._resizeObserver.disconnect();
        this._resizeObserver = null;
      }
      window.removeEventListener('resize', this._boundResize);
    }
  }

  /**
   * Renders the non-interactive volcanic underground atmosphere on the Canvas.
   * Contains no gameplay logic.
   */
  class AmbientBackdrop {
    /**
     * @param {{ emberDensity: string, lavaGlow: boolean, reducedMotion: boolean }} settings
     */
    constructor(settings) {
      this.settings = settings;
      this.width = 1280;
      this.height = 720;
      this.time = 0;

      this.embers = [];
      this.basaltColumns = [];
      this.fissures = [];

      this._rebuildGeometry();
      this._syncEmberPool();
    }

    setDimensions(width, height) {
      this.width = width;
      this.height = height;
      this._rebuildGeometry();
    }

    applySettings(nextSettings) {
      const densityChanged = this.settings.emberDensity !== nextSettings.emberDensity;
      this.settings = { ...nextSettings };
      if (densityChanged) {
        this._syncEmberPool();
      }
    }

    update(dt) {
      const motionScale = this.settings.reducedMotion ? 0.25 : 1;
      const step = dt * motionScale;
      this.time += step;

      for (let i = 0; i < this.embers.length; i += 1) {
        const ember = this.embers[i];
        ember.y -= ember.speedY * step;
        ember.x += Math.sin(this.time * ember.swayFreq + ember.phase) * ember.swayAmp * step;

        if (ember.y < -0.06) {
          this._resetEmber(ember, false);
        }
      }
    }

    render(ctx) {
      const w = this.width;
      const h = this.height;

      this._drawCavernBackground(ctx, w, h);
      this._drawBasaltColumns(ctx, w, h);
      this._drawLoomLattice(ctx, w, h);
      this._drawMagmaFissures(ctx, w, h);
      this._drawForgeDais(ctx, w, h);
      this._drawEmbers(ctx, w, h);
    }

    _rebuildGeometry() {
      this.basaltColumns = [
        { x: 0.04, width: 0.07, height: 0.68, layer: 'far' },
        { x: 0.14, width: 0.055, height: 0.54, layer: 'near' },
        { x: 0.24, width: 0.045, height: 0.42, layer: 'far' },
        { x: 0.72, width: 0.05, height: 0.46, layer: 'far' },
        { x: 0.81, width: 0.065, height: 0.58, layer: 'near' },
        { x: 0.90, width: 0.075, height: 0.72, layer: 'far' },
      ];

      this.fissures = [
        [
          { x: 0.06, y: 0.93 },
          { x: 0.19, y: 0.88 },
          { x: 0.31, y: 0.91 },
          { x: 0.43, y: 0.87 },
        ],
        [
          { x: 0.57, y: 0.88 },
          { x: 0.69, y: 0.91 },
          { x: 0.81, y: 0.87 },
          { x: 0.94, y: 0.92 },
        ],
      ];
    }

    _syncEmberPool() {
      const targetCount = EMBER_COUNTS[this.settings.emberDensity] || EMBER_COUNTS.medium;
      while (this.embers.length < targetCount) {
        const ember = {};
        this._resetEmber(ember, true);
        this.embers.push(ember);
      }
      if (this.embers.length > targetCount) {
        this.embers.length = targetCount;
      }
    }

    _resetEmber(ember, scatterY) {
      ember.x = Math.random();
      ember.y = scatterY ? Math.random() : 1.03 + Math.random() * 0.08;
      ember.radius = 1.1 + Math.random() * 2.2;
      ember.speedY = 0.035 + Math.random() * 0.065;
      ember.swayFreq = 0.8 + Math.random() * 1.4;
      ember.swayAmp = 0.008 + Math.random() * 0.016;
      ember.phase = Math.random() * Math.PI * 2;
      ember.alpha = 0.35 + Math.random() * 0.55;
      ember.color =
        THEME.emberColors[Math.floor(Math.random() * THEME.emberColors.length)];
    }

    _drawCavernBackground(ctx, w, h) {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, THEME.basaltTop);
      bg.addColorStop(0.58, THEME.basaltMid);
      bg.addColorStop(1, THEME.basaltLow);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      if (this.settings.lavaGlow) {
        const pulse = 0.85 + Math.sin(this.time * 1.1) * 0.15;
        const glow = ctx.createRadialGradient(
          w * 0.5,
          h * 1.02,
          w * 0.04,
          w * 0.5,
          h * 0.96,
          w * 0.55
        );
        glow.addColorStop(0, `rgba(255, 112, 36, ${0.24 * pulse})`);
        glow.addColorStop(0.45, `rgba(176, 42, 14, ${0.12 * pulse})`);
        glow.addColorStop(1, 'rgba(17, 15, 20, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
      }
    }

    _drawBasaltColumns(ctx, w, h) {
      for (let i = 0; i < this.basaltColumns.length; i += 1) {
        const col = this.basaltColumns[i];
        const x = col.x * w;
        const cw = col.width * w;
        const ch = col.height * h;
        const topY = h - ch;

        ctx.fillStyle = col.layer === 'near' ? THEME.pillarNear : THEME.pillarFar;
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + cw * 0.08, topY + ch * 0.06);
        ctx.lineTo(x + cw * 0.52, topY);
        ctx.lineTo(x + cw * 0.94, topY + ch * 0.08);
        ctx.lineTo(x + cw, h);
        ctx.closePath();
        ctx.fill();

        if (col.layer === 'near') {
          ctx.strokeStyle = THEME.pillarEdge;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + cw * 0.52, topY);
          ctx.lineTo(x + cw * 0.52, h);
          ctx.stroke();
        }
      }
    }

    _drawLoomLattice(ctx, w, h) {
      ctx.save();
      ctx.strokeStyle = THEME.loomGrid;
      ctx.lineWidth = 1;

      const spacing = Math.max(44, Math.round(w / 22));
      for (let x = spacing; x < w; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }

      for (let y = spacing; y < h; y += spacing) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawMagmaFissures(ctx, w, h) {
      ctx.save();
      const pulse = this.settings.lavaGlow
        ? 0.72 + Math.sin(this.time * 1.6) * 0.28
        : 0.35;

      for (let i = 0; i < this.fissures.length; i += 1) {
        const points = this.fissures[i];
        ctx.beginPath();
        ctx.moveTo(points[0].x * w, points[0].y * h);
        for (let j = 1; j < points.length; j += 1) {
          ctx.lineTo(points[j].x * w, points[j].y * h);
        }

        ctx.strokeStyle = `rgba(255, 86, 26, ${0.42 * pulse})`;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 208, 123, ${0.85 * pulse})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawForgeDais(ctx, w, h) {
      const cx = w * 0.5;
      const cy = h * 0.54;
      const ringRadius = Math.min(w, h) * 0.16;

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 138, 43, 0.16)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
      ctx.setLineDash([5, 7]);
      ctx.beginPath();
      ctx.arc(cx, cy, ringRadius * 1.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    _drawEmbers(ctx, w, h) {
      ctx.save();
      for (let i = 0; i < this.embers.length; i += 1) {
        const ember = this.embers[i];
        const px = ember.x * w;
        const py = ember.y * h;

        ctx.globalAlpha = ember.alpha;
        ctx.fillStyle = ember.color;
        ctx.beginPath();
        ctx.arc(px, py, ember.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /**
   * Coordinates DOM transitions between dedicated Menu and HUD regions.
   */
  class UIManager {
    /**
     * @param {{
     *   onSettingsChange: (settings: { emberDensity: string, lavaGlow: boolean, reducedMotion: boolean }) => void
     * }} callbacks
     */
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.body = document.body;
      this.hudArea = document.getElementById('hud-area');
      this.menuArea = document.getElementById('menu-area');
      this.resolutionEl = document.getElementById('hud-resolution');
      this.panels = Array.from(document.querySelectorAll('[data-screen]'));

      this.state = 'menu'; // 'menu' | 'stage' | 'pause'
      this.activeScreen = 'title';
      this.screenHistory = [];

      this.settings = {
        emberDensity: 'medium',
        lavaGlow: true,
        reducedMotion: false,
      };

      this._boundClick = (event) => this._handleClick(event);
      this._boundChange = (event) => this._handleSettingChange(event);
      this._boundKeyDown = (event) => this._handleKeyDown(event);
    }

    init() {
      document.addEventListener('click', this._boundClick);
      document.addEventListener('change', this._boundChange);
      window.addEventListener('keydown', this._boundKeyDown);
      this._syncView();
    }

    updateResolution(width, height) {
      if (this.resolutionEl) {
        this.resolutionEl.textContent = `${width} × ${height}`;
      }
    }

    setState(nextState, screenName) {
      this.state = nextState;
      if (screenName) {
        this.activeScreen = screenName;
      }
      this._syncView();
    }

    openScreen(screenName) {
      if (this.activeScreen && this.activeScreen !== screenName) {
        this.screenHistory.push(this.activeScreen);
      }
      this.activeScreen = screenName;
      this._syncView();
    }

    goBack() {
      const previous = this.screenHistory.pop();
      if (previous) {
        this.activeScreen = previous;
      } else {
        this.activeScreen = this.state === 'pause' ? 'pause' : 'title';
      }
      this._syncView();
    }

    _handleClick(event) {
      if (!(event.target instanceof Element)) return;

      const screenTrigger = event.target.closest('[data-screen-target]');
      if (screenTrigger) {
        this.openScreen(screenTrigger.dataset.screenTarget);
        return;
      }

      const actionTrigger = event.target.closest('[data-action]');
      if (!actionTrigger) return;

      const action = actionTrigger.dataset.action;
      if (action === 'enter-stage') {
        this.screenHistory = [];
        this.setState('stage');
      } else if (action === 'pause') {
        this.screenHistory = [];
        this.setState('pause', 'pause');
      } else if (action === 'resume') {
        this.screenHistory = [];
        this.setState('stage');
      } else if (action === 'exit-to-title') {
        this.screenHistory = [];
        this.setState('menu', 'title');
      } else if (action === 'back') {
        this.goBack();
      }
    }

    _handleSettingChange(event) {
      if (!(event.target instanceof Element)) return;
      const input = event.target.closest('[data-setting]');
      if (!input) return;

      const key = input.dataset.setting;
      const value = input.type === 'checkbox' ? Boolean(input.checked) : input.value;
      this.settings = { ...this.settings, [key]: value };

      this.body.classList.toggle('reduced-motion', Boolean(this.settings.reducedMotion));

      if (typeof this.callbacks.onSettingsChange === 'function') {
        this.callbacks.onSettingsChange(this.settings);
      }
    }

    _handleKeyDown(event) {
      if (event.key !== 'Escape') return;

      if (this.state === 'stage') {
        this.screenHistory = [];
        this.setState('pause', 'pause');
      } else if (this.state === 'pause') {
        if (this.activeScreen !== 'pause') {
          this.goBack();
        } else {
          this.screenHistory = [];
          this.setState('stage');
        }
      } else if (this.state === 'menu' && this.activeScreen !== 'title') {
        this.goBack();
      }
    }

    _syncView() {
      this.body.dataset.state = this.state;

      const showHud = this.state === 'stage' || this.state === 'pause';
      const showMenu = this.state === 'menu' || this.state === 'pause';

      if (this.hudArea) {
        this.hudArea.setAttribute('aria-hidden', String(!showHud));
      }
      if (this.menuArea) {
        this.menuArea.setAttribute('aria-hidden', String(!showMenu));
      }

      for (let i = 0; i < this.panels.length; i += 1) {
        const panel = this.panels[i];
        const isCurrent = showMenu && panel.dataset.screen === this.activeScreen;
        panel.hidden = !isCurrent;
        panel.classList.toggle('is-active', isCurrent);
      }
    }

    destroy() {
      document.removeEventListener('click', this._boundClick);
      document.removeEventListener('change', this._boundChange);
      window.removeEventListener('keydown', this._boundKeyDown);
    }
  }

  /**
   * Application shell managing the animation loop and module wiring.
   */
  class VolcanicThreadworksApp {
    constructor() {
      this.ui = null;
      this.backdrop = null;
      this.stage = null;
      this.rafId = null;
      this.lastTimestamp = 0;
    }

    init() {
      const canvas = document.getElementById('game-canvas');
      const frame = document.getElementById('canvas-frame');

      if (!canvas || !frame) {
        throw new Error('Required canvas stage elements are missing from DOM.');
      }

      this.ui = new UIManager({
        onSettingsChange: (nextSettings) => {
          if (this.backdrop) {
            this.backdrop.applySettings(nextSettings);
          }
        },
      });

      this.backdrop = new AmbientBackdrop(this.ui.settings);

      this.stage = new CanvasStage(canvas, frame, (width, height) => {
        this.backdrop.setDimensions(width, height);
        this.ui.updateResolution(width, height);
      });

      this.ui.init();
      this.stage.init();
      this.start();
    }

    start() {
      if (this.rafId !== null) return;
      this.lastTimestamp = performance.now();

      const loop = (timestamp) => {
        const dt = Math.min(0.05, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
        this.lastTimestamp = timestamp;

        this.backdrop.update(dt);
        this.backdrop.render(this.stage.ctx);

        this.rafId = window.requestAnimationFrame(loop);
      };

      this.rafId = window.requestAnimationFrame(loop);
    }

    destroy() {
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      if (this.stage) this.stage.destroy();
      if (this.ui) this.ui.destroy();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    const app = new VolcanicThreadworksApp();
    app.init();
    window.VolcanicThreadworks = app;
  });
})();
