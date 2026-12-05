(() => {
  'use strict';

  /**
   * Volcanic palette & visual constants shared by canvas modules.
   */
  const THEME = Object.freeze({
    basaltTop: '#0a090d',
    basaltMid: '#141118',
    basaltLow: '#1d151a',
    pillarFar: '#110f15',
    pillarNear: '#19141d',
    pillarEdge: 'rgba(255, 134, 62, 0.14)',
    loomGrid: 'rgba(255, 168, 102, 0.045)',
    emberColors: ['#ffd485', '#ff9436', '#ff571a'],
  });

  const EMBER_COUNTS = Object.freeze({
    low: 18,
    medium: 36,
    high: 64,
  });

  /**
   * Chamber definitions driving Level Selection, HUD, and Victory/Failure overlays.
   */
  const CHAMBERS = Object.freeze([
    {
      id: 1,
      code: '01',
      name: 'Basalt Vault',
      difficulty: 'Calm',
      threadMax: 220,
      threadSample: 180,
      timeLimitSec: 120,
      timeSampleSec: 105,
      progressSample: 64,
      unlocked: true,
    },
    {
      id: 2,
      code: '02',
      name: 'Magma Loom',
      difficulty: 'Steady',
      threadMax: 200,
      threadSample: 152,
      timeLimitSec: 110,
      timeSampleSec: 88,
      progressSample: 48,
      unlocked: true,
    },
    {
      id: 3,
      code: '03',
      name: 'Obsidian Spire',
      difficulty: 'Focused',
      threadMax: 180,
      threadSample: 130,
      timeLimitSec: 95,
      timeSampleSec: 74,
      progressSample: 55,
      unlocked: true,
    },
    {
      id: 4,
      code: '04',
      name: 'Ember Conduit',
      difficulty: 'Intense',
      threadMax: 165,
      threadSample: 118,
      timeLimitSec: 90,
      timeSampleSec: 69,
      progressSample: 40,
      unlocked: true,
    },
    {
      id: 5,
      code: '05',
      name: 'Caldera Crucible',
      difficulty: 'Locked',
      threadMax: 150,
      threadSample: 150,
      timeLimitSec: 80,
      timeSampleSec: 80,
      progressSample: 0,
      unlocked: false,
    },
    {
      id: 6,
      code: '06',
      name: 'Core Nexus',
      difficulty: 'Locked',
      threadMax: 140,
      threadSample: 140,
      timeLimitSec: 75,
      timeSampleSec: 75,
      progressSample: 0,
      unlocked: false,
    },
  ]);

  function formatDuration(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const mins = String(Math.floor(safe / 60)).padStart(2, '0');
    const secs = String(safe % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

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
   */
  class AmbientBackdrop {
    /**
     * @param {{ emberDensity: string, lavaGlow: boolean, forgeAudio: boolean, reducedMotion: boolean }} settings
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
      const motionScale = this.settings.reducedMotion ? 0.22 : 1;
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
          { x: 0.05, y: 0.93 },
          { x: 0.19, y: 0.88 },
          { x: 0.31, y: 0.91 },
          { x: 0.43, y: 0.87 },
        ],
        [
          { x: 0.57, y: 0.88 },
          { x: 0.69, y: 0.91 },
          { x: 0.81, y: 0.87 },
          { x: 0.95, y: 0.92 },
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

        ctx.strokeStyle = `rgba(255, 87, 26, ${0.42 * pulse})`;
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 212, 133, ${0.85 * pulse})`;
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawForgeDais(ctx, w, h) {
      const cx = w * 0.5;
      const cy = h * 0.53;
      const ringRadius = Math.min(w, h) * 0.16;

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 148, 54, 0.16)';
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
   * Coordinates Main Menu, Level Selection, Settings, Game HUD, and Overlays.
   */
  class UIManager {
    /**
     * @param {{
     *   onSettingsChange: (settings: { emberDensity: string, lavaGlow: boolean, forgeAudio: boolean, reducedMotion: boolean }) => void
     * }} callbacks
     */
    constructor(callbacks) {
      this.callbacks = callbacks;
      this.body = document.body;
      this.hudArea = document.getElementById('hud-area');
      this.menuArea = document.getElementById('menu-area');
      this.levelGrid = document.getElementById('level-grid');
      this.panels = Array.from(document.querySelectorAll('[data-screen]'));

      this.els = {
        menuSelectedLevel: document.getElementById('menu-selected-level'),
        levelsPlayBadge: document.getElementById('levels-play-badge'),
        hudLevelNum: document.getElementById('hud-level-num'),
        hudLevelName: document.getElementById('hud-level-name'),
        hudThreadValue: document.getElementById('hud-thread-value'),
        hudThreadBar: document.getElementById('hud-thread-bar'),
        hudProgressValue: document.getElementById('hud-progress-value'),
        hudProgressBar: document.getElementById('hud-progress-bar'),
        hudTimer: document.getElementById('hud-timer'),
        hudResolution: document.getElementById('hud-resolution'),
        pauseLevelSubtitle: document.getElementById('pause-level-subtitle'),
        victorySubtitle: document.getElementById('victory-subtitle'),
        victoryTime: document.getElementById('victory-stat-time'),
        victoryThread: document.getElementById('victory-stat-thread'),
        victoryProgress: document.getElementById('victory-stat-progress'),
        victoryNextBtn: document.getElementById('btn-next-level'),
        victoryNextMeta: document.getElementById('victory-next-meta'),
        failureSubtitle: document.getElementById('failure-subtitle'),
        failureProgress: document.getElementById('failure-stat-progress'),
        failureTime: document.getElementById('failure-stat-time'),
        failureThread: document.getElementById('failure-stat-thread'),
      };

      this.state = 'menu'; // 'menu' | 'stage' | 'overlay'
      this.activeScreen = 'title';
      this.screenHistory = [];
      this.selectedChamberId = CHAMBERS[0].id;

      this.settings = {
        emberDensity: 'medium',
        lavaGlow: true,
        forgeAudio: true,
        reducedMotion: false,
      };

      this._boundClick = (event) => this._handleClick(event);
      this._boundChange = (event) => this._handleSettingChange(event);
      this._boundKeyDown = (event) => this._handleKeyDown(event);
    }

    init() {
      this._renderLevelGrid();
      this._syncChamberUI();

      document.addEventListener('click', this._boundClick);
      document.addEventListener('change', this._boundChange);
      window.addEventListener('keydown', this._boundKeyDown);
      this._syncView();
    }

    getSelectedChamber() {
      return CHAMBERS.find((c) => c.id === this.selectedChamberId) || CHAMBERS[0];
    }

    selectChamber(chamberId) {
      const target = CHAMBERS.find((c) => c.id === chamberId);
      if (!target || !target.unlocked) return;

      this.selectedChamberId = target.id;
      this._renderLevelGrid();
      this._syncChamberUI();
    }

    updateResolution(width, height) {
      if (this.els.hudResolution) {
        this.els.hudResolution.textContent = `${width} × ${height}`;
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
        this.activeScreen = this.state === 'overlay' ? 'pause' : 'title';
      }
      this._syncView();
    }

    _enterChamberStage() {
      this.screenHistory = [];
      this._syncChamberUI();
      this.setState('stage');
    }

    _openOverlay(screenName) {
      this.screenHistory = [];
      this._syncChamberUI();
      this.setState('overlay', screenName);
    }

    _advanceToNextChamber() {
      const currentIdx = CHAMBERS.findIndex((c) => c.id === this.selectedChamberId);
      const next = CHAMBERS[currentIdx + 1];
      if (next && next.unlocked) {
        this.selectChamber(next.id);
        this._enterChamberStage();
      } else {
        this.screenHistory = [];
        this.setState('menu', 'levels');
      }
    }

    _renderLevelGrid() {
      if (!this.levelGrid) return;
      this.levelGrid.innerHTML = '';

      for (let i = 0; i < CHAMBERS.length; i += 1) {
        const chamber = CHAMBERS[i];
        const isSelected = chamber.id === this.selectedChamberId;

        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'level-card';
        if (isSelected) card.classList.add('is-selected');
        if (!chamber.unlocked) card.classList.add('is-locked');

        card.disabled = !chamber.unlocked;
        card.dataset.chamberId = String(chamber.id);
        card.setAttribute('role', 'option');
        card.setAttribute('aria-selected', String(isSelected));

        card.innerHTML = `
          <div class="level-card__top">
            <span class="level-card__num">${chamber.code}</span>
            <span class="level-card__tag">${chamber.difficulty}</span>
          </div>
          <h3 class="level-card__name">${chamber.name}</h3>
          <div class="level-card__meta">
            <span>${chamber.threadMax} m spool</span>
            <span>${formatDuration(chamber.timeLimitSec)}</span>
          </div>
        `;

        this.levelGrid.appendChild(card);
      }
    }

    _syncChamberUI() {
      const chamber = this.getSelectedChamber();
      const label = `${chamber.code} · ${chamber.name}`;
      const threadPct = Math.round((chamber.threadSample / chamber.threadMax) * 100);

      if (this.els.menuSelectedLevel) this.els.menuSelectedLevel.textContent = label;
      if (this.els.levelsPlayBadge) this.els.levelsPlayBadge.textContent = chamber.code;

      if (this.els.hudLevelNum) this.els.hudLevelNum.textContent = chamber.code;
      if (this.els.hudLevelName) this.els.hudLevelName.textContent = chamber.name;

      if (this.els.hudThreadValue) {
        this.els.hudThreadValue.textContent = `${chamber.threadSample} m`;
      }
      if (this.els.hudThreadBar) {
        this.els.hudThreadBar.style.width = `${threadPct}%`;
        const parent = this.els.hudThreadBar.parentElement;
        if (parent) parent.setAttribute('aria-valuenow', String(threadPct));
      }

      if (this.els.hudProgressValue) {
        this.els.hudProgressValue.textContent = `${chamber.progressSample}%`;
      }
      if (this.els.hudProgressBar) {
        this.els.hudProgressBar.style.width = `${chamber.progressSample}%`;
        const parent = this.els.hudProgressBar.parentElement;
        if (parent) parent.setAttribute('aria-valuenow', String(chamber.progressSample));
      }

      if (this.els.hudTimer) {
        this.els.hudTimer.textContent = formatDuration(chamber.timeSampleSec);
      }

      if (this.els.pauseLevelSubtitle) this.els.pauseLevelSubtitle.textContent = label;

      // Victory overlay fields
      if (this.els.victorySubtitle) {
        this.els.victorySubtitle.textContent = `${label} forged cleanly.`;
      }
      if (this.els.victoryTime) {
        this.els.victoryTime.textContent = formatDuration(
          Math.max(12, chamber.timeLimitSec - chamber.timeSampleSec + 42)
        );
      }
      if (this.els.victoryThread) {
        this.els.victoryThread.textContent = `${Math.round(chamber.threadSample * 0.4)} m`;
      }
      if (this.els.victoryProgress) {
        this.els.victoryProgress.textContent = '100%';
      }

      const nextChamber = CHAMBERS.find((c) => c.id === chamber.id + 1);
      if (this.els.victoryNextBtn && this.els.victoryNextMeta) {
        const hasUnlockedNext = Boolean(nextChamber && nextChamber.unlocked);
        this.els.victoryNextBtn.disabled = !hasUnlockedNext;
        this.els.victoryNextMeta.textContent = hasUnlockedNext
          ? `${nextChamber.code} · ${nextChamber.name}`
          : 'All Unlocked Cleared';
      }

      // Failure overlay fields
      if (this.els.failureSubtitle) {
        this.els.failureSubtitle.textContent = `${label} collapsed before the lattice could lock.`;
      }
      if (this.els.failureProgress) {
        this.els.failureProgress.textContent = `${chamber.progressSample}%`;
      }
      if (this.els.failureTime) {
        this.els.failureTime.textContent = formatDuration(chamber.timeSampleSec);
      }
      if (this.els.failureThread) {
        this.els.failureThread.textContent = '0 m';
      }
    }

    _handleClick(event) {
      if (!(event.target instanceof Element)) return;

      const chamberCard = event.target.closest('[data-chamber-id]');
      if (chamberCard) {
        const id = Number(chamberCard.dataset.chamberId);
        this.selectChamber(id);
        return;
      }

      const screenTrigger = event.target.closest('[data-screen-target]');
      if (screenTrigger) {
        this.openScreen(screenTrigger.dataset.screenTarget);
        return;
      }

      const actionTrigger = event.target.closest('[data-action]');
      if (!actionTrigger) return;

      const action = actionTrigger.dataset.action;
      if (action === 'play' || action === 'restart') {
        this._enterChamberStage();
      } else if (action === 'pause') {
        this._openOverlay('pause');
      } else if (action === 'resume') {
        this.screenHistory = [];
        this.setState('stage');
      } else if (action === 'preview-victory') {
        this._openOverlay('victory');
      } else if (action === 'preview-failure') {
        this._openOverlay('failure');
      } else if (action === 'next-level') {
        this._advanceToNextChamber();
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
        this._openOverlay('pause');
      } else if (this.state === 'overlay') {
        if (this.screenHistory.length > 0) {
          this.goBack();
        } else if (this.activeScreen === 'pause') {
          this.setState('stage');
        }
      } else if (this.state === 'menu' && this.activeScreen !== 'title') {
        this.goBack();
      }
    }

    _syncView() {
      this.body.dataset.state = this.state;

      const showHud = this.state === 'stage' || this.state === 'overlay';
      const showMenu = this.state === 'menu' || this.state === 'overlay';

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
