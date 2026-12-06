(() => {
  'use strict';

  const GAME_VERSION = '1.0.0';
  const LOGICAL_WIDTH = 1280;
  const LOGICAL_HEIGHT = 720;
  const PIXELS_PER_METER = 10;
  const PLAY_BOUNDS = Object.freeze({
    minX: 46,
    maxX: 1234,
    minY: 108,
    maxY: 644,
  });

  const PEG_STEP = Math.PI / 10; // 18 deg per wrap peg
  const FOG_LOOK_TIMES = Object.freeze([1.0, 1.7, 2.3]);
  const CHEVRON_OFFSETS = Object.freeze([-Math.PI * 0.5, Math.PI * 0.5]);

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
    loomGrid: 'rgba(255, 168, 102, 0.04)',
    emberColors: ['#ffd485', '#ff9436', '#ff571a'],
    threadCalm: '#ffd485',
    threadWarn: '#ff8a2b',
    threadDanger: '#ff3d24',
  });

  const EMBER_COUNTS = Object.freeze({
    low: 18,
    medium: 36,
    high: 64,
  });

  /**
   * 10 playable subterranean chambers with progressive patterns, objectives,
   * thread budgets, tension ceilings, and drifting fog intensities.
   */
  const CHAMBERS = [
    {
      id: 1,
      code: '01',
      name: 'Basalt Vault',
      patternName: 'Twin Crest Seam',
      objective: 'Wind 1 full turn around 01 West Spool, then 02 East Spool.',
      instructions: 'Drag to guide the shuttle: loop once around 01 West Spool (either way), then 02 East Spool.',
      difficulty: 'Calm',
      threadMax: 300,
      timeLimitSec: 120,
      maxTensionPct: 100,
      unlocked: true,
      fog: { label: 'Trace Mist', count: 1, speed: 24, maxOpacity: 0.14, maxOcclusion: 0.18, rx: 145, ry: 95 },
      origin: { x: 640, y: 585 },
      bobbins: [
        { id: 'b1', label: 'West Spool', x: 420, y: 345, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'ANY' },
        { id: 'b2', label: 'East Spool', x: 860, y: 345, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'ANY' },
      ],
      pattern: [
        { bobbinId: 'b1', dir: 'ANY', wraps: 1, label: 'West Spool' },
        { bobbinId: 'b2', dir: 'ANY', wraps: 1, label: 'East Spool' },
      ],
      pillars: [
        { x: 640, y: 365, r: 34 },
      ],
      vents: [],
    },
    {
      id: 2,
      code: '02',
      name: 'Magma Loom',
      patternName: 'Serpent Weave',
      objective: 'Complete the 4-bobbin Serpent Weave following each CW / CCW arrow.',
      instructions: 'Match each bobbin direction (CW then CCW) across all 4 spools in order, steering around the pillars.',
      difficulty: 'Steady',
      threadMax: 380,
      timeLimitSec: 135,
      maxTensionPct: 100,
      unlocked: false,
      fog: { label: 'Light Drift', count: 2, speed: 30, maxOpacity: 0.22, maxOcclusion: 0.28, rx: 165, ry: 110 },
      origin: { x: 190, y: 565 },
      bobbins: [
        { id: 'b1', label: 'West Loom', x: 390, y: 275, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CW' },
        { id: 'b2', label: 'Lower Arch', x: 615, y: 485, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CCW' },
        { id: 'b3', label: 'Upper Arch', x: 840, y: 260, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CW' },
        { id: 'b4', label: 'East Loom', x: 1065, y: 470, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CCW' },
      ],
      pattern: [
        { bobbinId: 'b1', dir: 'CW', wraps: 1, label: 'West Loom' },
        { bobbinId: 'b2', dir: 'CCW', wraps: 1, label: 'Lower Arch' },
        { bobbinId: 'b3', dir: 'CW', wraps: 1, label: 'Upper Arch' },
        { bobbinId: 'b4', dir: 'CCW', wraps: 1, label: 'East Loom' },
      ],
      pillars: [
        { x: 505, y: 375, r: 28 },
        { x: 950, y: 365, r: 28 },
      ],
      vents: [],
    },
    {
      id: 3,
      code: '03',
      name: 'Obsidian Spire',
      patternName: 'Caldera Crown',
      objective: 'Weave the 4-node Caldera Crown (with 2x apex coils) below 84% tension.',
      instructions: 'Tighter 84% tension limit! Steer smoothly past all 3 pillars and double-wrap both crown spires.',
      difficulty: 'Focused',
      threadMax: 315,
      timeLimitSec: 110,
      maxTensionPct: 84,
      tensionScale: 1.2,
      unlocked: false,
      fog: { label: 'Light Drift', count: 2, speed: 32, maxOpacity: 0.24, maxOcclusion: 0.28, rx: 165, ry: 112 },
      origin: { x: 640, y: 595 },
      bobbins: [
        { id: 'b1', label: 'West Flank', x: 345, y: 445, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CCW' },
        { id: 'b2', label: 'West Crown', x: 495, y: 220, coreR: 27, collarR: 47, requiredWraps: 2, dir: 'CW' },
        { id: 'b3', label: 'East Crown', x: 785, y: 220, coreR: 27, collarR: 47, requiredWraps: 2, dir: 'CCW' },
        { id: 'b4', label: 'East Flank', x: 935, y: 445, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CW' },
      ],
      pattern: [
        { bobbinId: 'b1', dir: 'CCW', wraps: 1, label: 'West Flank' },
        { bobbinId: 'b2', dir: 'CW', wraps: 2, label: 'West Crown' },
        { bobbinId: 'b3', dir: 'CCW', wraps: 2, label: 'East Crown' },
        { bobbinId: 'b4', dir: 'CW', wraps: 1, label: 'East Flank' },
      ],
      pillars: [
        { x: 505, y: 420, r: 30 },
        { x: 775, y: 420, r: 30 },
        { x: 640, y: 325, r: 32 },
      ],
      vents: [],
    },
    {
      id: 4,
      code: '04',
      name: 'Ember Conduit',
      patternName: 'Cross Conduit',
      objective: 'Navigate moving ash-fog and 2 crusting magma vents under 82% tension.',
      instructions: 'Moving ash-fog dims targets and crusting vents spike heat — watch approach rings and keep clear!',
      difficulty: 'Intense',
      threadMax: 345,
      timeLimitSec: 120,
      maxTensionPct: 82,
      tensionScale: 1.25,
      unlocked: false,
      fog: { label: 'Moving Ash-Fog', count: 4, speed: 58, maxOpacity: 0.62, maxOcclusion: 0.80, rx: 210, ry: 142 },
      origin: { x: 180, y: 375 },
      bobbins: [
        { id: 'b1', label: 'Upper Gate', x: 425, y: 220, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CW' },
        { id: 'b2', label: 'Lower Gate', x: 425, y: 520, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CCW' },
        { id: 'b3', label: 'High Core', x: 855, y: 220, coreR: 27, collarR: 47, requiredWraps: 2, dir: 'CCW' },
        { id: 'b4', label: 'Low Core', x: 855, y: 520, coreR: 27, collarR: 47, requiredWraps: 2, dir: 'CW' },
      ],
      pattern: [
        { bobbinId: 'b1', dir: 'CW', wraps: 1, label: 'Upper Gate' },
        { bobbinId: 'b2', dir: 'CCW', wraps: 1, label: 'Lower Gate' },
        { bobbinId: 'b3', dir: 'CCW', wraps: 2, label: 'High Core' },
        { bobbinId: 'b4', dir: 'CW', wraps: 2, label: 'Low Core' },
      ],
      pillars: [
        { x: 640, y: 370, r: 36 },
        { x: 1060, y: 370, r: 30 },
      ],
      vents: [
        { x: 640, y: 200, r: 25 },
        { x: 640, y: 540, r: 25 },
      ],
    },
    {
      id: 5,
      code: '05',
      name: 'Caldera Crucible',
      patternName: 'Dual Crucible Seams',
      objective: 'Complete two connected seam patterns (Outer Triad + Inner Bridge) under 80% tension.',
      instructions: 'Pattern I (01–03) seals the outer triad, then Pattern II (04–06) laces back through the core!',
      difficulty: 'Crucible',
      threadMax: 410,
      timeLimitSec: 135,
      maxTensionPct: 80,
      tensionScale: 1.3,
      unlocked: false,
      fog: { label: 'Thick Veil', count: 4, speed: 60, maxOpacity: 0.64, maxOcclusion: 0.80, rx: 212, ry: 144 },
      origin: { x: 640, y: 600 },
      bobbins: [
        { id: 'b1', label: 'West Anvil', x: 330, y: 455, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CW' },
        { id: 'b2', label: 'North Anvil', x: 640, y: 205, coreR: 27, collarR: 47, requiredWraps: 1, dir: 'CCW' },
        { id: 'b3', label: 'East Anvil', x: 950, y: 455, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CW' },
        { id: 'b4', label: 'Heart Core', x: 640, y: 415, coreR: 27, collarR: 47, requiredWraps: 2, dir: 'CCW' },
      ],
      pattern: [
        { bobbinId: 'b1', dir: 'CW', wraps: 1, label: 'West Anvil', group: 1 },
        { bobbinId: 'b2', dir: 'CCW', wraps: 1, label: 'North Anvil', group: 1 },
        { bobbinId: 'b3', dir: 'CW', wraps: 1, label: 'East Anvil', group: 1 },
        { bobbinId: 'b4', dir: 'CCW', wraps: 2, label: 'Heart Core', group: 2 },
        { bobbinId: 'b2', dir: 'CW', wraps: 1, label: 'North Anvil', group: 2 },
        { bobbinId: 'b1', dir: 'CCW', wraps: 1, label: 'West Anvil', group: 2 },
      ],
      pillars: [
        { x: 465, y: 245, r: 28 },
        { x: 815, y: 245, r: 28 },
      ],
      vents: [
        { x: 485, y: 505, r: 24 },
        { x: 795, y: 505, r: 24 },
      ],
    },
    {
      id: 6,
      code: '06',
      name: 'Basalt Archway',
      patternName: 'Archway Lock',
      objective: 'Weave 5 complex archway coils through dense moving fog (76% max tension, 360 m spool).',
      instructions: 'Tight 360 m spool & 76% tension limit! Watch fog warning rings before target indicators dim.',
      difficulty: 'Tempest',
      threadMax: 360,
      timeLimitSec: 120,
      maxTensionPct: 76,
      tensionScale: 1.36,
      unlocked: false,
      fog: { label: 'Dense Shroud', count: 5, speed: 66, maxOpacity: 0.72, maxOcclusion: 0.86, rx: 218, ry: 148 },
      origin: { x: 175, y: 555 },
      bobbins: [
        { id: 'b1', label: 'West Pier', x: 340, y: 275, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CCW' },
        { id: 'b2', label: 'Left Keystone', x: 565, y: 205, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CW' },
        { id: 'b3', label: 'Right Keystone', x: 805, y: 205, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CCW' },
        { id: 'b4', label: 'East Pier', x: 1035, y: 345, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CW' },
        { id: 'b5', label: 'Arch Hearth', x: 825, y: 515, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CCW' },
      ],
      pattern: [
        { bobbinId: 'b1', dir: 'CCW', wraps: 1, label: 'West Pier', group: 1 },
        { bobbinId: 'b2', dir: 'CW', wraps: 2, label: 'Left Keystone', group: 1 },
        { bobbinId: 'b3', dir: 'CCW', wraps: 2, label: 'Right Keystone', group: 1 },
        { bobbinId: 'b4', dir: 'CW', wraps: 2, label: 'East Pier', group: 2 },
        { bobbinId: 'b5', dir: 'CCW', wraps: 1, label: 'Arch Hearth', group: 2 },
      ],
      pillars: [
        { x: 465, y: 405, r: 30 },
        { x: 700, y: 375, r: 32 },
        { x: 935, y: 455, r: 26 },
      ],
      vents: [
        { x: 565, y: 515, r: 24 },
        { x: 925, y: 215, r: 23 },
      ],
    },
    {
      id: 7,
      code: '07',
      name: 'Magma Hourglass',
      patternName: 'Hourglass Knot',
      objective: 'Thread the 5-bobbin hourglass crossover (75% max tension, 410 m spool).',
      instructions: 'Cross through the central Neck Fulcrum twice in opposite directions without snagging the neck pillars.',
      fx: 'hourglass-vortex',
      difficulty: 'Peril',
      threadMax: 410,
      timeLimitSec: 130,
      maxTensionPct: 75,
      tensionScale: 1.38,
      unlocked: false,
      fog: { label: 'Ash Surge', count: 5, speed: 68, maxOpacity: 0.74, maxOcclusion: 0.87, rx: 220, ry: 150 },
      origin: { x: 640, y: 595 },
      bobbins: [
        { id: 'b1', label: 'SW Basin', x: 365, y: 490, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CW' },
        { id: 'b2', label: 'SE Basin', x: 915, y: 490, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CW' },
        { id: 'b3', label: 'Neck Fulcrum', x: 640, y: 365, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CCW' },
        { id: 'b4', label: 'NW Basin', x: 365, y: 225, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CCW' },
        { id: 'b5', label: 'NE Basin', x: 915, y: 225, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CCW' },
      ],
      pattern: [
        { bobbinId: 'b1', dir: 'CW', wraps: 1, label: 'SW Basin', group: 1 },
        { bobbinId: 'b3', dir: 'CCW', wraps: 2, label: 'Neck Fulcrum', group: 1 },
        { bobbinId: 'b2', dir: 'CW', wraps: 1, label: 'SE Basin', group: 1 },
        { bobbinId: 'b5', dir: 'CCW', wraps: 1, label: 'NE Basin', group: 2 },
        { bobbinId: 'b3', dir: 'CW', wraps: 1, label: 'Neck Fulcrum', group: 2 },
        { bobbinId: 'b4', dir: 'CCW', wraps: 2, label: 'NW Basin', group: 2 },
      ],
      pillars: [
        { x: 500, y: 425, r: 26 },
        { x: 780, y: 425, r: 26 },
        { x: 500, y: 300, r: 26 },
        { x: 780, y: 300, r: 26 },
      ],
      vents: [
        { x: 640, y: 215, r: 23 },
        { x: 640, y: 505, r: 23 },
      ],
    },
    {
      id: 8,
      code: '08',
      name: 'Venturi Braid',
      patternName: 'Venturi Braid',
      objective: 'Complete the 6-step Venturi Braid through thick fog & drafts (73% max tension).',
      instructions: 'Stay calm in the thermal draft: wrap 01–03 (Intake), then coil 04–06 cleanly between the 3 vents.',
      fx: 'venturi-draft',
      difficulty: 'Volatile',
      threadMax: 440,
      timeLimitSec: 135,
      maxTensionPct: 73,
      tensionScale: 1.4,
      unlocked: false,
      fog: { label: 'Caldera Fog', count: 6, speed: 72, maxOpacity: 0.78, maxOcclusion: 0.90, rx: 224, ry: 152 },
      origin: { x: 165, y: 375 },
      bobbins: [
        { id: 'b1', label: 'West Gate', x: 365, y: 225, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CCW' },
        { id: 'b2', label: 'South Valve', x: 595, y: 505, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CW' },
        { id: 'b3', label: 'North Valve', x: 595, y: 220, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CCW' },
        { id: 'b4', label: 'Braid Core', x: 830, y: 375, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CW' },
        { id: 'b5', label: 'East Anchor', x: 1060, y: 235, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CCW' },
      ],
      pattern: [
        { bobbinId: 'b1', dir: 'CCW', wraps: 1, label: 'West Gate', group: 1 },
        { bobbinId: 'b2', dir: 'CW', wraps: 2, label: 'South Valve', group: 1 },
        { bobbinId: 'b3', dir: 'CCW', wraps: 2, label: 'North Valve', group: 1 },
        { bobbinId: 'b4', dir: 'CW', wraps: 2, label: 'Braid Core', group: 2 },
        { bobbinId: 'b5', dir: 'CCW', wraps: 2, label: 'East Anchor', group: 2 },
        { bobbinId: 'b4', dir: 'CW', wraps: 1, label: 'Braid Core', group: 2 },
      ],
      pillars: [
        { x: 475, y: 370, r: 28 },
        { x: 950, y: 495, r: 28 },
      ],
      vents: [
        { x: 365, y: 505, r: 24 },
        { x: 825, y: 205, r: 23 },
        { x: 825, y: 530, r: 23 },
      ],
    },
    {
      id: 9,
      code: '09',
      name: 'Obsidian Gauntlet',
      patternName: 'Gauntlet Return',
      objective: 'Link all 5 gauntlet spools then lace back across the ridge (72% max tension).',
      instructions: 'Complete the 5-spool Gauntlet Advance (01–05), then return across Crest Node & Lower Forge (06–07)!',
      fx: 'gauntlet-surge',
      difficulty: 'Severe',
      threadMax: 520,
      timeLimitSec: 145,
      maxTensionPct: 72,
      tensionScale: 1.42,
      unlocked: false,
      fog: { label: 'Abyssal Mist', count: 6, speed: 74, maxOpacity: 0.80, maxOcclusion: 0.91, rx: 226, ry: 152 },
      origin: { x: 165, y: 555 },
      bobbins: [
        { id: 'b1', label: 'First Anchor', x: 320, y: 245, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CW' },
        { id: 'b2', label: 'Lower Forge', x: 525, y: 495, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CCW' },
        { id: 'b3', label: 'Crest Node', x: 685, y: 220, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CW' },
        { id: 'b4', label: 'Sump Node', x: 895, y: 495, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CCW' },
        { id: 'b5', label: 'Tail Spire', x: 1085, y: 250, coreR: 26, collarR: 46, requiredWraps: 1, dir: 'CW' },
      ],
      pattern: [
        { bobbinId: 'b1', dir: 'CW', wraps: 1, label: 'First Anchor', group: 1 },
        { bobbinId: 'b2', dir: 'CCW', wraps: 2, label: 'Lower Forge', group: 1 },
        { bobbinId: 'b3', dir: 'CW', wraps: 2, label: 'Crest Node', group: 1 },
        { bobbinId: 'b4', dir: 'CCW', wraps: 2, label: 'Sump Node', group: 1 },
        { bobbinId: 'b5', dir: 'CW', wraps: 1, label: 'Tail Spire', group: 1 },
        { bobbinId: 'b3', dir: 'CCW', wraps: 1, label: 'Crest Node', group: 2 },
        { bobbinId: 'b2', dir: 'CW', wraps: 1, label: 'Lower Forge', group: 2 },
      ],
      pillars: [
        { x: 425, y: 370, r: 28 },
        { x: 790, y: 355, r: 28 },
        { x: 985, y: 370, r: 28 },
      ],
      vents: [
        { x: 525, y: 235, r: 22 },
        { x: 685, y: 495, r: 22 },
      ],
    },
    {
      id: 10,
      code: '10',
      name: 'Core Nexus',
      patternName: 'Core Singularity',
      objective: 'Seal the Outer Nexus Ring then lock the Core Heart amidst Caldera Shroud fog (70% max tension).',
      instructions: 'Final Trial: Double-wrap all 4 outer nodes (01–04), thread the vent corridor into Core Heart (05), and seal at SW Nexus (06).',
      fx: 'nexus-core',
      difficulty: 'Apex',
      threadMax: 525,
      timeLimitSec: 155,
      maxTensionPct: 70,
      tensionScale: 1.45,
      unlocked: false,
      fog: { label: 'Caldera Shroud', count: 6, speed: 76, maxOpacity: 0.82, maxOcclusion: 0.93, rx: 230, ry: 155 },
      origin: { x: 640, y: 595 },
      bobbins: [
        { id: 'b1', label: 'SW Nexus', x: 305, y: 470, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CCW' },
        { id: 'b2', label: 'NW Nexus', x: 345, y: 220, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CW' },
        { id: 'b3', label: 'NE Nexus', x: 935, y: 220, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CCW' },
        { id: 'b4', label: 'SE Nexus', x: 975, y: 470, coreR: 26, collarR: 46, requiredWraps: 2, dir: 'CW' },
        { id: 'b5', label: 'Core Heart', x: 640, y: 355, coreR: 27, collarR: 47, requiredWraps: 2, dir: 'CCW' },
      ],
      pattern: [
        { bobbinId: 'b1', dir: 'CCW', wraps: 2, label: 'SW Nexus', group: 1 },
        { bobbinId: 'b2', dir: 'CW', wraps: 2, label: 'NW Nexus', group: 1 },
        { bobbinId: 'b3', dir: 'CCW', wraps: 2, label: 'NE Nexus', group: 1 },
        { bobbinId: 'b4', dir: 'CW', wraps: 2, label: 'SE Nexus', group: 1 },
        { bobbinId: 'b5', dir: 'CCW', wraps: 2, label: 'Core Heart', group: 2 },
        { bobbinId: 'b1', dir: 'CW', wraps: 1, label: 'SW Nexus', group: 2 },
      ],
      pillars: [
        { x: 485, y: 355, r: 28 },
        { x: 795, y: 355, r: 28 },
      ],
      vents: [
        { x: 490, y: 255, r: 22 },
        { x: 790, y: 255, r: 22 },
        { x: 490, y: 455, r: 22 },
        { x: 790, y: 455, r: 22 },
      ],
    },
  ];

  /**
   * Local persistence for unlocked chambers, completion records, and preferences.
   */
  const ProgressStorage = {
    KEY: 'volcanic_threadworks_progress_v1',

    defaultData() {
      return {
        highestUnlocked: 1,
        selectedChamberId: 1,
        completed: {},
        settings: {
          emberDensity: 'medium',
          lavaGlow: true,
          forgeAudio: true,
          reducedMotion: false,
        },
      };
    },

    load() {
      const base = this.defaultData();
      try {
        const raw = window.localStorage.getItem(this.KEY);
        if (!raw) return base;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return base;

        return {
          highestUnlocked: MathUtil.clamp(
            Number(parsed.highestUnlocked) || 1,
            1,
            CHAMBERS.length
          ),
          selectedChamberId: MathUtil.clamp(
            Number(parsed.selectedChamberId) || 1,
            1,
            CHAMBERS.length
          ),
          completed: parsed.completed && typeof parsed.completed === 'object' ? parsed.completed : {},
          settings: { ...base.settings, ...(parsed.settings || {}) },
        };
      } catch (_) {
        return base;
      }
    },

    save(data) {
      try {
        window.localStorage.setItem(this.KEY, JSON.stringify(data));
      } catch (_) {
        // Ignore storage quota or private-mode restrictions cleanly
      }
    },

    clear() {
      try {
        window.localStorage.removeItem(this.KEY);
      } catch (_) {
        // Ignore
      }
      return this.defaultData();
    },
  };

  function formatDuration(totalSeconds) {
    const safe = Math.max(0, Math.ceil(totalSeconds));
    const mins = String(Math.floor(safe / 60)).padStart(2, '0');
    const secs = String(safe % 60).padStart(2, '0');
    return `${mins}:${secs}`;
  }

  /**
   * 2D geometry helpers for continuous collision & thread wrapping.
   */
  const MathUtil = {
    clamp(val, min, max) {
      return Math.max(min, Math.min(max, val));
    },

    angleDiff(fromAngle, toAngle) {
      let diff = toAngle - fromAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      return diff;
    },

    segmentCircleClosest(ax, ay, bx, by, cx, cy, r) {
      const dx = bx - ax;
      const dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 1e-6) return null;

      const t = MathUtil.clamp(((cx - ax) * dx + (cy - ay) * dy) / lenSq, 0, 1);
      const px = ax + dx * t;
      const py = ay + dy * t;
      const distSq = (cx - px) * (cx - px) + (cy - py) * (cy - py);

      if (distSq <= r * r) {
        return { t, px, py, dist: Math.sqrt(distSq) };
      }
      return null;
    },

    segmentIntersectsCircle(ax, ay, bx, by, cx, cy, r) {
      return MathUtil.segmentCircleClosest(ax, ay, bx, by, cx, cy, r) !== null;
    },
  };

  /**
   * Procedural Web Audio synthesizer for thread winding, bobbin locks, magma ambience, and UI cues.
   */
  class SoundEngine {
    constructor(enabled = true) {
      this.enabled = Boolean(enabled);
      this.ctx = null;
      this.masterGain = null;
      this.ambienceGain = null;
      this.ambienceFilter = null;
      this.sfxGain = null;
      this.motionOsc = null;
      this.motionFilter = null;
      this.motionGain = null;
      this.noiseBuffer = null;
      this.ambienceStarted = false;
      this.cooldowns = {};
      this._nextBubbleAt = 0;
    }

    unlock() {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      if (!this.ctx) {
        try {
          this.ctx = new AudioCtx();
          const compressor = this.ctx.createDynamicsCompressor();
          compressor.threshold.value = -16;
          compressor.knee.value = 18;
          compressor.ratio.value = 4;

          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.value = this.enabled ? 0.72 : 0;

          this.ambienceGain = this.ctx.createGain();
          this.ambienceGain.gain.value = 0.0001;

          this.sfxGain = this.ctx.createGain();
          this.sfxGain.gain.value = 0.85;

          this.ambienceGain.connect(this.masterGain);
          this.sfxGain.connect(this.masterGain);
          this.masterGain.connect(compressor);
          compressor.connect(this.ctx.destination);

          this.noiseBuffer = this._createNoiseBuffer(2.0);
          this._startContinuousLayers();
        } catch (_) {
          this.ctx = null;
          return;
        }
      }

      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this.setMuted(!this.enabled);
    }

    setMuted(muted) {
      this.enabled = !muted;
      if (!this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.035);
      if (muted && this.motionGain) {
        this.motionGain.gain.setTargetAtTime(0, now, 0.025);
      }
    }

    _createNoiseBuffer(seconds) {
      const rate = this.ctx.sampleRate;
      const length = Math.max(1, Math.floor(rate * seconds));
      const buffer = this.ctx.createBuffer(1, length, rate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.04 * white) / 1.04;
        data[i] = Math.max(-1, Math.min(1, lastOut * 2.8));
      }
      return buffer;
    }

    _startContinuousLayers() {
      if (this.ambienceStarted || !this.ctx || !this.noiseBuffer) return;
      this.ambienceStarted = true;
      const now = this.ctx.currentTime;

      const rumbleNoise = this.ctx.createBufferSource();
      rumbleNoise.buffer = this.noiseBuffer;
      rumbleNoise.loop = true;

      this.ambienceFilter = this.ctx.createBiquadFilter();
      this.ambienceFilter.type = 'bandpass';
      this.ambienceFilter.frequency.setValueAtTime(160, now);
      this.ambienceFilter.Q.value = 1.25;

      const subOsc = this.ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.setValueAtTime(50, now);
      const subGain = this.ctx.createGain();
      subGain.gain.value = 0.24;

      const lfo = this.ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.16;
      const lfoGain = this.ctx.createGain();
      lfoGain.gain.value = 38;
      lfo.connect(lfoGain);
      lfoGain.connect(this.ambienceFilter.frequency);

      rumbleNoise.connect(this.ambienceFilter);
      this.ambienceFilter.connect(this.ambienceGain);
      subOsc.connect(subGain);
      subGain.connect(this.ambienceGain);

      rumbleNoise.start(now);
      subOsc.start(now);
      lfo.start(now);

      this.motionOsc = this.ctx.createOscillator();
      this.motionOsc.type = 'triangle';
      this.motionOsc.frequency.setValueAtTime(180, now);

      this.motionFilter = this.ctx.createBiquadFilter();
      this.motionFilter.type = 'bandpass';
      this.motionFilter.frequency.setValueAtTime(420, now);
      this.motionFilter.Q.value = 1.9;

      this.motionGain = this.ctx.createGain();
      this.motionGain.gain.setValueAtTime(0, now);

      this.motionOsc.connect(this.motionFilter);
      this.motionFilter.connect(this.motionGain);
      this.motionGain.connect(this.sfxGain);
      this.motionOsc.start(now);
    }

    _canPlay(key, minGapMs) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return false;
      const nowMs = performance.now();
      const prev = this.cooldowns[key] || 0;
      if (nowMs - prev < minGapMs) return false;
      this.cooldowns[key] = nowMs;
      return true;
    }

    updateAmbienceAndMotion(speedNorm, tensionNorm, ventHeat, stageActive, paused) {
      if (!this.ctx || !this.ambienceGain || !this.motionGain) return;
      const now = this.ctx.currentTime;

      if (!this.enabled || this.ctx.state !== 'running') {
        this.motionGain.gain.setTargetAtTime(0, now, 0.04);
        this.ambienceGain.gain.setTargetAtTime(0, now, 0.05);
        return;
      }

      const targetAmb = stageActive && !paused
        ? 0.24 + MathUtil.clamp(ventHeat, 0, 1) * 0.22 + MathUtil.clamp(tensionNorm, 0, 1) * 0.08
        : 0.11;
      this.ambienceGain.gain.setTargetAtTime(targetAmb, now, 0.18);

      if (this.ambienceFilter) {
        const cutoff = stageActive ? 165 + ventHeat * 260 : 125;
        this.ambienceFilter.frequency.setTargetAtTime(cutoff, now, 0.2);
      }

      const glide = stageActive && !paused ? MathUtil.clamp(speedNorm, 0, 1) : 0;
      const threadVol = glide > 0.04 ? 0.015 + glide * 0.065 : 0;
      const threadFreq = 165 + MathUtil.clamp(tensionNorm, 0, 1) * 235 + glide * 55;
      this.motionGain.gain.setTargetAtTime(threadVol, now, 0.05);
      this.motionOsc.frequency.setTargetAtTime(threadFreq, now, 0.06);
      this.motionFilter.frequency.setTargetAtTime(320 + tensionNorm * 680 + glide * 320, now, 0.06);

      if (stageActive && !paused && now >= this._nextBubbleAt) {
        this._nextBubbleAt = now + (ventHeat > 0.1 ? 0.85 + Math.random() * 1.4 : 1.7 + Math.random() * 2.2);
        this._playLavaBubble(ventHeat);
      }
    }

    _playLavaBubble(ventHeat) {
      if (!this.enabled || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const baseF = 72 + Math.random() * 68 + ventHeat * 40;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseF, now);
      osc.frequency.exponentialRampToValueAtTime(baseF * 1.95, now + 0.09);

      const peak = 0.028 + MathUtil.clamp(ventHeat, 0, 1) * 0.04;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

      osc.connect(gain);
      gain.connect(this.ambienceGain);
      osc.start(now);
      osc.stop(now + 0.13);
    }

    playWrapTick(progressRatio = 0, isTarget = true) {
      if (!this._canPlay('wrap', 48)) return;
      const now = this.ctx.currentTime;
      const base = isTarget ? 330 + MathUtil.clamp(progressRatio, 0, 1) * 260 : 210;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isTarget ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.18, now + 0.045);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(isTarget ? 0.11 : 0.06, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.085);
    }

    playUnwrapTick() {
      if (!this._canPlay('unwrap', 65)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.06);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.065, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.08);
    }

    playSeamComplete(stepIndex = 0, isGroupShift = false) {
      if (!this._canPlay('seam', 90)) return;
      const scale = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99];
      const root = scale[stepIndex % scale.length];
      const notes = isGroupShift ? [root, root * 1.25, root * 1.5, root * 2] : [root, root * 1.5];
      const now = this.ctx.currentTime;

      for (let i = 0; i < notes.length; i += 1) {
        const start = now + i * 0.055;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = i % 2 === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(notes[i], start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.16, start + 0.014);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.36);

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + 0.38);
      }
    }

    playErrorCue(type) {
      const gap = type === 'snag' ? 220 : type === 'spool-taut' ? 280 : 320;
      if (!this._canPlay(`err:${type}`, gap)) return;
      const now = this.ctx.currentTime;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      if (type === 'spool-taut') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.11);
      } else if (type === 'snag') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(135, now);
        osc.frequency.exponentialRampToValueAtTime(72, now + 0.09);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(185, now);
        osc.frequency.linearRampToValueAtTime(125, now + 0.16);
      }

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = type === 'spool-taut' ? 1400 : 520;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.17);
    }

    playVentSizzle() {
      if (!this._canPlay('vent', 240) || !this.noiseBuffer) return;
      const now = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1150, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.18);
      filter.Q.value = 1.6;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain);
      src.start(now);
      src.stop(now + 0.24);
    }

    playVictory(isFinale = false) {
      if (!this._canPlay('victory', 300)) return;
      const chord = isFinale
        ? [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66]
        : [293.66, 369.99, 440, 587.33, 739.99];
      const now = this.ctx.currentTime;

      for (let i = 0; i < chord.length; i += 1) {
        const start = now + i * 0.075;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = i === chord.length - 1 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(chord[i], start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.16, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + (isFinale ? 0.85 : 0.55));

        osc.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + (isFinale ? 0.9 : 0.6));
      }
    }

    playFailure() {
      if (!this._canPlay('failure', 300)) return;
      const notes = [220, 174.61, 146.83];
      const now = this.ctx.currentTime;

      for (let i = 0; i < notes.length; i += 1) {
        const start = now + i * 0.11;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900 - i * 180, start);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(notes[i], start);
        osc.frequency.exponentialRampToValueAtTime(notes[i] * 0.94, start + 0.28);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.14, start + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.34);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.sfxGain);
        osc.start(start);
        osc.stop(start + 0.36);
      }
    }

    playUiClick(kind = 'tap') {
      if (!this._canPlay('ui', 40)) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = kind === 'start' ? 'triangle' : 'sine';
      const f0 = kind === 'start' ? 392 : 520;
      const f1 = kind === 'start' ? 587.33 : 660;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(f1, now + 0.055);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(kind === 'start' ? 0.12 : 0.075, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (kind === 'start' ? 0.18 : 0.08));

      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.2);
    }

    destroy() {
      if (this.ctx) {
        try {
          this.ctx.close();
        } catch (_) {
          // Ignore close errors
        }
        this.ctx = null;
      }
    }
  }

  /**
   * Manages responsive Canvas sizing, HiDPI scaling, and logical 1280x720 projection.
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
      this.ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
      this.onResize = onResize;

      this.width = LOGICAL_WIDTH;
      this.height = LOGICAL_HEIGHT;
      this.dpr = 1;
      this.scale = 1;
      this.offsetX = 0;
      this.offsetY = 0;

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
      if (window.visualViewport) {
        window.visualViewport.addEventListener('resize', this._boundResize);
      }
      window.addEventListener('resize', this._boundResize);
    }

    resize() {
      const rect = this.frame.getBoundingClientRect();
      const cssWidth = Math.max(300, Math.floor(rect.width));
      const cssHeight = Math.max(170, Math.floor(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      const targetW = Math.round(cssWidth * dpr);
      const targetH = Math.round(cssHeight * dpr);

      if (
        this.width === cssWidth &&
        this.height === cssHeight &&
        this.dpr === dpr &&
        this.canvas.width === targetW &&
        this.canvas.height === targetH
      ) {
        return;
      }

      this.width = cssWidth;
      this.height = cssHeight;
      this.dpr = dpr;

      this.scale = Math.min(cssWidth / LOGICAL_WIDTH, cssHeight / LOGICAL_HEIGHT);
      this.offsetX = (cssWidth - LOGICAL_WIDTH * this.scale) * 0.5;
      this.offsetY = (cssHeight - LOGICAL_HEIGHT * this.scale) * 0.5;

      if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
        this.canvas.width = targetW;
        this.canvas.height = targetH;
      }

      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (typeof this.onResize === 'function') {
        this.onResize(this.width, this.height, this.dpr);
      }
    }

    clientToLogical(clientX, clientY) {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 1 || rect.height <= 1) {
        return { x: LOGICAL_WIDTH * 0.5, y: LOGICAL_HEIGHT * 0.5 };
      }
      const scale = Math.max(0.01, Math.min(rect.width / LOGICAL_WIDTH, rect.height / LOGICAL_HEIGHT));
      const offsetX = (rect.width - LOGICAL_WIDTH * scale) * 0.5;
      const offsetY = (rect.height - LOGICAL_HEIGHT * scale) * 0.5;
      const lx = (clientX - rect.left - offsetX) / scale;
      const ly = (clientY - rect.top - offsetY) / scale;
      return {
        x: MathUtil.clamp(lx, PLAY_BOUNDS.minX, PLAY_BOUNDS.maxX),
        y: MathUtil.clamp(ly, PLAY_BOUNDS.minY, PLAY_BOUNDS.maxY),
      };
    }

    destroy() {
      if (this._resizeObserver) {
        this._resizeObserver.disconnect();
        this._resizeObserver = null;
      }
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', this._boundResize);
      }
      window.removeEventListener('resize', this._boundResize);
    }
  }

  /**
   * Offscreen sprite factory for zero-allocation per-frame glow & fog rendering.
   */
  const SpriteCache = {
    createRadialGlow(size, stops) {
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) return canvas;

      const half = size * 0.5;
      const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
      for (let i = 0; i < stops.length; i += 1) {
        grad.addColorStop(stops[i][0], stops[i][1]);
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
      return canvas;
    },

    createFogSprite(width, height) {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return canvas;

      const puffs = [
        { x: 0.28, y: 0.54, rx: 0.24, ry: 0.34, color: 'rgba(42, 34, 48, 0.45)' },
        { x: 0.52, y: 0.46, rx: 0.30, ry: 0.40, color: 'rgba(54, 40, 56, 0.42)' },
        { x: 0.72, y: 0.56, rx: 0.24, ry: 0.32, color: 'rgba(38, 30, 44, 0.40)' },
        { x: 0.50, y: 0.62, rx: 0.28, ry: 0.26, color: 'rgba(130, 52, 26, 0.16)' },
      ];

      for (let i = 0; i < puffs.length; i += 1) {
        const p = puffs[i];
        ctx.save();
        ctx.translate(p.x * width, p.y * height);
        ctx.scale(1, p.ry / p.rx);
        const r = p.rx * width;
        const grad = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r);
        grad.addColorStop(0, p.color);
        grad.addColorStop(1, 'rgba(20, 16, 24, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      return canvas;
    },
  };

  /**
   * Renders the volcanic lava tube environment with cached basalt walls,
   * glowing lava cracks, crusting vents, animated lighting, and drifting fog.
   */
  class AmbientBackdrop {
    constructor(settings) {
      this.settings = settings;
      this.width = LOGICAL_WIDTH;
      this.height = LOGICAL_HEIGHT;
      this.dpr = 1;
      this.time = 0;

      this.embers = [];
      this.fogBanks = [];
      this.basaltColumns = [];
      this.crackPaths = [];
      this.glowNodes = [];
      this.ambientVents = [];

      // Offscreen static layer & reusable sprites for smooth 60fps rendering
      this._staticCanvas = document.createElement('canvas');
      this._staticCtx = this._staticCanvas.getContext('2d');
      this._staticDirty = true;

      this._lavaOrbSprite = SpriteCache.createRadialGlow(128, [
        [0, 'rgba(255, 132, 48, 0.48)'],
        [0.45, 'rgba(214, 58, 18, 0.20)'],
        [1, 'rgba(17, 15, 20, 0)'],
      ]);
      this._fogSprite = SpriteCache.createFogSprite(256, 128);

      this._rebuildGeometry();
      this._initFogBanks();
      this._syncEmberPool();
    }

    setDimensions(width, height, dpr = 1) {
      this.width = width;
      this.height = height;
      this.dpr = dpr;
      this._rebuildGeometry();
      this._staticDirty = true;
    }

    applySettings(nextSettings) {
      const densityChanged = this.settings.emberDensity !== nextSettings.emberDensity;
      const glowChanged = this.settings.lavaGlow !== nextSettings.lavaGlow;
      this.settings = { ...nextSettings };
      if (densityChanged) {
        this._syncEmberPool();
      }
      if (glowChanged) {
        this._staticDirty = true;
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

      for (let i = 0; i < this.fogBanks.length; i += 1) {
        const fog = this.fogBanks[i];
        fog.x += fog.speed * step;
        if (fog.speed > 0 && fog.x > 1.25) fog.x = -0.35;
        if (fog.speed < 0 && fog.x < -0.35) fog.x = 1.25;
      }
    }

    render(ctx) {
      const w = this.width;
      const h = this.height;

      if (this._staticDirty) {
        this._bakeStaticTubeLayer();
        this._staticDirty = false;
      }

      // 1. Blit pre-rendered basalt tube walls, ceiling, floor & base cracks
      ctx.drawImage(this._staticCanvas, 0, 0, w, h);

      // 2. Animated lava lighting & crack pulse
      if (this.settings.lavaGlow) {
        this._drawAnimatedLavaLighting(ctx, w, h);
      }

      // 3. Recessed perimeter vents with crusting basalt plates
      this._drawAmbientVents(ctx, w, h);

      // 4. Subtle drifting underground fog (kept light over center playfield)
      this._drawDriftingFog(ctx, w, h);

      // 5. Rising volcanic embers
      this._drawEmbers(ctx, w, h);
    }

    _rebuildGeometry() {
      this.basaltColumns = [
        { x: 0.015, width: 0.055, height: 0.72, layer: 'far' },
        { x: 0.075, width: 0.045, height: 0.50, layer: 'near' },
        { x: 0.88, width: 0.045, height: 0.52, layer: 'near' },
        { x: 0.93, width: 0.055, height: 0.74, layer: 'far' },
      ];

      this.crackPaths = [
        // Left basalt wall fissures
        [
          { x: 0.015, y: 0.24 },
          { x: 0.042, y: 0.34 },
          { x: 0.028, y: 0.48 },
          { x: 0.052, y: 0.62 },
          { x: 0.035, y: 0.80 },
        ],
        // Right basalt wall fissures
        [
          { x: 0.985, y: 0.22 },
          { x: 0.955, y: 0.36 },
          { x: 0.972, y: 0.50 },
          { x: 0.948, y: 0.66 },
          { x: 0.966, y: 0.84 },
        ],
        // Lower floor magma cracks
        [
          { x: 0.04, y: 0.94 },
          { x: 0.16, y: 0.91 },
          { x: 0.27, y: 0.94 },
          { x: 0.39, y: 0.90 },
        ],
        [
          { x: 0.61, y: 0.91 },
          { x: 0.73, y: 0.94 },
          { x: 0.84, y: 0.90 },
          { x: 0.96, y: 0.94 },
        ],
      ];

      this.glowNodes = [
        { x: 0.04, y: 0.55, r: 0.18, phase: 0.2, speed: 1.2 },
        { x: 0.96, y: 0.56, r: 0.18, phase: 1.8, speed: 1.1 },
        { x: 0.24, y: 0.96, r: 0.24, phase: 0.9, speed: 1.4 },
        { x: 0.76, y: 0.96, r: 0.24, phase: 2.5, speed: 1.3 },
        { x: 0.50, y: 1.01, r: 0.36, phase: 0.0, speed: 0.9 },
      ];

      this.ambientVents = [
        { x: 0.085, y: 0.925, rx: 24, ry: 9, phase: 0.4 },
        { x: 0.29, y: 0.938, rx: 28, ry: 10, phase: 1.9 },
        { x: 0.71, y: 0.938, rx: 28, ry: 10, phase: 3.1 },
        { x: 0.915, y: 0.925, rx: 24, ry: 9, phase: 4.5 },
      ];
    }

    _initFogBanks() {
      this.fogBanks = [
        { x: 0.10, y: 0.86, w: 0.42, h: 0.20, speed: 0.012, alpha: 0.11, phase: 0.0 },
        { x: 0.55, y: 0.88, w: 0.46, h: 0.22, speed: -0.010, alpha: 0.10, phase: 1.7 },
        { x: 0.85, y: 0.84, w: 0.38, h: 0.18, speed: 0.008, alpha: 0.09, phase: 3.1 },
        { x: 0.20, y: 0.11, w: 0.44, h: 0.18, speed: -0.007, alpha: 0.07, phase: 2.2 },
        { x: 0.72, y: 0.12, w: 0.42, h: 0.17, speed: 0.009, alpha: 0.07, phase: 4.1 },
        { x: 0.46, y: 0.54, w: 0.52, h: 0.24, speed: 0.006, alpha: 0.04, phase: 0.8 },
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
      ember.radius = 1.0 + Math.random() * 1.9;
      ember.speedY = 0.03 + Math.random() * 0.055;
      ember.swayFreq = 0.8 + Math.random() * 1.4;
      ember.swayAmp = 0.008 + Math.random() * 0.014;
      ember.phase = Math.random() * Math.PI * 2;
      ember.alpha = 0.28 + Math.random() * 0.46;
      ember.color = THEME.emberColors[Math.floor(Math.random() * THEME.emberColors.length)];
    }

    _bakeStaticTubeLayer() {
      const w = this.width;
      const h = this.height;
      const dpr = this.dpr;
      const ctx = this._staticCtx;
      if (!ctx) return;

      this._staticCanvas.width = Math.max(1, Math.round(w * dpr));
      this._staticCanvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Deep lava tube gradient
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#08070b');
      bg.addColorStop(0.54, '#131018');
      bg.addColorStop(1, '#1b1318');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // 2. Distant basalt pillars
      for (let i = 0; i < this.basaltColumns.length; i += 1) {
        const col = this.basaltColumns[i];
        const x = col.x * w;
        const cw = col.width * w;
        const ch = col.height * h;
        const topY = h - ch;

        ctx.fillStyle = col.layer === 'near' ? '#19141e' : '#110e16';
        ctx.beginPath();
        ctx.moveTo(x, h);
        ctx.lineTo(x + cw * 0.08, topY + ch * 0.06);
        ctx.lineTo(x + cw * 0.52, topY);
        ctx.lineTo(x + cw * 0.94, topY + ch * 0.08);
        ctx.lineTo(x + cw, h);
        ctx.closePath();
        ctx.fill();

        if (col.layer === 'near') {
          ctx.strokeStyle = 'rgba(255, 134, 62, 0.12)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + cw * 0.52, topY);
          ctx.lineTo(x + cw * 0.52, h);
          ctx.stroke();
        }
      }

      // 3. Subtle underground loom lattice (kept low-contrast so gameplay thread pops)
      ctx.save();
      ctx.strokeStyle = THEME.loomGrid;
      ctx.lineWidth = 1;
      const spacing = Math.max(46, Math.round(w / 22));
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

      // 4. Sculpted Basalt Lava Tube Walls (left, right, ceiling arch, floor shelf)
      this._bakeTubeWalls(ctx, w, h);

      // 5. Base crack grooves etched into basalt walls & floor
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 0; i < this.crackPaths.length; i += 1) {
        const pts = this.crackPaths[i];
        ctx.beginPath();
        ctx.moveTo(pts[0].x * w, pts[0].y * h);
        for (let j = 1; j < pts.length; j += 1) {
          ctx.lineTo(pts[j].x * w, pts[j].y * h);
        }
        ctx.strokeStyle = '#09070b';
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.strokeStyle = this.settings.lavaGlow
          ? 'rgba(176, 42, 14, 0.55)'
          : 'rgba(110, 32, 16, 0.35)';
        ctx.lineWidth = 3.2;
        ctx.stroke();
      }
      ctx.restore();
    }

    _bakeTubeWalls(ctx, w, h) {
      ctx.save();
      ctx.fillStyle = '#0c0a10';
      ctx.strokeStyle = 'rgba(255, 134, 62, 0.14)';
      ctx.lineWidth = 1.2;

      // Left basalt wall
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.048, 0);
      ctx.lineTo(w * 0.036, h * 0.18);
      ctx.lineTo(w * 0.056, h * 0.34);
      ctx.lineTo(w * 0.034, h * 0.52);
      ctx.lineTo(w * 0.052, h * 0.72);
      ctx.lineTo(w * 0.038, h * 0.88);
      ctx.lineTo(w * 0.064, h);
      ctx.lineTo(0, h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Right basalt wall
      ctx.beginPath();
      ctx.moveTo(w, 0);
      ctx.lineTo(w * 0.952, 0);
      ctx.lineTo(w * 0.964, h * 0.19);
      ctx.lineTo(w * 0.944, h * 0.36);
      ctx.lineTo(w * 0.966, h * 0.54);
      ctx.lineTo(w * 0.948, h * 0.74);
      ctx.lineTo(w * 0.962, h * 0.89);
      ctx.lineTo(w * 0.936, h);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Upper lava tube ceiling stalactite ridge
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w, 0);
      ctx.lineTo(w, h * 0.065);
      ctx.lineTo(w * 0.84, h * 0.035);
      ctx.lineTo(w * 0.76, h * 0.072);
      ctx.lineTo(w * 0.62, h * 0.028);
      ctx.lineTo(w * 0.50, h * 0.058);
      ctx.lineTo(w * 0.36, h * 0.026);
      ctx.lineTo(w * 0.22, h * 0.070);
      ctx.lineTo(w * 0.12, h * 0.034);
      ctx.lineTo(0, h * 0.062);
      ctx.closePath();
      ctx.fill();

      // Lower basalt floor shelf
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.905);
      ctx.lineTo(w * 0.14, h * 0.888);
      ctx.lineTo(w * 0.28, h * 0.912);
      ctx.lineTo(w * 0.44, h * 0.892);
      ctx.lineTo(w * 0.56, h * 0.894);
      ctx.lineTo(w * 0.72, h * 0.912);
      ctx.lineTo(w * 0.86, h * 0.888);
      ctx.lineTo(w, h * 0.905);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 134, 62, 0.18)';
      ctx.stroke();

      ctx.restore();
    }

    _drawAnimatedLavaLighting(ctx, w, h) {
      ctx.save();
      const baseDim = Math.max(w, h);

      for (let i = 0; i < this.glowNodes.length; i += 1) {
        const g = this.glowNodes[i];
        const pulse = 0.62 + Math.sin(this.time * g.speed + g.phase) * 0.32;
        const size = g.r * baseDim * 2;
        ctx.globalAlpha = pulse * 0.65;
        ctx.drawImage(
          this._lavaOrbSprite,
          g.x * w - size * 0.5,
          g.y * h - size * 0.5,
          size,
          size
        );
      }

      // Pulsing molten cores inside wall & floor cracks
      const crackPulse = 0.58 + Math.sin(this.time * 1.7) * 0.34;
      ctx.globalAlpha = crackPulse;
      ctx.strokeStyle = '#ffd485';
      ctx.lineWidth = 1.3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      for (let i = 0; i < this.crackPaths.length; i += 1) {
        const pts = this.crackPaths[i];
        ctx.beginPath();
        ctx.moveTo(pts[0].x * w, pts[0].y * h);
        for (let j = 1; j < pts.length; j += 1) {
          ctx.lineTo(pts[j].x * w, pts[j].y * h);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawAmbientVents(ctx, w, h) {
      ctx.save();
      for (let i = 0; i < this.ambientVents.length; i += 1) {
        const v = this.ambientVents[i];
        const vx = v.x * w;
        const vy = v.y * h;
        const pulse = 0.72 + Math.sin(this.time * 2.2 + v.phase) * 0.28;

        if (this.settings.lavaGlow) {
          ctx.globalAlpha = 0.5 * pulse;
          const orbW = v.rx * 4.4;
          const orbH = v.ry * 6.2;
          ctx.drawImage(this._lavaOrbSprite, vx - orbW * 0.5, vy - orbH * 0.55, orbW, orbH);
        }

        // Glowing vent crater
        ctx.globalAlpha = 1;
        ctx.fillStyle = this.settings.lavaGlow
          ? `rgba(255, 118, 36, ${0.75 * pulse})`
          : 'rgba(176, 54, 22, 0.5)';
        ctx.beginPath();
        ctx.ellipse(vx, vy, v.rx, v.ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crusting basalt plates drifting/heaving across the molten vent surface
        const heave = Math.sin(this.time * 1.5 + v.phase) * 2.2;
        ctx.fillStyle = '#151218';
        ctx.strokeStyle = 'rgba(255, 158, 72, 0.42)';
        ctx.lineWidth = 1;

        ctx.beginPath();
        ctx.moveTo(vx - v.rx * 0.75, vy);
        ctx.lineTo(vx - v.rx * 0.22 + heave * 0.4, vy - v.ry * 0.62);
        ctx.lineTo(vx + v.rx * 0.08 + heave * 0.4, vy + v.ry * 0.35);
        ctx.lineTo(vx - v.rx * 0.45, vy + v.ry * 0.65);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(vx + v.rx * 0.16 - heave * 0.4, vy - v.ry * 0.55);
        ctx.lineTo(vx + v.rx * 0.78, vy - v.ry * 0.08);
        ctx.lineTo(vx + v.rx * 0.52, vy + v.ry * 0.62);
        ctx.lineTo(vx + v.rx * 0.10 - heave * 0.4, vy + v.ry * 0.38);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawDriftingFog(ctx, w, h) {
      ctx.save();
      for (let i = 0; i < this.fogBanks.length; i += 1) {
        const f = this.fogBanks[i];
        const breathe = 0.8 + Math.sin(this.time * 0.7 + f.phase) * 0.2;
        ctx.globalAlpha = f.alpha * breathe;
        const fw = f.w * w;
        const fh = f.h * h;
        ctx.drawImage(this._fogSprite, f.x * w - fw * 0.5, f.y * h - fh * 0.5, fw, fh);
      }
      ctx.restore();
    }

    _drawEmbers(ctx, w, h) {
      ctx.save();
      for (let i = 0; i < this.embers.length; i += 1) {
        const ember = this.embers[i];
        ctx.globalAlpha = ember.alpha;
        ctx.fillStyle = ember.color;
        ctx.beginPath();
        ctx.arc(ember.x * w, ember.y * h, ember.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /**
   * Core thread-winding gameplay simulation and Canvas renderer.
   */
  class ThreadEngine {
    /**
     * @param {CanvasStage} stage
     * @param {{
     *   onTelemetry: (data: object) => void,
     *   onVictory: (summary: object) => void,
     *   onFailure: (summary: object) => void
     * }} callbacks
     */
    constructor(stage, callbacks, sound = null) {
      this.stage = stage;
      this.callbacks = callbacks;
      this.sound = sound;

      this.active = false;
      this.paused = true;
      this.chamber = CHAMBERS[0];
      this.time = 0;

      this.origin = { x: 640, y: 585 };
      this.tip = { x: 640, y: 540, vx: 0, vy: 0, angle: -Math.PI * 0.5 };
      this.shuttleR = 8;

      this.pointer = { active: false, id: null, x: 640, y: 540 };
      this.anchors = [];
      this.bobbins = [];
      this.pillars = [];
      this.vents = [];
      this.sparks = [];
      this.wrapRipples = [];
      this.seamArcs = [];
      this.shuttleWake = [];
      this.chamberFog = [];
      this.reducedMotion = false;
      this._fogWarningTarget = null;

      this.threadMaxPx = 2200;
      this.threadUsedPx = 0;
      this.tension = 0.12; // 0..1
      this.maxTension = 1; // level-specific ceiling (0.80..1.00)
      this.peakTension = 0.12;
      this.timeRemaining = 90;
      this.elapsedSec = 0;
      this.progress = 0; // 0..1

      this.feedback = {
        text: 'Drag anywhere on the chamber to wind thread around bobbins',
        tone: 'neutral', // 'neutral' | 'valid' | 'warn' | 'danger'
        ttl: 0,
      };

      this._lastCompletedCount = 0;
      this._snagActive = false;
      this._ventHazardActive = false;
      this._wrongDirectionActive = false;
      this._outOfOrderActive = false;
      this._overWindActive = false;
      this._insufficientThread = false;
      this._spoolTaut = false;
      this._spoolExhaustedTimer = 0;
      this._overTensionTimer = 0;
      this._completionFlash = 0;
      this._finale = {
        active: false,
        timer: 0,
        duration: 2.2,
        summary: null,
        burstAccum: 0,
      };
      this.seamState = {
        steps: [],
        activeStepIndex: 0,
        completedCount: 0,
        incorrectSections: [],
      };

      this._boundPointerDown = (e) => this._onPointerDown(e);
      this._boundPointerMove = (e) => this._onPointerMove(e);
      this._boundPointerUp = (e) => this._onPointerUp(e);
      this._boundBlur = () => this._releasePointer();
      this._boundVisibility = () => {
        if (document.visibilityState === 'hidden') {
          this._releasePointer();
        }
      };

      // Cached glow sprites for smooth zero-allocation rendering
      this._glowGold = SpriteCache.createRadialGlow(128, [
        [0, 'rgba(255, 212, 133, 0.48)'],
        [0.5, 'rgba(255, 162, 66, 0.16)'],
        [1, 'rgba(0, 0, 0, 0)'],
      ]);
      this._glowAmber = SpriteCache.createRadialGlow(128, [
        [0, 'rgba(255, 138, 48, 0.45)'],
        [0.55, 'rgba(214, 62, 18, 0.16)'],
        [1, 'rgba(0, 0, 0, 0)'],
      ]);
      this._glowCrimson = SpriteCache.createRadialGlow(128, [
        [0, 'rgba(255, 62, 34, 0.56)'],
        [0.55, 'rgba(180, 24, 14, 0.22)'],
        [1, 'rgba(0, 0, 0, 0)'],
      ]);
      this._chamberFogSprite = SpriteCache.createFogSprite(320, 192);
      this._runsPool = [];
      this._telemetryPayload = {
        chamber: this.chamber,
        threadLeftM: 0,
        threadPct: 100,
        spoolLevel: 'ok',
        spoolLabel: 'Sufficient',
        tensionPct: 14,
        maxTensionPct: 100,
        tensionLevel: 'normal',
        tensionLabel: 'Calm',
        progressPct: 0,
        timeRemainingSec: 90,
        feedbackText: '',
        feedbackTone: 'neutral',
        seamState: this.seamState,
      };
    }

    setReducedMotion(flag) {
      this.reducedMotion = Boolean(flag);
    }

    init() {
      const canvas = this.stage.canvas;
      canvas.addEventListener('pointerdown', this._boundPointerDown);
      window.addEventListener('pointermove', this._boundPointerMove);
      window.addEventListener('pointerup', this._boundPointerUp);
      window.addEventListener('pointercancel', this._boundPointerUp);
      window.addEventListener('blur', this._boundBlur);
      document.addEventListener('visibilitychange', this._boundVisibility);
    }

    loadChamber(chamber) {
      this.chamber = chamber;
      this.active = true;
      this.paused = false;
      this.time = 0;

      this.origin = { x: chamber.origin.x, y: chamber.origin.y };
      const startY = MathUtil.clamp(this.origin.y - 44, PLAY_BOUNDS.minY, PLAY_BOUNDS.maxY);
      this.tip = { x: this.origin.x, y: startY, vx: 0, vy: 0, angle: -Math.PI * 0.5 };

      this._releasePointer();
      this.pointer.x = this.tip.x;
      this.pointer.y = this.tip.y;
      this.anchors = [{ x: this.origin.x, y: this.origin.y, bobbinId: null, angle: 0, side: 0 }];

      this.bobbins = chamber.bobbins.map((b, index) => {
        const facets = [];
        for (let f = 0; f < 10; f += 1) {
          const ang = (f / 10) * Math.PI * 2;
          facets.push({ x: b.x + Math.cos(ang) * b.coreR, y: b.y + Math.sin(ang) * b.coreR });
        }
        return {
          ...b,
          orderNumber: index + 1,
          wrapR: b.coreR + 1.5,
          hitR: b.coreR + 0.6,
          wrappedRadians: 0,
          visualRadians: 0,
          validWraps: 0,
          completed: false,
          invalidReverse: false,
          outOfOrder: false,
          isCurrentTarget: index === 0,
          glowPulse: 0,
          completeAnim: 0,
          fogOcclusion: 0,
          fogWarning: 0,
          _facets: facets,
          _bodyGrad: null,
          _stepIndices: [],
        };
      });

      this.seamState = {
        steps: (chamber.pattern || []).map((step, idx) => ({
          ...step,
          index: idx,
          status: idx === 0 ? 'active' : 'pending',
          progress: 0,
          error: null,
        })),
        activeStepIndex: 0,
        completedCount: 0,
        incorrectSections: [],
      };

      for (let i = 0; i < this.seamState.steps.length; i += 1) {
        const st = this.seamState.steps[i];
        const b = this._getBobbin(st.bobbinId);
        if (b) b._stepIndices.push(i);
      }

      this.pillars = chamber.pillars.map((p) => {
        const poly = [];
        for (let s = 0; s < 8; s += 1) {
          const ang = (s / 8) * Math.PI * 2 + Math.PI / 8;
          poly.push({ x: p.x + Math.cos(ang) * p.r, y: p.y + Math.sin(ang) * p.r });
        }
        return { ...p, _poly: poly, _fillGrad: null };
      });
      this.vents = chamber.vents.map((v) => ({ ...v }));
      this.sparks = [];
      this.wrapRipples = [];
      this.seamArcs = [];
      this.shuttleWake = [];
      this._fogWarningTarget = null;
      this._initChamberFog(chamber);

      this.threadMaxPx = chamber.threadMax * PIXELS_PER_METER;
      this.threadUsedPx = Math.hypot(this.tip.x - this.origin.x, this.tip.y - this.origin.y);
      this.tension = 0.14;
      this.maxTension = (chamber.maxTensionPct || 100) / 100;
      this.tensionScale = chamber.tensionScale || 1;
      this.peakTension = this.tension;
      this.timeRemaining = chamber.timeLimitSec;
      this.elapsedSec = 0;
      this.progress = 0;
      this._lastCompletedCount = 0;
      this._outOfOrderActive = false;
      this._insufficientThread = false;
      this._spoolTaut = false;
      this._spoolExhaustedTimer = 0;
      this._overTensionTimer = 0;
      this._completionFlash = 0;
      this._finale = {
        active: false,
        timer: 0,
        duration: this.reducedMotion ? 0.9 : 2.2,
        summary: null,
        burstAccum: 0,
      };

      const firstStep = this.seamState.steps[0];
      const dirText = firstStep && firstStep.dir !== 'ANY' ? ` ${firstStep.dir}` : '';
      const startMsg = chamber.instructions
        ? chamber.instructions
        : firstStep
        ? `Seam 01: Wind ${firstStep.wraps}x${dirText} around ${firstStep.label}`
        : 'Drag to guide the shuttle and wrap each basalt bobbin';
      this._setFeedback(startMsg, 'neutral', 5.0);
      this._recomputeLengthAndWraps();
      this._emitTelemetry();
    }

    setPaused(isPaused) {
      if (!isPaused && !this.active) {
        this.paused = true;
        return;
      }
      this.paused = Boolean(isPaused);
      if (this.paused) {
        this._releasePointer();
      }
    }

    stop() {
      this.active = false;
      this.paused = true;
      this._releasePointer();
      this._finale.active = false;
    }

    _releasePointer() {
      if (this.pointer.id !== null) {
        try {
          this.stage.canvas.releasePointerCapture(this.pointer.id);
        } catch (_) {
          // Ignore if capture already released
        }
      }
      this.pointer.active = false;
      this.pointer.id = null;
    }

    update(dt) {
      if (this._finale.active) {
        this.time += dt;
        this._updateSparks(dt);
        this._updateVisualEffects(dt);
        if (this.sound) {
          this.sound.updateAmbienceAndMotion(0, 0.25, 0.2, false, false);
        }
        this._updateFinale(dt);
        return;
      }

      if (!this.active || this.paused) {
        if (this.sound) {
          this.sound.updateAmbienceAndMotion(0, 0, 0, this.active, this.paused);
        }
        return;
      }

      this.time += dt;
      this._updateSparks(dt);
      this._updateVisualEffects(dt);
      this._updateChamberFog(dt);

      this.elapsedSec += dt;
      this.timeRemaining = Math.max(0, this.timeRemaining - dt);
      if (this._completionFlash > 0) {
        this._completionFlash = Math.max(0, this._completionFlash - dt * 2.2);
      }

      if (this.feedback.ttl > 0) {
        this.feedback.ttl -= dt;
        if (this.feedback.ttl <= 0) {
          this.feedback.tone = 'neutral';
          const activeStep = this.seamState.steps[this.seamState.activeStepIndex];
          if (activeStep) {
            const dirLabel = activeStep.dir === 'ANY' ? 'either way' : activeStep.dir;
            this.feedback.text = `Seam 0${activeStep.index + 1}: Wrap ${activeStep.wraps}x (${dirLabel}) around ${activeStep.label}`;
          } else {
            this.feedback.text = this.chamber.instructions || 'Wind thread cleanly around all basalt bobbins';
          }
        }
      }

      this._snagActive = false;
      this._ventHazardActive = false;
      this._spoolTaut = false;

      if (this.pointer.active) {
        this._moveShuttle(dt);
      } else {
        this.tip.vx *= 0.75;
        this.tip.vy *= 0.75;
      }

      this._recomputeLengthAndWraps();
      this._checkVentHazards();
      this._checkThreadSufficiency();
      this._updateTension(dt);
      this._updateBobbinVisuals(dt);
      this._evaluateFeedback();
      this._emitTelemetry();

      if (this.sound) {
        const speedNorm = MathUtil.clamp(Math.hypot(this.tip.vx, this.tip.vy) / 680, 0, 1);
        const ventHeat = this._ventHazardActive ? 1 : MathUtil.clamp(this.vents.length * 0.2, 0, 0.8);
        this.sound.updateAmbienceAndMotion(
          speedNorm,
          this.tension / Math.max(0.2, this.maxTension),
          ventHeat,
          this.active,
          this.paused
        );
        if (this._ventHazardActive) {
          this.sound.playVentSizzle();
        } else if (this._spoolTaut) {
          this.sound.playErrorCue('spool-taut');
        } else if (this._outOfOrderActive) {
          this.sound.playErrorCue('out-of-order');
        } else if (this._wrongDirectionActive) {
          this.sound.playErrorCue('wrong-dir');
        } else if (this._snagActive) {
          this.sound.playErrorCue('snag');
        }
      }

      this._checkOutcome(dt);
    }

    render(ctx) {
      ctx.save();
      ctx.translate(this.stage.offsetX, this.stage.offsetY);
      ctx.scale(this.stage.scale, this.stage.scale);

      this._drawChamberBounds(ctx);
      this._drawChamberEffects(ctx);
      this._drawSeamBlueprint(ctx);
      this._drawMagmaVents(ctx);
      this._drawBasaltPillars(ctx);
      this._drawOriginSpool(ctx);
      this._drawSeamAnimations(ctx);
      this._drawBobbins(ctx);
      this._drawChamberFog(ctx);
      this._drawThread(ctx);
      this._drawShuttle(ctx);
      if (this._finale.active) {
        this._drawFinaleAnimation(ctx);
      }
      this._drawSparks(ctx);

      ctx.restore();
    }

    _onPointerDown(event) {
      if (this.sound) {
        this.sound.unlock();
      }
      if (!this.active || this.paused) return;
      if (event.button !== undefined && event.button !== 0 && event.pointerType === 'mouse') return;
      if (this.pointer.active && this.pointer.id !== null && event.pointerId !== this.pointer.id) {
        return;
      }
      if (event.cancelable) {
        event.preventDefault();
      }

      const pos = this.stage.clientToLogical(event.clientX, event.clientY);
      this.pointer.active = true;
      this.pointer.id = event.pointerId;
      this.pointer.x = pos.x;
      this.pointer.y = pos.y;

      try {
        this.stage.canvas.setPointerCapture(event.pointerId);
      } catch (_) {
        // Ignore if pointer capture is unsupported
      }
    }

    _onPointerMove(event) {
      if (!this.active || this.paused || !this.pointer.active) return;
      if (this.pointer.id !== null && event.pointerId !== this.pointer.id) return;

      const pos = this.stage.clientToLogical(event.clientX, event.clientY);
      this.pointer.x = pos.x;
      this.pointer.y = pos.y;
    }

    _onPointerUp(event) {
      if (this.pointer.id !== null && event.pointerId !== this.pointer.id) return;
      this._releasePointer();
    }

    _moveShuttle(dt) {
      const dx = this.pointer.x - this.tip.x;
      const dy = this.pointer.y - this.tip.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 0.35) return;

      const maxStepDist = 760 * dt;
      const easedDist = Math.min(dist, maxStepDist, dist * Math.min(1, 16 * dt));
      const moveX = (dx / dist) * easedDist;
      const moveY = (dy / dist) * easedDist;

      this.tip.vx = moveX / Math.max(dt, 1e-4);
      this.tip.vy = moveY / Math.max(dt, 1e-4);
      this.tip.angle = Math.atan2(dy, dx);

      const subSteps = Math.max(1, Math.ceil(easedDist / 4));
      const stepX = moveX / subSteps;
      const stepY = moveY / subSteps;

      for (let s = 0; s < subSteps; s += 1) {
        let nx = MathUtil.clamp(this.tip.x + stepX, PLAY_BOUNDS.minX, PLAY_BOUNDS.maxX);
        let ny = MathUtil.clamp(this.tip.y + stepY, PLAY_BOUNDS.minY, PLAY_BOUNDS.maxY);

        const resolved = this._resolveSolidCollisions(nx, ny);
        nx = resolved.x;
        ny = resolved.y;

        // Check if live segment crosses any basalt pillar or exceeds spool supply
        const last = this.anchors[this.anchors.length - 1];
        const curSpan = Math.hypot(this.tip.x - last.x, this.tip.y - last.y);
        const nextSpan = Math.hypot(nx - last.x, ny - last.y);
        const lockedUsed = Math.max(0, this.threadUsedPx - curSpan);

        if (lockedUsed + nextSpan > this.threadMaxPx && nextSpan > curSpan) {
          this._spoolTaut = true;
          const maxSpan = Math.max(0, this.threadMaxPx - lockedUsed);
          if (maxSpan > 1e-3 && nextSpan > 1e-4) {
            const dxMax = nx - last.x;
            const dyMax = ny - last.y;
            const projX = last.x + (dxMax / nextSpan) * maxSpan;
            const projY = last.y + (dyMax / nextSpan) * maxSpan;
            const clamped = this._resolveSolidCollisions(projX, projY);
            const clampedSpan = Math.hypot(clamped.x - last.x, clamped.y - last.y);
            if (
              lockedUsed + clampedSpan <= this.threadMaxPx + 0.5 &&
              !this._findBlockingPillar(last.x, last.y, clamped.x, clamped.y)
            ) {
              nx = clamped.x;
              ny = clamped.y;
            } else {
              if (Math.random() < 0.35) {
                this._spawnSparks(this.tip.x, this.tip.y, 1, '#ff9436');
              }
              break;
            }
          } else {
            if (Math.random() < 0.35) {
              this._spawnSparks(this.tip.x, this.tip.y, 1, '#ff9436');
            }
            break;
          }
        }

        const snagPillar = this._findBlockingPillar(last.x, last.y, nx, ny);
        if (snagPillar) {
          this._snagActive = true;
          // Try sliding perpendicular to snag normal if possible
          const slid = this._trySlideAroundPillar(last, this.tip.x, this.tip.y, stepX, stepY, snagPillar);
          if (slid) {
            this.tip.x = slid.x;
            this.tip.y = slid.y;
          } else {
            if (Math.random() < 0.45) {
              this._spawnSparks(nx, ny, 2, '#ff9436');
            }
            break;
          }
        } else {
          this.tip.x = nx;
          this.tip.y = ny;
        }

        this._unwrapThread();
        this._wrapThread();
      }
    }

    _resolveSolidCollisions(x, y) {
      let rx = MathUtil.clamp(x, PLAY_BOUNDS.minX, PLAY_BOUNDS.maxX);
      let ry = MathUtil.clamp(y, PLAY_BOUNDS.minY, PLAY_BOUNDS.maxY);

      for (let pass = 0; pass < 2; pass += 1) {
        for (let i = 0; i < this.bobbins.length; i += 1) {
          const b = this.bobbins[i];
          const minD = b.coreR + this.shuttleR;
          const dx = rx - b.x;
          const dy = ry - b.y;
          const d = Math.hypot(dx, dy);
          if (d < minD) {
            const nx = d > 1e-4 ? dx / d : 0;
            const ny = d > 1e-4 ? dy / d : -1;
            rx = b.x + nx * minD;
            ry = b.y + ny * minD;
          }
        }

        for (let i = 0; i < this.pillars.length; i += 1) {
          const p = this.pillars[i];
          const minD = p.r + this.shuttleR;
          const dx = rx - p.x;
          const dy = ry - p.y;
          const d = Math.hypot(dx, dy);
          if (d < minD) {
            const nx = d > 1e-4 ? dx / d : 0;
            const ny = d > 1e-4 ? dy / d : -1;
            rx = p.x + nx * minD;
            ry = p.y + ny * minD;
            this._snagActive = true;
          }
        }

        rx = MathUtil.clamp(rx, PLAY_BOUNDS.minX, PLAY_BOUNDS.maxX);
        ry = MathUtil.clamp(ry, PLAY_BOUNDS.minY, PLAY_BOUNDS.maxY);
      }

      return { x: rx, y: ry };
    }

    _findBlockingPillar(ax, ay, bx, by) {
      for (let i = 0; i < this.pillars.length; i += 1) {
        const p = this.pillars[i];
        if (MathUtil.segmentIntersectsCircle(ax, ay, bx, by, p.x, p.y, p.r + 2)) {
          return p;
        }
      }
      return null;
    }

    _trySlideAroundPillar(last, curX, curY, stepX, stepY, pillar) {
      const candidates = [];
      const stepLen = Math.hypot(stepX, stepY);
      const rdx = curX - pillar.x;
      const rdy = curY - pillar.y;
      const rDist = Math.hypot(rdx, rdy);
      if (rDist > 1e-4 && stepLen > 1e-4) {
        const nx = rdx / rDist;
        const ny = rdy / rDist;
        const txA = -ny;
        const tyA = nx;
        const dotA = txA * stepX + tyA * stepY;
        const sign = dotA >= 0 ? 1 : -1;
        candidates.push({ x: curX + txA * sign * stepLen, y: curY + tyA * sign * stepLen });
        candidates.push({ x: curX - txA * sign * stepLen, y: curY - tyA * sign * stepLen });
      }
      candidates.push({ x: curX + stepX, y: curY });
      candidates.push({ x: curX, y: curY + stepY });

      for (let i = 0; i < candidates.length; i += 1) {
        const c = this._resolveSolidCollisions(
          MathUtil.clamp(candidates[i].x, PLAY_BOUNDS.minX, PLAY_BOUNDS.maxX),
          MathUtil.clamp(candidates[i].y, PLAY_BOUNDS.minY, PLAY_BOUNDS.maxY)
        );
        if (!this._findBlockingPillar(last.x, last.y, c.x, c.y)) {
          return c;
        }
      }
      if (Math.random() < 0.35) {
        this._spawnSparks(pillar.x, pillar.y, 1, '#ff9436');
      }
      return null;
    }

    _getBobbin(id) {
      for (let i = 0; i < this.bobbins.length; i += 1) {
        if (this.bobbins[i].id === id) return this.bobbins[i];
      }
      return null;
    }

    _unwrapThread() {
      let guard = 0;
      while (this.anchors.length >= 2 && guard < 16) {
        guard += 1;
        const curr = this.anchors[this.anchors.length - 1];
        if (curr.bobbinId === null) break;

        const prev = this.anchors[this.anchors.length - 2];
        const cross =
          (curr.x - prev.x) * (this.tip.y - curr.y) -
          (curr.y - prev.y) * (this.tip.x - curr.x);

        if (cross * curr.side <= 0) {
          const b = this._getBobbin(curr.bobbinId);
          if (
            b &&
            !MathUtil.segmentIntersectsCircle(
              prev.x,
              prev.y,
              this.tip.x,
              this.tip.y,
              b.x,
              b.y,
              b.coreR - 2
            ) &&
            !this._findBlockingPillar(prev.x, prev.y, this.tip.x, this.tip.y)
          ) {
            this.anchors.pop();
            if (this.sound) {
              this.sound.playUnwrapTick();
            }
            continue;
          }
        }
        break;
      }
    }

    _wrapThread() {
      let guard = 0;
      while (guard < 16 && this.anchors.length < 1200) {
        guard += 1;
        const last = this.anchors[this.anchors.length - 1];
        let bestHit = null;

        for (let i = 0; i < this.bobbins.length; i += 1) {
          const b = this.bobbins[i];
          const hit = MathUtil.segmentCircleClosest(
            last.x,
            last.y,
            this.tip.x,
            this.tip.y,
            b.x,
            b.y,
            b.hitR
          );
          if (!hit) continue;
          if (last.bobbinId === b.id && hit.t < 0.03) continue;
          if (!bestHit || hit.t < bestHit.hit.t) {
            bestHit = { bobbin: b, hit };
          }
        }

        if (!bestHit) break;

        const b = bestHit.bobbin;
        const dx = this.tip.x - last.x;
        const dy = this.tip.y - last.y;
        const det = dx * (b.y - last.y) - dy * (b.x - last.x);
        const side = det >= 0 ? 1 : -1;

        let nextAngle;
        if (last.bobbinId === b.id) {
          nextAngle = last.angle + side * PEG_STEP;
        } else {
          const distToLast = Math.hypot(last.x - b.x, last.y - b.y);
          const baseAngle = Math.atan2(last.y - b.y, last.x - b.x);
          const ratio = MathUtil.clamp(b.wrapR / Math.max(distToLast, b.wrapR + 0.01), -1, 1);
          nextAngle = baseAngle + side * Math.acos(ratio);
        }

        let vx = b.x + Math.cos(nextAngle) * b.wrapR;
        let vy = b.y + Math.sin(nextAngle) * b.wrapR;

        if (Math.hypot(vx - last.x, vy - last.y) < 1.5) {
          nextAngle += side * PEG_STEP;
          vx = b.x + Math.cos(nextAngle) * b.wrapR;
          vy = b.y + Math.sin(nextAngle) * b.wrapR;
        }

        this.anchors.push({
          x: vx,
          y: vy,
          bobbinId: b.id,
          angle: nextAngle,
          side,
        });

        const ratio = MathUtil.clamp(b.validWraps / Math.max(0.5, b.requiredWraps), 0, 1);
        if (this.sound) {
          this.sound.playWrapTick(ratio, b.isCurrentTarget);
        }
        this._spawnRipple(
          b.x,
          b.y,
          b.collarR + 2,
          b.collarR + 18,
          b.isCurrentTarget ? '#ffb44c' : '#ff6a2b',
          1.4,
          0.28
        );
      }
    }

    _extractWrapRuns() {
      let runCount = 0;
      let current = null;

      for (let i = 1; i < this.anchors.length; i += 1) {
        const a = this.anchors[i];
        const prev = this.anchors[i - 1];
        if (!a.bobbinId) {
          current = null;
          continue;
        }

        if (!current || current.bobbinId !== a.bobbinId) {
          current = this._runsPool[runCount];
          if (!current) {
            current = { bobbinId: a.bobbinId, lockedRadians: 0, visualRadians: 0 };
            this._runsPool.push(current);
          } else {
            current.bobbinId = a.bobbinId;
            current.lockedRadians = 0;
            current.visualRadians = 0;
          }
          runCount += 1;
        }

        if (prev.bobbinId === a.bobbinId) {
          const delta = MathUtil.angleDiff(prev.angle, a.angle);
          current.lockedRadians += delta;
          current.visualRadians += delta;
        }
      }

      this._runsPool.length = runCount;
      const runs = this._runsPool;

      const last = this.anchors[this.anchors.length - 1];
      if (last && last.bobbinId && current && current.bobbinId === last.bobbinId) {
        const activeBobbin = this._getBobbin(last.bobbinId);
        if (activeBobbin) {
          const tipAngle = Math.atan2(this.tip.y - activeBobbin.y, this.tip.x - activeBobbin.x);
          const partial = MathUtil.angleDiff(last.angle, tipAngle);
          if (partial * last.side > 0) {
            current.visualRadians += MathUtil.clamp(partial, -PEG_STEP * 1.8, PEG_STEP * 1.8);
          }
        }
      }

      return runs;
    }

    _recomputeLengthAndWraps() {
      let totalLen = 0;
      for (let i = 1; i < this.anchors.length; i += 1) {
        totalLen += Math.hypot(
          this.anchors[i].x - this.anchors[i - 1].x,
          this.anchors[i].y - this.anchors[i - 1].y
        );
      }
      const last = this.anchors[this.anchors.length - 1];
      totalLen += Math.hypot(this.tip.x - last.x, this.tip.y - last.y);
      this.threadUsedPx = totalLen;

      // Reset per-bobbin wrap totals
      for (let i = 0; i < this.bobbins.length; i += 1) {
        const b = this.bobbins[i];
        b.wrappedRadians = 0;
        b.visualRadians = 0;
        b.validWraps = 0;
        b.invalidReverse = false;
        b.outOfOrder = false;
        b.isCurrentTarget = false;
      }

      const runs = this._extractWrapRuns();

      // Accumulate raw wrap visuals per bobbin
      for (let i = 0; i < runs.length; i += 1) {
        const b = this._getBobbin(runs[i].bobbinId);
        if (b) {
          b.wrappedRadians += runs[i].lockedRadians;
          b.visualRadians += runs[i].visualRadians;
        }
      }

      this._validateSeamPattern(runs);
    }

    _validateSeamPattern(runs) {
      const steps = this.seamState.steps;
      const incorrectSections = [];
      this._wrongDirectionActive = false;
      this._outOfOrderActive = false;
      this._overWindActive = false;

      // Reset step states
      for (let i = 0; i < steps.length; i += 1) {
        steps[i]._wasCompleted = steps[i].status === 'completed';
        steps[i].status = 'pending';
        steps[i].progress = 0;
        steps[i].error = null;
      }

      let stepIdx = 0;

      for (let i = 0; i < runs.length; i += 1) {
        const run = runs[i];
        const lockedTurns = run.lockedRadians / (Math.PI * 2);
        const visualTurns = run.visualRadians / (Math.PI * 2);
        const absVisualTurns = Math.abs(visualTurns);

        if (stepIdx >= steps.length) {
          if (absVisualTurns >= 0.25) {
            const extraBobbin = this._getBobbin(run.bobbinId);
            if (extraBobbin) extraBobbin.outOfOrder = true;
            this._outOfOrderActive = true;
            incorrectSections.push({
              bobbinId: run.bobbinId,
              reason: 'extra-wrap',
              stepIndex: steps.length - 1,
            });
          }
          continue;
        }

        const expected = steps[stepIdx];
        const b = this._getBobbin(run.bobbinId);

        // Ignore tiny incidental grazes (< 0.14 turns) unless it's the active target bobbin
        if (absVisualTurns < 0.14 && run.bobbinId !== expected.bobbinId) {
          continue;
        }

        if (run.bobbinId === expected.bobbinId) {
          let validLocked = 0;
          let validVisual = 0;
          let wrongDir = false;

          if (expected.dir === 'CW') {
            validLocked = Math.max(0, lockedTurns);
            validVisual = Math.max(0, visualTurns);
            wrongDir = visualTurns < -0.14;
          } else if (expected.dir === 'CCW') {
            validLocked = Math.max(0, -lockedTurns);
            validVisual = Math.max(0, -visualTurns);
            wrongDir = visualTurns > 0.14;
          } else {
            validLocked = Math.abs(lockedTurns);
            validVisual = Math.abs(visualTurns);
          }

          if (wrongDir) {
            if (b) b.invalidReverse = true;
            this._wrongDirectionActive = true;
            expected.status = 'incorrect';
            expected.error = 'wrong-dir';
            incorrectSections.push({
              bobbinId: run.bobbinId,
              reason: 'wrong-dir',
              stepIndex: stepIdx,
            });
          } else if (validLocked >= expected.wraps - 0.1) {
            expected.status = 'completed';
            expected.progress = 1;
            if (validVisual > expected.wraps + 0.65 && stepIdx < steps.length - 1) {
              this._overWindActive = true;
            }
            if (b) {
              b.validWraps = Math.max(expected.wraps, validVisual);
              b.completed = true;
            }
            if (!expected._wasCompleted) {
              this._completionFlash = 1;
              if (b) {
                b.completeAnim = 1;
                this._spawnSparks(b.x, b.y, 18, '#ffd485');
                this._spawnRipple(b.x, b.y, b.collarR, b.collarR + 36, '#ffd485', 2.4, 0.55);
                const prevStep = stepIdx > 0 ? steps[stepIdx - 1] : null;
                const prevNode = prevStep ? this._getBobbin(prevStep.bobbinId) : this.origin;
                if (prevNode) {
                  this._spawnSeamArc(prevNode.x, prevNode.y, b.x, b.y);
                }
              }
              const nextStep = steps[stepIdx + 1];
              const isGroupShift = Boolean(
                expected.group && nextStep && nextStep.group && nextStep.group !== expected.group
              );
              if (this.sound) {
                this.sound.playSeamComplete(stepIdx, isGroupShift);
              }
              if (nextStep) {
                const nextDir = nextStep.dir === 'ANY' ? 'either way' : nextStep.dir;
                const groupShift =
                  isGroupShift
                    ? `Pattern ${expected.group} complete! Pattern ${nextStep.group}: `
                    : `Seam 0${stepIdx + 1} locked! Next: `;
                this._setFeedback(
                  `${groupShift}${nextStep.label} (${nextStep.wraps}x ${nextDir})`,
                  'valid',
                  3.2
                );
              } else {
                this._setFeedback(`Final seam locked!`, 'valid', 2.0);
              }
            }
            stepIdx += 1;
          } else {
            expected.status = 'active';
            expected.progress = MathUtil.clamp(validVisual / expected.wraps, 0, 1);
            if (b) {
              b.validWraps = validVisual;
              b.completed = false;
            }
          }
        } else {
          // Wound around a different bobbin out of order
          if (b) b.outOfOrder = true;
          this._outOfOrderActive = true;
          incorrectSections.push({
            bobbinId: run.bobbinId,
            reason: 'out-of-order',
            stepIndex: stepIdx,
          });
        }
      }

      // Mark active target step if pattern isn't finished yet
      if (stepIdx < steps.length && steps[stepIdx].status === 'pending') {
        steps[stepIdx].status = 'active';
      }

      for (let i = 0; i < this.bobbins.length; i += 1) {
        const b = this.bobbins[i];
        const idxs = b._stepIndices || [];
        let activeForBobbin = null;
        for (let j = 0; j < idxs.length; j += 1) {
          const st = steps[idxs[j]];
          if (st && st.status !== 'completed') {
            activeForBobbin = st;
            break;
          }
        }
        const displayStep =
          activeForBobbin || (idxs.length > 0 ? steps[idxs[idxs.length - 1]] : null);

        if (displayStep) {
          b.orderNumber = displayStep.index + 1;
          b.dir = displayStep.dir;
          b.requiredWraps = displayStep.wraps;
          b.validWraps =
            displayStep.status === 'completed'
              ? displayStep.wraps
              : displayStep.progress * displayStep.wraps;
          b.completed = !activeForBobbin && idxs.length > 0;
        } else {
          b.completed = false;
        }

        b.isCurrentTarget = Boolean(
          stepIdx < steps.length && steps[stepIdx].bobbinId === b.id
        );
      }

      let progressSum = 0;
      let completedCount = 0;
      for (let i = 0; i < steps.length; i += 1) {
        progressSum += steps[i].progress;
        if (steps[i].status === 'completed') completedCount += 1;
      }

      this.seamState.activeStepIndex = stepIdx;
      this.seamState.completedCount = completedCount;
      this.seamState.incorrectSections = incorrectSections;
      this._lastCompletedCount = completedCount;
      this.progress = steps.length > 0 ? progressSum / steps.length : 0;
    }

    _checkVentHazards() {
      if (this.vents.length === 0) return;
      const tipMargin = this.shuttleR - 1;

      for (let i = 0; i < this.vents.length; i += 1) {
        const vent = this.vents[i];
        const segHitR = Math.max(4, vent.r - 2);
        if (Math.hypot(this.tip.x - vent.x, this.tip.y - vent.y) <= vent.r + tipMargin) {
          this._ventHazardActive = true;
          if (Math.random() < 0.5) {
            this._spawnSparks(this.tip.x, this.tip.y, 2, '#ff4524');
          }
          return;
        }

        for (let j = 1; j < this.anchors.length; j += 1) {
          const a = this.anchors[j - 1];
          const b = this.anchors[j];
          if (MathUtil.segmentIntersectsCircle(a.x, a.y, b.x, b.y, vent.x, vent.y, segHitR)) {
            this._ventHazardActive = true;
            return;
          }
        }

        const last = this.anchors[this.anchors.length - 1];
        if (MathUtil.segmentIntersectsCircle(last.x, last.y, this.tip.x, this.tip.y, vent.x, vent.y, segHitR)) {
          this._ventHazardActive = true;
          return;
        }
      }
    }

    _checkThreadSufficiency() {
      const remainingPx = Math.max(0, this.threadMaxPx - this.threadUsedPx);
      const steps = this.seamState.steps;
      let neededPx = 0;
      let prevX = this.tip.x;
      let prevY = this.tip.y;

      for (let i = this.seamState.activeStepIndex; i < steps.length; i += 1) {
        const step = steps[i];
        if (step.status === 'completed') continue;
        const b = this._getBobbin(step.bobbinId);
        if (!b) continue;

        const distToBobbin = Math.max(0, Math.hypot(b.x - prevX, b.y - prevY) - b.wrapR);
        const remainingTurns = Math.max(0, step.wraps * (1 - step.progress));
        neededPx += distToBobbin + remainingTurns * Math.PI * 2 * b.wrapR * 0.88;
        prevX = b.x;
        prevY = b.y;
      }

      this._insufficientThread =
        this.seamState.completedCount < steps.length && remainingPx < neededPx * 0.9;
    }

    _updateTension(dt) {
      const speed = Math.hypot(this.tip.vx, this.tip.vy);
      const speedFactor = MathUtil.clamp(speed / 760, 0, 1);
      const spoolRatio = MathUtil.clamp(this.threadUsedPx / this.threadMaxPx, 0, 1);
      const lowSpoolStrain = spoolRatio > 0.78 ? (spoolRatio - 0.78) * 0.42 : 0;
      const baseline = 0.12 + speedFactor * 0.15 + spoolRatio * 0.12 + lowSpoolStrain;

      let rate = 0;
      if (this._ventHazardActive) rate += 0.62;
      if (this._snagActive) rate += 0.44;
      if (this._wrongDirectionActive) rate += 0.34;
      if (this._outOfOrderActive) rate += 0.28;
      if (this._spoolTaut) rate += 0.48;
      rate *= this.tensionScale;

      if (rate > 0) {
        this.tension = MathUtil.clamp(this.tension + rate * dt, baseline, 1);
      } else {
        const relax = (baseline - this.tension) * Math.min(1, 3.4 * dt);
        this.tension = MathUtil.clamp(this.tension + relax, 0.08, 1);
      }
      if (this.tension > this.peakTension) {
        this.peakTension = this.tension;
      }
    }

    _updateBobbinVisuals(dt) {
      for (let i = 0; i < this.bobbins.length; i += 1) {
        const b = this.bobbins[i];
        const targetGlow = b.completed ? 1 : MathUtil.clamp(b.validWraps / b.requiredWraps, 0, 1) * 0.7;
        b.glowPulse += (targetGlow - b.glowPulse) * Math.min(1, 8 * dt);
      }
    }

    _evaluateFeedback() {
      const activeStep = this.seamState.steps[this.seamState.activeStepIndex];
      if (this._ventHazardActive) {
        this._setFeedback('Magma vent contact — pull thread clear!', 'danger', 0.4);
      } else if (this._spoolTaut || this.threadMaxPx - this.threadUsedPx <= 4) {
        this._setFeedback('Spool limit reached — unwind to recover slack!', 'danger', 0.45);
      } else if (this._outOfOrderActive && activeStep) {
        this._setFeedback(
          `Wrong seam order — unwind & wrap Seam 0${activeStep.index + 1} (${activeStep.label}) first`,
          'danger',
          0.5
        );
      } else if (this._wrongDirectionActive && activeStep) {
        this._setFeedback(
          `Wrong direction on Seam 0${activeStep.index + 1} — wind ${activeStep.dir}`,
          'warn',
          0.4
        );
      } else if (this._snagActive) {
        this._setFeedback('Thread snagged on basalt pillar — tension rising', 'warn', 0.4);
      } else if (this.tension >= this.maxTension - 0.14) {
        this._setFeedback(
          `Critical tension (${Math.round(this.maxTension * 100)}% limit) — slow drag or clear snag!`,
          'danger',
          0.4
        );
      } else if (this._overWindActive && activeStep) {
        this._setFeedback(
          `Extra wraps on completed bobbin — advance to Seam 0${activeStep.index + 1} (${activeStep.label})`,
          'warn',
          0.4
        );
      } else if (this._insufficientThread) {
        this._setFeedback('Insufficient spool for remaining seams — unwind excess slack', 'warn', 0.45);
      } else if (this.threadMaxPx - this.threadUsedPx < this.threadMaxPx * 0.16) {
        this._setFeedback('Low spool remaining — keep route tight', 'warn', 0.4);
      } else if (this._fogWarningTarget && this.feedback.ttl <= 0) {
        this._setFeedback(
          `Ash-fog drifting over ${this._fogWarningTarget.label} — note ${this._fogWarningTarget.dir} wind`,
          'neutral',
          0.6
        );
      }
    }

    _initChamberFog(chamber) {
      const cfg = chamber.fog || {
        label: 'Light Mist',
        count: 2,
        speed: 36,
        maxOpacity: 0.28,
        maxOcclusion: 0.4,
        rx: 175,
        ry: 120,
      };
      this.chamberFog = [];

      const bobbins = chamber.bobbins || [];
      for (let i = 0; i < cfg.count; i += 1) {
        const dir = i % 2 === 0 ? 1 : -1;
        const anchorBobbin = bobbins.length > 0 ? bobbins[i % bobbins.length] : null;
        const baseY = anchorBobbin
          ? anchorBobbin.y + ((i % 3) - 1) * 26
          : 230 + (i / Math.max(1, cfg.count)) * 280;

        this.chamberFog.push({
          x: ((i + 0.5) / cfg.count) * (LOGICAL_WIDTH + cfg.rx * 2) - cfg.rx,
          baseY: MathUtil.clamp(baseY, PLAY_BOUNDS.minY + 40, PLAY_BOUNDS.maxY - 40),
          y: baseY,
          rx: cfg.rx * (0.92 + (i % 3) * 0.08),
          ry: cfg.ry * (0.92 + ((i + 1) % 3) * 0.07),
          vx: dir * cfg.speed * (0.88 + (i % 3) * 0.12),
          opacity: cfg.maxOpacity * (0.85 + (i % 2) * 0.15),
          phase: i * 1.7,
        });
      }
    }

    _updateChamberFog(dt) {
      if (!this.chamberFog || this.chamberFog.length === 0) return;

      const motionScale = this.reducedMotion ? 0.25 : 1;
      const step = dt * motionScale;
      const fogCfg = this.chamber.fog || { maxOcclusion: 0.5 };

      for (let i = 0; i < this.chamberFog.length; i += 1) {
        const f = this.chamberFog[i];
        f.x += f.vx * step;
        f.y = f.baseY + Math.sin(this.time * 0.65 + f.phase) * 18;

        const margin = f.rx + 40;
        if (f.vx > 0 && f.x > LOGICAL_WIDTH + margin) {
          f.x = -margin;
        } else if (f.vx < 0 && f.x < -margin) {
          f.x = LOGICAL_WIDTH + margin;
        }
      }

      let warningTarget = null;
      for (let i = 0; i < this.bobbins.length; i += 1) {
        const b = this.bobbins[i];
        let rawDensity = 0;
        let approachSignal = 0;

        for (let j = 0; j < this.chamberFog.length; j += 1) {
          const f = this.chamberFog[j];
          const nx = (b.x - f.x) / f.rx;
          const ny = (b.y - f.y) / f.ry;
          const d2 = nx * nx + ny * ny;
          if (d2 < 1) {
            rawDensity += Math.pow(1 - d2, 1.35);
          }

          // Sample upstream along fog velocity (1.0s to 2.3s ahead) for early warning
          for (let k = 0; k < FOG_LOOK_TIMES.length; k += 1) {
            const fx = f.x + f.vx * FOG_LOOK_TIMES[k] * motionScale;
            const anx = (b.x - fx) / (f.rx * 1.05);
            const any = (b.y - f.y) / (f.ry * 1.05);
            const ad2 = anx * anx + any * any;
            if (ad2 < 1) {
              approachSignal = Math.max(approachSignal, Math.pow(1 - ad2, 1.1));
            }
          }
        }

        // Fair near-shuttle thermal clearing so close-range winding stays readable
        const distToShuttle = Math.hypot(b.x - this.tip.x, b.y - this.tip.y);
        const heatClear =
          distToShuttle < 110
            ? MathUtil.clamp(1 - (distToShuttle - 42) / 68, 0, 0.78)
            : 0;

        const targetOcc = MathUtil.clamp(rawDensity, 0, 1) * fogCfg.maxOcclusion * (1 - heatClear);
        b.fogOcclusion += (targetOcc - b.fogOcclusion) * Math.min(1, 5.5 * dt);

        const targetWarn =
          b.fogOcclusion < 0.42 && !b.completed ? MathUtil.clamp(approachSignal, 0, 1) : 0;
        b.fogWarning += (targetWarn - b.fogWarning) * Math.min(1, 6 * dt);

        if (b.isCurrentTarget && !b.completed && b.fogWarning > 0.45 && b.fogOcclusion < 0.36) {
          warningTarget = b;
        }
      }

      this._fogWarningTarget = warningTarget;
    }

    _setFeedback(text, tone, ttl) {
      this.feedback.text = text;
      this.feedback.tone = tone;
      this.feedback.ttl = ttl;
    }

    _checkOutcome(dt) {
      const remainingM = Math.max(0, (this.threadMaxPx - this.threadUsedPx) / PIXELS_PER_METER);
      const steps = this.seamState.steps;
      const patternComplete =
        steps.length > 0 &&
        this.seamState.completedCount === steps.length &&
        this.seamState.incorrectSections.length === 0 &&
        !this._ventHazardActive &&
        !this._snagActive;

      if (patternComplete && this.tension < this.maxTension && remainingM > 0) {
        const summary = {
          chamber: this.chamber,
          elapsedSec: this.elapsedSec,
          threadLeftM: Math.round(remainingM),
          peakTensionPct: Math.round(this.peakTension * 100),
          progressPct: 100,
        };

        this.active = false;
        this.pointer.active = false;

        if (this.chamber.id === CHAMBERS.length) {
          this._startFinale(summary);
          return;
        }

        if (this.sound) {
          this.sound.playVictory(false);
        }
        this.paused = true;
        if (typeof this.callbacks.onVictory === 'function') {
          this.callbacks.onVictory(summary);
        }
        return;
      }

      if (this.tension >= this.maxTension - 0.01) {
        this._overTensionTimer += dt;
      } else {
        this._overTensionTimer = Math.max(0, this._overTensionTimer - dt * 2);
      }

      if (remainingM <= 0.4 || this._spoolTaut) {
        this._spoolExhaustedTimer += dt;
      } else {
        this._spoolExhaustedTimer = Math.max(0, this._spoolExhaustedTimer - dt * 2);
      }

      let failReason = null;
      if (this._overTensionTimer >= 0.28) {
        failReason = this._ventHazardActive
          ? 'Magma vent heat severed the filament.'
          : `Thread tension exceeded the ${Math.round(this.maxTension * 100)}% chamber limit.`;
      } else if (this._spoolExhaustedTimer >= 0.65) {
        failReason = 'Spool exhausted before the seam pattern could lock.';
      } else if (this.timeRemaining <= 0) {
        failReason = 'Chamber timer expired before stabilization.';
      }

      if (failReason) {
        this.active = false;
        this.paused = true;
        this.pointer.active = false;
        if (this.sound) {
          this.sound.playFailure();
        }
        if (typeof this.callbacks.onFailure === 'function') {
          this.callbacks.onFailure({
            chamber: this.chamber,
            reason: failReason,
            elapsedSec: this.elapsedSec,
            timeRemainingSec: this.timeRemaining,
            threadLeftM: Math.max(0, Math.round(remainingM)),
            progressPct: Math.round(this.progress * 100),
          });
        }
      }
    }

    _emitTelemetry() {
      if (typeof this.callbacks.onTelemetry !== 'function') return;
      const threadLeftPx = Math.max(0, this.threadMaxPx - this.threadUsedPx);
      const threadPct = Math.round((threadLeftPx / this.threadMaxPx) * 100);
      const tensionPct = Math.round(this.tension * 100);

      const spoolLevel =
        this._spoolTaut || threadPct <= 6 || this._insufficientThread
          ? 'critical'
          : threadPct <= 22
          ? 'low'
          : 'ok';

      const spoolLabel =
        this._spoolTaut || threadPct <= 6
          ? 'Exhausted'
          : this._insufficientThread
          ? 'Insufficient'
          : threadPct <= 22
          ? 'Low'
          : 'Sufficient';

      const maxTensionPct = Math.round(this.maxTension * 100);
      const warnThreshold = Math.max(40, maxTensionPct - 32);
      const critThreshold = Math.max(55, maxTensionPct - 14);
      const tensionLabel =
        tensionPct >= critThreshold
          ? `Critical · Max ${maxTensionPct}%`
          : tensionPct >= warnThreshold
          ? `Taut · Max ${maxTensionPct}%`
          : `Calm · Max ${maxTensionPct}%`;

      const payload = this._telemetryPayload;
      payload.chamber = this.chamber;
      payload.threadLeftM = Math.round(threadLeftPx / PIXELS_PER_METER);
      payload.threadPct = threadPct;
      payload.spoolLevel = spoolLevel;
      payload.spoolLabel = spoolLabel;
      payload.tensionPct = tensionPct;
      payload.maxTensionPct = maxTensionPct;
      payload.tensionLevel =
        tensionPct >= critThreshold ? 'critical' : tensionPct >= warnThreshold ? 'warn' : 'normal';
      payload.tensionLabel = tensionLabel;
      payload.progressPct = Math.round(this.progress * 100);
      payload.timeRemainingSec = this.timeRemaining;
      payload.feedbackText = this.feedback.text;
      payload.feedbackTone = this.feedback.tone;
      payload.seamState = this.seamState;
      this.callbacks.onTelemetry(payload);
    }

    _spawnSparks(x, y, count, color) {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 45 + Math.random() * 145;
        this.sparks.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 20,
          life: 0.35 + Math.random() * 0.35,
          maxLife: 0.7,
          radius: 1.5 + Math.random() * 2.2,
          color,
        });
      }
    }

    _updateSparks(dt) {
      for (let i = this.sparks.length - 1; i >= 0; i -= 1) {
        const s = this.sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          const last = this.sparks.pop();
          if (i < this.sparks.length) this.sparks[i] = last;
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 120 * dt;
      }
    }

    _spawnRipple(x, y, startR, maxR, color, lineWidth = 2, duration = 0.45) {
      if (this.reducedMotion || this.wrapRipples.length > 24) return;
      this.wrapRipples.push({
        x,
        y,
        r: startR,
        maxR,
        life: duration,
        maxLife: duration,
        color,
        lineWidth,
      });
    }

    _spawnSeamArc(x0, y0, x1, y1) {
      if (this.reducedMotion || this.seamArcs.length > 10) return;
      this.seamArcs.push({
        x0,
        y0,
        x1,
        y1,
        life: 0.65,
        maxLife: 0.65,
      });
    }

    _updateVisualEffects(dt) {
      for (let i = 0; i < this.bobbins.length; i += 1) {
        if (this.bobbins[i].completeAnim > 0) {
          this.bobbins[i].completeAnim = Math.max(0, this.bobbins[i].completeAnim - dt * 1.7);
        }
      }

      for (let i = this.wrapRipples.length - 1; i >= 0; i -= 1) {
        const r = this.wrapRipples[i];
        r.life -= dt;
        if (r.life <= 0) {
          const last = this.wrapRipples.pop();
          if (i < this.wrapRipples.length) this.wrapRipples[i] = last;
        }
      }

      for (let i = this.seamArcs.length - 1; i >= 0; i -= 1) {
        const a = this.seamArcs[i];
        a.life -= dt;
        if (a.life <= 0) {
          const last = this.seamArcs.pop();
          if (i < this.seamArcs.length) this.seamArcs[i] = last;
        }
      }

      if (this.active && !this.paused && !this.reducedMotion) {
        const speed = Math.hypot(this.tip.vx, this.tip.vy);
        if (speed > 75) {
          this.shuttleWake.push({ x: this.tip.x, y: this.tip.y, life: 0.24, maxLife: 0.24 });
          if (this.shuttleWake.length > 14) {
            this.shuttleWake.shift();
          }
        }
      }

      for (let i = this.shuttleWake.length - 1; i >= 0; i -= 1) {
        this.shuttleWake[i].life -= dt;
        if (this.shuttleWake[i].life <= 0) {
          this.shuttleWake.splice(i, 1);
        }
      }
    }

    _drawSeamAnimations(ctx) {
      if (this.seamArcs.length === 0 && this.wrapRipples.length === 0) return;
      ctx.save();

      for (let i = 0; i < this.seamArcs.length; i += 1) {
        const arc = this.seamArcs[i];
        const p = 1 - arc.life / arc.maxLife;
        const alpha = Math.sin(p * Math.PI) * 0.72;
        const mx = (arc.x0 + arc.x1) * 0.5;
        const my = (arc.y0 + arc.y1) * 0.5 - 24;

        ctx.strokeStyle = `rgba(255, 212, 133, ${alpha})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(arc.x0, arc.y0);
        ctx.quadraticCurveTo(mx, my, arc.x1, arc.y1);
        ctx.stroke();
      }

      for (let i = 0; i < this.wrapRipples.length; i += 1) {
        const rp = this.wrapRipples[i];
        const p = 1 - rp.life / rp.maxLife;
        const curR = rp.r + (rp.maxR - rp.r) * (1 - Math.pow(1 - p, 2));
        ctx.globalAlpha = (1 - p) * 0.65;
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = rp.lineWidth;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, curR, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

    // -----------------------------------------------------------------------
    // Canvas Rendering Helpers
    // -----------------------------------------------------------------------

    _drawChamberBounds(ctx) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 148, 54, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        PLAY_BOUNDS.minX - 8,
        PLAY_BOUNDS.minY - 8,
        PLAY_BOUNDS.maxX - PLAY_BOUNDS.minX + 16,
        PLAY_BOUNDS.maxY - PLAY_BOUNDS.minY + 16
      );

      if (this._completionFlash > 0) {
        ctx.fillStyle = `rgba(255, 212, 133, ${0.08 * this._completionFlash})`;
        ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      }
      ctx.restore();
    }

    _drawChamberEffects(ctx) {
      const fx = this.chamber.fx;
      const t = this.reducedMotion ? this.time * 0.25 : this.time;

      ctx.save();
      if (fx === 'hourglass-vortex') {
        // Rotating thermal vortex rings & hourglass axis framing the Neck Fulcrum
        const cx = 640;
        const cy = 365;
        ctx.strokeStyle = 'rgba(255, 148, 54, 0.16)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([12, 14]);
        ctx.beginPath();
        ctx.arc(cx, cy, 86, t * 0.4, t * 0.4 + Math.PI * 1.6);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 212, 133, 0.12)';
        ctx.beginPath();
        ctx.arc(cx, cy, 118, -t * 0.3, -t * 0.3 + Math.PI * 1.4);
        ctx.stroke();
        ctx.setLineDash([]);

        // Subtle hourglass basin diagonals
        ctx.strokeStyle = 'rgba(255, 118, 46, 0.08)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(365, 225);
        ctx.lineTo(915, 490);
        ctx.moveTo(915, 225);
        ctx.lineTo(365, 490);
        ctx.stroke();
      } else if (fx === 'venturi-draft') {
        // Horizontal thermal draft streaks sweeping through the Venturi corridor
        ctx.lineCap = 'round';
        for (let i = 0; i < 7; i += 1) {
          const laneY = 175 + i * 64;
          const speed = 135 + (i % 3) * 45;
          const xStart = ((t * speed + i * 210) % 1340) - 90;
          const len = 70 + (i % 2) * 38;
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(255, 148, 54, 0.14)' : 'rgba(255, 212, 133, 0.09)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(xStart, laneY);
          ctx.lineTo(xStart + len, laneY + Math.sin(t * 2 + i) * 4);
          ctx.stroke();
        }
      } else if (fx === 'gauntlet-surge' || fx === 'nexus-core') {
        const pulse = 0.08 + Math.sin(t * 2.1) * 0.04;
        ctx.strokeStyle = `rgba(255, 118, 46, ${pulse})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(640, 355, 165 + Math.sin(t * 1.4) * 8, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    _drawMagmaVents(ctx) {
      for (let i = 0; i < this.vents.length; i += 1) {
        const v = this.vents[i];
        const pulse = 0.78 + Math.sin(this.time * 3.8 + i * 1.4) * 0.22;
        const crustShift = Math.sin(this.time * 1.9 + i * 2.1) * 2.1;

        ctx.save();
        const auraSize = v.r * 4.0;
        ctx.globalAlpha = 0.65 * pulse;
        ctx.drawImage(
          this._glowCrimson,
          v.x - auraSize * 0.5,
          v.y - auraSize * 0.5,
          auraSize,
          auraSize
        );

        // Glowing vent crater & animated magma shimmer
        ctx.globalAlpha = 1;
        ctx.fillStyle = `rgba(255, 112, 36, ${0.72 * pulse})`;
        ctx.strokeStyle = '#ff5724';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(v.x, v.y, v.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Rising inner magma bubbles & radial heat ripple
        if (!this.reducedMotion) {
          const bPhase = (this.time * 0.85 + i * 0.37) % 1;
          const bAlpha = Math.sin(bPhase * Math.PI) * 0.6;
          ctx.strokeStyle = `rgba(255, 224, 150, ${bAlpha})`;
          ctx.lineWidth = 1.3;
          ctx.beginPath();
          ctx.arc(v.x, v.y, Math.max(3, v.r * (0.28 + bPhase * 0.62)), 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = `rgba(255, 232, 175, ${0.55 * pulse})`;
          ctx.beginPath();
          ctx.arc(
            v.x + Math.sin(this.time * 2.4 + i) * v.r * 0.25,
            v.y + Math.cos(this.time * 2.1 + i * 2) * v.r * 0.25,
            Math.max(1.8, v.r * 0.14),
            0,
            Math.PI * 2
          );
          ctx.fill();
        }

        // Crusting basalt plates drifting over the molten vent mouth
        ctx.fillStyle = '#1b1214';
        ctx.strokeStyle = 'rgba(255, 168, 92, 0.5)';
        ctx.lineWidth = 1;

        ctx.beginPath();
        ctx.moveTo(v.x - v.r * 0.78, v.y - v.r * 0.12);
        ctx.lineTo(v.x - v.r * 0.12 + crustShift, v.y - v.r * 0.74);
        ctx.lineTo(v.x + v.r * 0.16 + crustShift, v.y - v.r * 0.18);
        ctx.lineTo(v.x - v.r * 0.42, v.y + v.r * 0.34);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(v.x + v.r * 0.14 - crustShift, v.y + v.r * 0.08);
        ctx.lineTo(v.x + v.r * 0.78, v.y - v.r * 0.16);
        ctx.lineTo(v.x + v.r * 0.54, v.y + v.r * 0.68);
        ctx.lineTo(v.x - v.r * 0.14 - crustShift, v.y + v.r * 0.74);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.restore();
      }
    }

    _drawBasaltPillars(ctx) {
      for (let i = 0; i < this.pillars.length; i += 1) {
        const p = this.pillars[i];
        ctx.save();

        // Subtle shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.beginPath();
        ctx.arc(p.x + 3, p.y + 5, p.r + 2, 0, Math.PI * 2);
        ctx.fill();

        // Octagonal carved basalt block using pre-baked vertices & gradient
        const poly = p._poly;
        ctx.beginPath();
        ctx.moveTo(poly[0].x, poly[0].y);
        for (let s = 1; s < poly.length; s += 1) {
          ctx.lineTo(poly[s].x, poly[s].y);
        }
        ctx.closePath();

        if (!p._fillGrad) {
          const grad = ctx.createLinearGradient(p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r);
          grad.addColorStop(0, '#302836');
          grad.addColorStop(1, '#141118');
          p._fillGrad = grad;
        }
        ctx.fillStyle = p._fillGrad;
        ctx.fill();

        ctx.strokeStyle = this._snagActive ? 'rgba(255, 118, 52, 0.65)' : 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Inner chisel mark
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 0.48, 0, Math.PI * 2);
        ctx.stroke();

        ctx.restore();
      }
    }

    _drawSeamBlueprint(ctx) {
      const steps = this.seamState.steps;
      if (!steps || steps.length === 0) return;

      let prevX = this.origin.x;
      let prevY = this.origin.y;

      for (let i = 0; i < steps.length; i += 1) {
        const step = steps[i];
        const b = this._getBobbin(step.bobbinId);
        if (!b) continue;

        ctx.save();
        const linkDim = step.status === 'completed' ? 1 : 1 - b.fogOcclusion * 0.72;
        ctx.globalAlpha = MathUtil.clamp(linkDim, 0.22, 1);

        if (step.status === 'completed') {
          ctx.strokeStyle = 'rgba(255, 212, 133, 0.34)';
          ctx.lineWidth = 2.2;
          ctx.setLineDash([]);
        } else if (i === this.seamState.activeStepIndex) {
          ctx.strokeStyle = 'rgba(255, 148, 54, 0.48)';
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 8]);
          ctx.lineDashOffset = -this.time * 28;
        } else {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([5, 9]);
        }

        ctx.beginPath();
        ctx.moveTo(prevX, prevY);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // Midpoint directional arrow for the active seam link
        if (i === this.seamState.activeStepIndex) {
          const mx = (prevX + b.x) * 0.5;
          const my = (prevY + b.y) * 0.5;
          const ang = Math.atan2(b.y - prevY, b.x - prevX);
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(255, 212, 133, 0.72)';
          ctx.beginPath();
          ctx.moveTo(mx + Math.cos(ang) * 7, my + Math.sin(ang) * 7);
          ctx.lineTo(mx - Math.cos(ang - 0.55) * 6, my - Math.sin(ang - 0.55) * 6);
          ctx.lineTo(mx - Math.cos(ang + 0.55) * 6, my - Math.sin(ang + 0.55) * 6);
          ctx.closePath();
          ctx.fill();
        }

        ctx.restore();
        prevX = b.x;
        prevY = b.y;
      }
    }

    _drawOriginSpool(ctx) {
      const { x, y } = this.origin;
      const remainingRatio = MathUtil.clamp(
        (this.threadMaxPx - this.threadUsedPx) / Math.max(1, this.threadMaxPx),
        0,
        1
      );

      ctx.save();

      ctx.fillStyle = this._insufficientThread
        ? 'rgba(255, 68, 38, 0.22)'
        : 'rgba(255, 148, 54, 0.16)';
      ctx.beginPath();
      ctx.arc(x, y, 27, 0, Math.PI * 2);
      ctx.fill();

      // Supply gauge ring
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.stroke();

      if (remainingRatio > 0.01) {
        ctx.strokeStyle =
          remainingRatio <= 0.12 || this._insufficientThread
            ? '#ff4d36'
            : remainingRatio <= 0.28
            ? '#ff9436'
            : '#ffd485';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(x, y, 22, -Math.PI * 0.5, -Math.PI * 0.5 + remainingRatio * Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = '#1b1620';
      ctx.strokeStyle = '#ff9436';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffd485';
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }

    _drawBobbins(ctx) {
      for (let i = 0; i < this.bobbins.length; i += 1) {
        const b = this.bobbins[i];
        const ratio = MathUtil.clamp(b.validWraps / b.requiredWraps, 0, 1);
        const hasError = b.invalidReverse || b.outOfOrder;
        const occlusion = hasError ? 0 : b.fogOcclusion;
        const minIndicator = b.isCurrentTarget ? 0.22 : 0.12;
        const indicatorAlpha = MathUtil.clamp(1 - occlusion * 0.86, minIndicator, 1);
        const coreAlpha = MathUtil.clamp(1 - occlusion * 0.48, 0.48, 1);

        ctx.save();

        // Radiant aura via cached sprite (dimmed gently under fog, boosted on completed/error)
        const auraSprite = hasError
          ? this._glowCrimson
          : b.completed
          ? this._glowGold
          : this._glowAmber;
        const baseAuraAlpha = hasError
          ? 0.82
          : b.completed
          ? 0.8
          : b.isCurrentTarget
          ? 0.56 + Math.sin(this.time * 4) * 0.16
          : 0.28 + b.glowPulse * 0.45;
        const auraSize = (b.collarR + 24) * 2;
        ctx.globalAlpha = baseAuraAlpha * (b.completed ? 0.65 + 0.35 * indicatorAlpha : indicatorAlpha);
        ctx.drawImage(auraSprite, b.x - auraSize * 0.5, b.y - auraSize * 0.5, auraSize, auraSize);

        // Pre-obscuration warning shimmer before fog covers target indicators
        if (b.fogWarning > 0.16 && occlusion < 0.45 && !b.completed && !hasError) {
          const warnPulse = 0.45 + Math.sin(this.time * 8) * 0.3;
          ctx.globalAlpha = b.fogWarning * warnPulse * 0.78;
          ctx.strokeStyle = '#d8d0e0';
          ctx.lineWidth = 1.8;
          ctx.setLineDash([3, 5]);
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.collarR + 22, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Active target pulsing ring (gradually fades under fog)
        if (b.isCurrentTarget && !b.completed && !hasError) {
          const targetR = b.collarR + 17 + Math.sin(this.time * 4.5) * 2.5;
          ctx.globalAlpha = indicatorAlpha;
          ctx.strokeStyle = 'rgba(255, 212, 133, 0.42)';
          ctx.lineWidth = 1.4;
          ctx.setLineDash([4, 6]);
          ctx.beginPath();
          ctx.arc(b.x, b.y, targetR, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Expanding golden lock flash ring when a seam step completes
        if (b.completeAnim > 0.01) {
          const p = 1 - b.completeAnim;
          ctx.globalAlpha = b.completeAnim * 0.85;
          ctx.strokeStyle = '#ffd485';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.collarR + p * 26, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Outer collar track
        ctx.globalAlpha = Math.max(0.35, indicatorAlpha);
        ctx.strokeStyle = hasError ? 'rgba(255, 86, 62, 0.55)' : 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.collarR, 0, Math.PI * 2);
        ctx.stroke();

        // Active wrap progress arc
        if (ratio > 0.01) {
          const startAng = -Math.PI * 0.5;
          const anticlockwise = b.dir === 'CCW';
          const endAng = anticlockwise
            ? startAng - ratio * Math.PI * 2
            : startAng + ratio * Math.PI * 2;

          ctx.globalAlpha = b.completed ? Math.max(0.45, indicatorAlpha) : indicatorAlpha;
          ctx.strokeStyle = b.completed ? '#ffd485' : '#ff8a2b';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.collarR, startAng, endAng, anticlockwise);
          ctx.stroke();
        }

        // Directional arrows on CW / CCW bobbins (gradually fade under fog)
        if (b.dir === 'CW' || b.dir === 'CCW') {
          ctx.globalAlpha = indicatorAlpha;
          this._drawDirectionChevron(ctx, b.x, b.y, b.collarR + 10, b.dir === 'CW' ? 1 : -1, b.completed);
        }

        // Faceted basalt bobbin core (pre-baked vertices & lazy-cached gradient)
        ctx.globalAlpha = coreAlpha;
        const facets = b._facets;
        ctx.beginPath();
        ctx.moveTo(facets[0].x, facets[0].y);
        for (let f = 1; f < facets.length; f += 1) {
          ctx.lineTo(facets[f].x, facets[f].y);
        }
        ctx.closePath();

        if (!b._bodyGrad) {
          const bodyGrad = ctx.createRadialGradient(b.x - 6, b.y - 6, 3, b.x, b.y, b.coreR);
          bodyGrad.addColorStop(0, '#362d3d');
          bodyGrad.addColorStop(1, '#141118');
          b._bodyGrad = bodyGrad;
        }
        ctx.fillStyle = b._bodyGrad;
        ctx.fill();

        ctx.strokeStyle = hasError
          ? '#ff4d36'
          : b.completed
          ? '#ffd485'
          : b.isCurrentTarget
          ? '#ff9436'
          : 'rgba(255, 148, 54, 0.42)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Center magma core gem (completed bobbins keep a gentle ember glint)
        ctx.globalAlpha = b.completed ? Math.max(0.48, indicatorAlpha) : Math.max(0.28, indicatorAlpha);
        ctx.fillStyle = b.completed ? '#ffd485' : hasError ? '#ff4d36' : '#ff7a29';
        ctx.beginPath();
        ctx.arc(b.x, b.y, 7.5, 0, Math.PI * 2);
        ctx.fill();

        // Order step badge on upper-left collar (gradually fades under fog)
        ctx.globalAlpha = indicatorAlpha;
        const badgeX = b.x - b.collarR * 0.78;
        const badgeY = b.y - b.collarR * 0.78;
        ctx.fillStyle = hasError
          ? '#b82414'
          : b.completed
          ? '#ffd485'
          : b.isCurrentTarget
          ? '#ff8a2b'
          : '#1e1924';
        ctx.strokeStyle = hasError
          ? '#ff8d7a'
          : b.completed || b.isCurrentTarget
          ? '#ffd485'
          : 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(badgeX, badgeY, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = '700 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle =
          b.completed || b.isCurrentTarget ? '#160c07' : hasError ? '#fff2f0' : '#cfc2b8';
        ctx.fillText(hasError ? '!' : String(b.orderNumber), badgeX, badgeY + 0.5);

        // Wrap count label below bobbin
        const doneWraps = Math.min(b.requiredWraps, Math.floor(b.validWraps + 0.03));
        ctx.textBaseline = 'alphabetic';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillStyle = hasError ? '#ff9c8d' : b.completed ? '#ffd485' : '#cfc2b8';
        ctx.fillText(
          b.outOfOrder ? 'ORDER!' : `${doneWraps}/${b.requiredWraps}`,
          b.x,
          b.y + b.collarR + 18
        );

        ctx.restore();
      }
    }

    _drawChamberFog(ctx) {
      if (!this.chamberFog || this.chamberFog.length === 0) return;

      ctx.save();
      for (let i = 0; i < this.chamberFog.length; i += 1) {
        const f = this.chamberFog[i];
        const distToShuttle = Math.hypot(f.x - this.tip.x, f.y - this.tip.y);
        const shuttleParting =
          distToShuttle < 140
            ? MathUtil.clamp(1 - distToShuttle / 140, 0, 0.35)
            : 0;
        const breathe = 0.88 + Math.sin(this.time * 0.9 + f.phase) * 0.12;

        ctx.globalAlpha = MathUtil.clamp(f.opacity * breathe * (1 - shuttleParting), 0.04, 0.85);
        ctx.drawImage(
          this._chamberFogSprite,
          f.x - f.rx,
          f.y - f.ry,
          f.rx * 2,
          f.ry * 2
        );
      }
      ctx.restore();
    }

    _drawDirectionChevron(ctx, cx, cy, radius, dirSign, completed) {
      const color = completed ? 'rgba(255, 212, 133, 0.7)' : 'rgba(255, 168, 92, 0.78)';
      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = color;
      ctx.lineWidth = 1.6;

      // Draw two subtle curved arrows around top and bottom
      for (let i = 0; i < CHEVRON_OFFSETS.length; i += 1) {
        const mid = CHEVRON_OFFSETS[i];
        const a0 = mid - dirSign * 0.28;
        const a1 = mid + dirSign * 0.28;

        ctx.beginPath();
        ctx.arc(cx, cy, radius, a0, a1, dirSign < 0);
        ctx.stroke();

        const tipX = cx + Math.cos(a1) * radius;
        const tipY = cy + Math.sin(a1) * radius;
        const tang = a1 + dirSign * (Math.PI * 0.5);

        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX - Math.cos(tang - 0.5) * 6, tipY - Math.sin(tang - 0.5) * 6);
        ctx.lineTo(tipX - Math.cos(tang + 0.5) * 6, tipY - Math.sin(tang + 0.5) * 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    _drawThread(ctx) {
      if (this.anchors.length === 0) return;

      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const color =
        this.tension > 0.78
          ? THEME.threadDanger
          : this.tension > 0.5
          ? THEME.threadWarn
          : THEME.threadCalm;

      const glowColor =
        this.tension > 0.78
          ? 'rgba(255, 52, 30, 0.42)'
          : 'rgba(255, 134, 46, 0.34)';

      if (typeof Path2D === 'function') {
        const path = new Path2D();
        path.moveTo(this.anchors[0].x, this.anchors[0].y);
        for (let i = 1; i < this.anchors.length; i += 1) {
          path.lineTo(this.anchors[i].x, this.anchors[i].y);
        }
        path.lineTo(this.tip.x, this.tip.y);

        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 8;
        ctx.stroke(path);

        ctx.strokeStyle = color;
        ctx.lineWidth = 2.8;
        ctx.stroke(path);

        if (!this.reducedMotion) {
          const dashSpeed = 48 + this.tension * 92;
          ctx.strokeStyle = 'rgba(255, 244, 214, 0.62)';
          ctx.lineWidth = 1.3;
          ctx.setLineDash([10, 26]);
          ctx.lineDashOffset = -(this.time * dashSpeed);
          ctx.stroke(path);
          ctx.setLineDash([]);
        }
      } else {
        this._traceThreadPath(ctx);
        ctx.strokeStyle = glowColor;
        ctx.lineWidth = 8;
        ctx.stroke();

        this._traceThreadPath(ctx);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.8;
        ctx.stroke();

        if (!this.reducedMotion) {
          const dashSpeed = 48 + this.tension * 92;
          this._traceThreadPath(ctx);
          ctx.strokeStyle = 'rgba(255, 244, 214, 0.62)';
          ctx.lineWidth = 1.3;
          ctx.setLineDash([10, 26]);
          ctx.lineDashOffset = -(this.time * dashSpeed);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      ctx.restore();
    }

    _traceThreadPath(ctx) {
      ctx.beginPath();
      ctx.moveTo(this.anchors[0].x, this.anchors[0].y);
      for (let i = 1; i < this.anchors.length; i += 1) {
        ctx.lineTo(this.anchors[i].x, this.anchors[i].y);
      }
      ctx.lineTo(this.tip.x, this.tip.y);
    }

    _drawShuttle(ctx) {
      const { x, y, angle } = this.tip;
      ctx.save();

      if (this.shuttleWake.length > 1 && !this.reducedMotion) {
        for (let i = 0; i < this.shuttleWake.length; i += 1) {
          const w = this.shuttleWake[i];
          const alpha = MathUtil.clamp(w.life / w.maxLife, 0, 1) * 0.34;
          ctx.fillStyle = this.tension >= 0.78
            ? `rgba(255, 76, 48, ${alpha})`
            : `rgba(255, 190, 98, ${alpha})`;
          ctx.beginPath();
          ctx.arc(w.x, w.y, 1.5 + (w.life / w.maxLife) * 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (this.pointer.active) {
        ctx.strokeStyle = 'rgba(255, 212, 133, 0.22)';
        ctx.setLineDash([4, 6]);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(this.pointer.x, this.pointer.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.translate(x, y);
      ctx.rotate(angle);

      // Shuttle glow (turns crimson under high tension)
      ctx.fillStyle =
        this.tension >= 0.78
          ? 'rgba(255, 58, 36, 0.38)'
          : 'rgba(255, 148, 54, 0.26)';
      ctx.beginPath();
      ctx.arc(0, 0, this.tension >= 0.78 ? 18 : 15, 0, Math.PI * 2);
      ctx.fill();

      // Sleek diamond shuttle needle
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-4, 7);
      ctx.lineTo(-8, 0);
      ctx.lineTo(-4, -7);
      ctx.closePath();

      ctx.fillStyle = this.tension >= 0.78 ? '#ffb5a6' : '#ffd485';
      ctx.strokeStyle = this.tension >= 0.78 ? '#ff3d24' : '#ff6a1a';
      ctx.lineWidth = 1.6;
      ctx.fill();
      ctx.stroke();

      ctx.restore();
    }

    _startFinale(summary) {
      this._finale = {
        active: true,
        timer: 0,
        duration: this.reducedMotion ? 0.9 : 2.2,
        summary,
        burstAccum: 0,
      };
      this._completionFlash = 1;
      if (this.sound) {
        this.sound.playVictory(true);
      }
      this._setFeedback('CORE NEXUS STABILIZED — Volcanic Threadworks Mastered!', 'valid', 3.0);
      this._emitTelemetry();

      // Immediate celebratory spark burst from all 5 nexus bobbins
      for (let i = 0; i < this.bobbins.length; i += 1) {
        this._spawnSparks(this.bobbins[i].x, this.bobbins[i].y, 20, '#ffd485');
      }
    }

    _updateFinale(dt) {
      this._finale.timer += dt;
      this._finale.burstAccum += dt;

      // Disperse ash-fog cleanly during finale
      for (let i = 0; i < this.chamberFog.length; i += 1) {
        this.chamberFog[i].opacity = Math.max(0, this.chamberFog[i].opacity - dt * 0.55);
      }
      for (let i = 0; i < this.bobbins.length; i += 1) {
        this.bobbins[i].fogOcclusion = Math.max(0, this.bobbins[i].fogOcclusion - dt * 1.8);
      }

      if (!this.reducedMotion && this._finale.burstAccum >= 0.22) {
        this._finale.burstAccum = 0;
        const idx = Math.floor(Math.random() * this.bobbins.length);
        const target = this.bobbins[idx] || { x: 640, y: 355 };
        this._spawnSparks(target.x, target.y, 10, '#ffd485');
        this._spawnSparks(640, 355, 8, '#ff9436');
      }

      if (this._finale.timer >= this._finale.duration) {
        const finalSummary = this._finale.summary;
        this._finale.active = false;
        this.paused = true;
        if (typeof this.callbacks.onVictory === 'function' && finalSummary) {
          this.callbacks.onVictory(finalSummary);
        }
      }
    }

    _drawFinaleAnimation(ctx) {
      const p = MathUtil.clamp(this._finale.timer / Math.max(0.1, this._finale.duration), 0, 1);
      const cx = 640;
      const cy = 355;

      ctx.save();

      // Radiant golden nexus beams linking Core Heart to all outer bobbins
      const beamAlpha = Math.sin(p * Math.PI) * 0.55;
      ctx.strokeStyle = `rgba(255, 212, 133, ${beamAlpha})`;
      ctx.lineWidth = 2.4;
      for (let i = 0; i < this.bobbins.length; i += 1) {
        const b = this.bobbins[i];
        if (b.x === cx && b.y === cy) continue;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Expanding golden singularity shockwave rings
      for (let r = 0; r < 2; r += 1) {
        const localP = MathUtil.clamp(p * 1.25 - r * 0.22, 0, 1);
        if (localP <= 0 || localP >= 1) continue;
        const radius = 36 + localP * 560;
        ctx.strokeStyle = `rgba(255, 212, 133, ${(1 - localP) * 0.65})`;
        ctx.lineWidth = 3.2 - localP * 2;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Center Nexus Stabilized crest banner
      const textAlpha = MathUtil.clamp(Math.sin(p * Math.PI) * 1.3, 0, 1);
      ctx.globalAlpha = textAlpha;
      ctx.font = '700 22px "Cinzel", Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd485';
      ctx.fillText('CORE NEXUS STABILIZED', cx, 152);

      ctx.restore();
    }

    _drawSparks(ctx) {
      ctx.save();
      for (let i = 0; i < this.sparks.length; i += 1) {
        const s = this.sparks[i];
        ctx.globalAlpha = MathUtil.clamp(s.life / s.maxLife, 0, 1);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    destroy() {
      const canvas = this.stage.canvas;
      canvas.removeEventListener('pointerdown', this._boundPointerDown);
      window.removeEventListener('pointermove', this._boundPointerMove);
      window.removeEventListener('pointerup', this._boundPointerUp);
      window.removeEventListener('pointercancel', this._boundPointerUp);
      window.removeEventListener('blur', this._boundBlur);
      document.removeEventListener('visibilitychange', this._boundVisibility);
    }
  }

  /**
   * Coordinates Main Menu, Level Selection, Settings, Game HUD, and Overlays.
   */
  class UIManager {
    /**
     * @param {{
     *   onStartChamber: (chamber: object) => void,
     *   onPauseChange: (paused: boolean) => void,
     *   onExitChamber: () => void,
     *   onSettingsChange: (settings: object) => void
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
        levelsProgressSummary: document.getElementById('levels-progress-summary'),
        levelsObjectiveText: document.getElementById('levels-objective-text'),
        hudLevelNum: document.getElementById('hud-level-num'),
        hudLevelName: document.getElementById('hud-level-name'),
        hudThreadPod: document.getElementById('hud-thread-pod'),
        hudThreadValue: document.getElementById('hud-thread-value'),
        hudThreadBar: document.getElementById('hud-thread-bar'),
        hudSpoolTag: document.getElementById('hud-spool-tag'),
        hudTensionPod: document.getElementById('hud-tension-pod'),
        hudTensionValue: document.getElementById('hud-tension-value'),
        hudTensionBar: document.getElementById('hud-tension-bar'),
        hudTensionCap: document.getElementById('hud-tension-cap'),
        hudTensionTag: document.getElementById('hud-tension-tag'),
        hudProgressValue: document.getElementById('hud-progress-value'),
        hudProgressBar: document.getElementById('hud-progress-bar'),
        hudSeamTrack: document.getElementById('hud-seam-track'),
        hudTimerPod: document.getElementById('hud-timer-pod'),
        hudTimer: document.getElementById('hud-timer'),
        hudHintPill: document.getElementById('hud-hint-pill'),
        hudStatusText: document.getElementById('hud-status-text'),
        hudResolution: document.getElementById('hud-resolution'),
        stageTransition: document.getElementById('stage-transition'),
        transitionCode: document.getElementById('transition-code'),
        transitionTitle: document.getElementById('transition-title'),
        transitionPattern: document.getElementById('transition-pattern'),
        transitionSpecs: document.getElementById('transition-specs'),
        transitionHint: document.getElementById('transition-hint'),
        pauseLevelSubtitle: document.getElementById('pause-level-subtitle'),
        screenVictory: document.getElementById('screen-victory'),
        victoryHeading: document.getElementById('victory-heading'),
        victoryRating: document.getElementById('victory-rating'),
        victorySubtitle: document.getElementById('victory-subtitle'),
        victoryUnlockBanner: document.getElementById('victory-unlock-banner'),
        victoryTime: document.getElementById('victory-stat-time'),
        victoryThread: document.getElementById('victory-stat-thread'),
        victoryProgress: document.getElementById('victory-stat-progress'),
        victoryNextBtn: document.getElementById('btn-next-level'),
        victoryNextMeta: document.getElementById('victory-next-meta'),
        failureSubtitle: document.getElementById('failure-subtitle'),
        failureProgress: document.getElementById('failure-stat-progress'),
        failureTime: document.getElementById('failure-stat-time'),
        failureThread: document.getElementById('failure-stat-thread'),
        btnToggleMute: document.getElementById('btn-toggle-mute'),
        hudMuteLabel: document.getElementById('hud-mute-label'),
        resetProgressBtn: document.getElementById('btn-reset-progress'),
      };

      this._lastSeamTrackKey = '';
      this._lastTelemetry = {};
      this._transitionTimer = null;

      this.progressData = ProgressStorage.load();
      this.state = 'menu'; // 'menu' | 'stage' | 'overlay'
      this.activeScreen = 'title';
      this.overlayOrigin = 'pause'; // 'pause' | 'victory' | 'failure'
      this.screenHistory = [];
      this.selectedChamberId = this.progressData.selectedChamberId;
      this.playingChamberId = null;
      this._resetConfirmArmed = false;

      this.settings = { ...this.progressData.settings };

      this._boundClick = (event) => this._handleClick(event);
      this._boundChange = (event) => this._handleSettingChange(event);
      this._boundKeyDown = (event) => this._handleKeyDown(event);
      this._boundStagePointerDown = () => this._hideStageTransition();
    }

    init() {
      this._applySavedProgress();
      this._syncSettingsControls();
      this._renderLevelGrid();
      this._syncChamberLabels();

      document.addEventListener('click', this._boundClick);
      document.addEventListener('change', this._boundChange);
      window.addEventListener('keydown', this._boundKeyDown);
      const canvasEl = document.getElementById('game-canvas');
      if (canvasEl) {
        canvasEl.addEventListener('pointerdown', this._boundStagePointerDown);
      }
      this._syncView();
    }

    _applySavedProgress() {
      const highest = MathUtil.clamp(this.progressData.highestUnlocked || 1, 1, CHAMBERS.length);
      for (let i = 0; i < CHAMBERS.length; i += 1) {
        CHAMBERS[i].unlocked = CHAMBERS[i].id <= highest;
      }
      const chosen = CHAMBERS.find((c) => c.id === this.selectedChamberId);
      if (!chosen || !chosen.unlocked) {
        this.selectedChamberId = CHAMBERS[0].id;
      }
      this.body.classList.toggle('reduced-motion', Boolean(this.settings.reducedMotion));
    }

    _syncSettingsControls() {
      const inputs = document.querySelectorAll('[data-setting]');
      for (let i = 0; i < inputs.length; i += 1) {
        const input = inputs[i];
        const key = input.dataset.setting;
        if (!(key in this.settings)) continue;
        if (input.type === 'checkbox') {
          input.checked = Boolean(this.settings[key]);
        } else {
          input.value = String(this.settings[key]);
        }
      }
      this._syncMuteControls();
    }

    _syncMuteControls() {
      const muted = !this.settings.forgeAudio;
      if (this.els.btnToggleMute) {
        this.els.btnToggleMute.classList.toggle('is-muted', muted);
        this.els.btnToggleMute.setAttribute('aria-pressed', String(muted));
        this.els.btnToggleMute.setAttribute(
          'aria-label',
          muted ? 'Unmute Sound (M)' : 'Mute Sound (M)'
        );
      }
      if (this.els.hudMuteLabel) {
        this.els.hudMuteLabel.textContent = muted ? 'Muted' : 'Sound';
      }
    }

    toggleMute() {
      const nextAudio = !this.settings.forgeAudio;
      this.settings = { ...this.settings, forgeAudio: nextAudio };
      this.progressData.settings = { ...this.settings };
      ProgressStorage.save(this.progressData);
      this._syncSettingsControls();
      if (typeof this.callbacks.onSettingsChange === 'function') {
        this.callbacks.onSettingsChange(this.settings);
      }
      if (nextAudio) {
        this._playUiSound('tap');
      }
    }

    _playUiSound(kind = 'tap') {
      if (typeof this.callbacks.onUiSound === 'function') {
        this.callbacks.onUiSound(kind);
      }
    }

    getSelectedChamber() {
      return CHAMBERS.find((c) => c.id === this.selectedChamberId) || CHAMBERS[0];
    }

    selectChamber(chamberId) {
      const target = CHAMBERS.find((c) => c.id === chamberId);
      if (!target || !target.unlocked) return;

      this.selectedChamberId = target.id;
      this.progressData.selectedChamberId = target.id;
      ProgressStorage.save(this.progressData);

      this._renderLevelGrid();
      this._syncChamberLabels();
    }

    recordChamberCompletion(summary) {
      const id = summary.chamber.id;
      const prevRecord = this.progressData.completed[id];
      const elapsed = Math.max(1, Math.round(summary.elapsedSec));
      const isNewBest = !prevRecord || elapsed < prevRecord.bestTimeSec;

      this.progressData.completed[id] = {
        bestTimeSec: prevRecord ? Math.min(prevRecord.bestTimeSec, elapsed) : elapsed,
        bestThreadLeftM: prevRecord
          ? Math.max(prevRecord.bestThreadLeftM, summary.threadLeftM)
          : summary.threadLeftM,
        bestPeakTensionPct: prevRecord
          ? Math.min(prevRecord.bestPeakTensionPct, summary.peakTensionPct || 100)
          : summary.peakTensionPct || 100,
        completions: (prevRecord ? prevRecord.completions : 0) + 1,
      };

      let unlockedChamber = null;
      const next = CHAMBERS.find((c) => c.id === id + 1);
      if (next && !next.unlocked) {
        next.unlocked = true;
        unlockedChamber = next;
      }

      if (id + 1 > this.progressData.highestUnlocked && id < CHAMBERS.length) {
        this.progressData.highestUnlocked = id + 1;
      }

      ProgressStorage.save(this.progressData);
      this._renderLevelGrid();

      return { unlockedChamber, isNewBest, isFirstClear: !prevRecord };
    }

    updateResolution(width, height) {
      if (this.els.hudResolution) {
        this.els.hudResolution.textContent = `${width} × ${height}`;
      }
    }

    updateTelemetry(data) {
      const prev = this._lastTelemetry;
      if (prev.levelCode !== data.chamber.code) {
        prev.levelCode = data.chamber.code;
        if (this.els.hudLevelNum) this.els.hudLevelNum.textContent = data.chamber.code;
        if (this.els.hudLevelName) this.els.hudLevelName.textContent = data.chamber.name;
      }

      if (prev.threadLeftM !== data.threadLeftM) {
        prev.threadLeftM = data.threadLeftM;
        if (this.els.hudThreadValue) this.els.hudThreadValue.textContent = `${data.threadLeftM} m`;
      }
      if (prev.threadPct !== data.threadPct && this.els.hudThreadBar) {
        prev.threadPct = data.threadPct;
        this.els.hudThreadBar.style.width = `${data.threadPct}%`;
        const parent = this.els.hudThreadBar.parentElement;
        if (parent) parent.setAttribute('aria-valuenow', String(data.threadPct));
      }
      const nextSpoolLevel = data.spoolLevel || 'ok';
      if (prev.spoolLevel !== nextSpoolLevel) {
        prev.spoolLevel = nextSpoolLevel;
        if (this.els.hudThreadPod) this.els.hudThreadPod.dataset.spoolLevel = nextSpoolLevel;
      }
      const nextSpoolLabel = data.spoolLabel || 'Sufficient';
      if (prev.spoolLabel !== nextSpoolLabel) {
        prev.spoolLabel = nextSpoolLabel;
        if (this.els.hudSpoolTag) this.els.hudSpoolTag.textContent = nextSpoolLabel;
      }

      if (prev.tensionPct !== data.tensionPct) {
        prev.tensionPct = data.tensionPct;
        if (this.els.hudTensionValue) this.els.hudTensionValue.textContent = `${data.tensionPct}%`;
        if (this.els.hudTensionBar) {
          this.els.hudTensionBar.style.width = `${data.tensionPct}%`;
          const parent = this.els.hudTensionBar.parentElement;
          if (parent) parent.setAttribute('aria-valuenow', String(data.tensionPct));
        }
      }
      const nextTensionLevel = data.tensionLevel || 'normal';
      if (prev.tensionLevel !== nextTensionLevel) {
        prev.tensionLevel = nextTensionLevel;
        if (this.els.hudTensionPod) this.els.hudTensionPod.dataset.tensionLevel = nextTensionLevel;
      }
      const nextCap = data.maxTensionPct || 100;
      if (prev.maxTensionPct !== nextCap) {
        prev.maxTensionPct = nextCap;
        if (this.els.hudTensionCap) this.els.hudTensionCap.style.left = `${nextCap}%`;
      }
      const nextTensionLabel = data.tensionLabel || 'Calm';
      if (prev.tensionLabel !== nextTensionLabel) {
        prev.tensionLabel = nextTensionLabel;
        if (this.els.hudTensionTag) this.els.hudTensionTag.textContent = nextTensionLabel;
      }

      if (prev.progressPct !== data.progressPct) {
        prev.progressPct = data.progressPct;
        if (this.els.hudProgressValue) this.els.hudProgressValue.textContent = `${data.progressPct}%`;
        if (this.els.hudProgressBar) {
          this.els.hudProgressBar.style.width = `${data.progressPct}%`;
          const parent = this.els.hudProgressBar.parentElement;
          if (parent) parent.setAttribute('aria-valuenow', String(data.progressPct));
        }
      }

      this._renderSeamTrack(data.seamState);

      const timerText = formatDuration(data.timeRemainingSec);
      if (prev.timerText !== timerText) {
        prev.timerText = timerText;
        if (this.els.hudTimer) this.els.hudTimer.textContent = timerText;
      }
      const timeLevel = data.timeRemainingSec <= 15 ? 'low' : 'ok';
      if (prev.timeLevel !== timeLevel) {
        prev.timeLevel = timeLevel;
        if (this.els.hudTimerPod) this.els.hudTimerPod.dataset.timeLevel = timeLevel;
      }

      if (prev.feedbackText !== data.feedbackText) {
        prev.feedbackText = data.feedbackText;
        if (this.els.hudStatusText) this.els.hudStatusText.textContent = data.feedbackText;
      }
      if (prev.feedbackTone !== data.feedbackTone) {
        prev.feedbackTone = data.feedbackTone;
        if (this.els.hudHintPill) this.els.hudHintPill.dataset.feedback = data.feedbackTone;
      }
    }

    _renderSeamTrack(seamState) {
      if (!this.els.hudSeamTrack || !seamState) return;
      const steps = seamState.steps || [];
      const errCount = (seamState.incorrectSections || []).length;
      const key =
        steps.map((s) => `${s.status}:${s.error || ''}`).join('|') +
        `:${errCount}:${seamState.completedCount}`;
      if (key === this._lastSeamTrackKey) return;
      this._lastSeamTrackKey = key;

      let pipsHtml = '<div class="seam-pips">';
      for (let i = 0; i < steps.length; i += 1) {
        const s = steps[i];
        if (i > 0 && s.group && steps[i - 1].group && s.group !== steps[i - 1].group) {
          pipsHtml += '<span class="seam-group-sep" aria-hidden="true">&rsaquo;</span>';
        }
        const mod =
          s.status === 'completed'
            ? 'seam-pip--completed'
            : s.status === 'incorrect'
            ? 'seam-pip--incorrect'
            : s.status === 'active'
            ? 'seam-pip--active'
            : '';
        const dirTitle = s.dir === 'ANY' ? 'either way' : s.dir;
        pipsHtml += `<span class="seam-pip ${mod}" title="Seam 0${i + 1}: ${s.label} (${s.wraps}x ${dirTitle})">0${i + 1}</span>`;
      }
      pipsHtml += '</div>';

      const counterClass = errCount > 0 ? 'seam-counter seam-counter--error' : 'seam-counter';
      const counterText =
        errCount > 0
          ? `${errCount} Err`
          : `${seamState.completedCount}/${steps.length}`;

      this.els.hudSeamTrack.innerHTML = `${pipsHtml}<span class="${counterClass}">${counterText}</span>`;
    }

    showVictory(summary) {
      const outcome = this.recordChamberCompletion(summary);
      const label = `${summary.chamber.code} · ${summary.chamber.name}`;

      // Compute clean weave rating from slack and peak tension
      const spoolMargin = summary.threadLeftM / Math.max(1, summary.chamber.threadMax);
      const peakPct = summary.peakTensionPct || 0;
      const rating =
        spoolMargin >= 0.28 && peakPct <= 55
          ? 'Master Weave · Lattice Stabilized'
          : spoolMargin >= 0.16 && peakPct <= 72
          ? 'Clean Forging · Lattice Stabilized'
          : 'Steady Seam · Lattice Stabilized';

      const isFinalChamber = summary.chamber.id === CHAMBERS.length;
      if (this.els.screenVictory) {
        this.els.screenVictory.classList.toggle('is-grand-finale', isFinalChamber);
      }
      if (this.els.victoryHeading) {
        this.els.victoryHeading.textContent = isFinalChamber ? 'Caldera Mastered' : 'Victory';
      }
      if (this.els.victoryRating) {
        this.els.victoryRating.textContent = rating;
      }
      if (this.els.victorySubtitle) {
        this.els.victorySubtitle.textContent = `${label} forged cleanly (Peak Tension: ${peakPct}%).`;
      }
      if (this.els.victoryUnlockBanner) {
        if (outcome.unlockedChamber) {
          this.els.victoryUnlockBanner.textContent = `Unlocked: ${outcome.unlockedChamber.code} · ${outcome.unlockedChamber.name}`;
          this.els.victoryUnlockBanner.hidden = false;
        } else if (isFinalChamber) {
          this.els.victoryUnlockBanner.textContent = 'All 10 Chambers Mastered · Grand Finale Complete!';
          this.els.victoryUnlockBanner.hidden = false;
        } else if (outcome.isNewBest && !outcome.isFirstClear) {
          this.els.victoryUnlockBanner.textContent = 'New Personal Best Time!';
          this.els.victoryUnlockBanner.hidden = false;
        } else {
          this.els.victoryUnlockBanner.hidden = true;
        }
      }
      if (this.els.victoryTime) {
        this.els.victoryTime.textContent = formatDuration(summary.elapsedSec);
      }
      if (this.els.victoryThread) {
        this.els.victoryThread.textContent = `${summary.threadLeftM} m`;
      }
      if (this.els.victoryProgress) {
        this.els.victoryProgress.textContent = `${summary.progressPct}%`;
      }

      const nextChamber = CHAMBERS.find((c) => c.id === summary.chamber.id + 1);
      if (this.els.victoryNextBtn && this.els.victoryNextMeta) {
        const hasNext = Boolean(nextChamber && nextChamber.unlocked);
        this.els.victoryNextBtn.disabled = !hasNext;
        this.els.victoryNextMeta.textContent = hasNext
          ? `${nextChamber.code} · ${nextChamber.name}`
          : 'All 10 Chambers Cleared';
      }

      this._openOverlay('victory');
    }

    showFailure(summary) {
      if (this.els.failureSubtitle) {
        this.els.failureSubtitle.textContent = summary.reason;
      }
      if (this.els.failureProgress) {
        this.els.failureProgress.textContent = `${summary.progressPct}%`;
      }
      if (this.els.failureTime) {
        this.els.failureTime.textContent = formatDuration(summary.elapsedSec);
      }
      if (this.els.failureThread) {
        this.els.failureThread.textContent = `${summary.threadLeftM} m`;
      }

      this._openOverlay('failure');
    }

    getGameState() {
      if (this.state === 'stage') return 'playing';
      if (this.state === 'overlay') {
        if (
          this.activeScreen === 'victory' ||
          this.activeScreen === 'failure' ||
          this.activeScreen === 'pause'
        ) {
          return this.activeScreen === 'pause' ? 'paused' : this.activeScreen;
        }
        return this.overlayOrigin === 'pause' ? 'paused' : this.overlayOrigin;
      }
      return 'main-menu';
    }

    setState(nextState, screenName) {
      this._disarmResetButton();
      this.state = nextState;
      if (screenName) {
        this.activeScreen = screenName;
      }
      this._syncView();
    }

    openScreen(screenName) {
      this._disarmResetButton();
      if (this.activeScreen && this.activeScreen !== screenName) {
        this.screenHistory.push(this.activeScreen);
      }
      this.activeScreen = screenName;
      this._syncView();
    }

    goBack() {
      this._disarmResetButton();
      const previous = this.screenHistory.pop();
      if (previous) {
        this.activeScreen = previous;
      } else {
        this.activeScreen = this.state === 'overlay' ? this.overlayOrigin : 'title';
      }
      this._syncView();
    }

    _showStageTransition(chamber) {
      if (!this.els.stageTransition || !chamber) return;
      if (this._transitionTimer !== null) {
        window.clearTimeout(this._transitionTimer);
        this._transitionTimer = null;
      }
      if (this.els.transitionCode) {
        this.els.transitionCode.textContent = `Chamber ${chamber.code} · ${chamber.difficulty}`;
      }
      if (this.els.transitionTitle) {
        this.els.transitionTitle.textContent = chamber.name;
      }
      if (this.els.transitionPattern) {
        const count = (chamber.pattern || []).length;
        this.els.transitionPattern.textContent = `${chamber.patternName} · ${count}-Step Sequence`;
      }
      if (this.els.transitionSpecs) {
        this.els.transitionSpecs.textContent = `${chamber.threadMax} m Spool · ≤${chamber.maxTensionPct}% Tension · ${chamber.fog.label}`;
      }
      if (this.els.transitionHint) {
        this.els.transitionHint.textContent = chamber.instructions || chamber.objective;
      }

      this.els.stageTransition.classList.add('is-visible');
      const durationMs = this.settings.reducedMotion ? 750 : 1450;
      this._transitionTimer = window.setTimeout(() => {
        this._hideStageTransition();
      }, durationMs);
    }

    _hideStageTransition() {
      if (this._transitionTimer !== null) {
        window.clearTimeout(this._transitionTimer);
        this._transitionTimer = null;
      }
      if (this.els.stageTransition) {
        this.els.stageTransition.classList.remove('is-visible');
      }
    }

    _enterChamberStage(chamberId = null) {
      if (chamberId !== null) {
        this.selectChamber(chamberId);
      }
      const chamber = this.getSelectedChamber();
      if (!chamber || !chamber.unlocked) return;
      this.playingChamberId = chamber.id;
      this.overlayOrigin = 'pause';
      this.screenHistory = [];
      this._lastTelemetry = {};
      this._lastSeamTrackKey = '';
      this._syncChamberLabels();
      this.setState('stage');
      this._showStageTransition(chamber);
      if (typeof this.callbacks.onStartChamber === 'function') {
        this.callbacks.onStartChamber(chamber);
      }
    }

    _openOverlay(screenName) {
      if (
        screenName === 'pause' &&
        typeof this.callbacks.canPause === 'function' &&
        !this.callbacks.canPause()
      ) {
        return;
      }
      this._hideStageTransition();
      this._disarmResetButton();
      this.overlayOrigin =
        screenName === 'victory' || screenName === 'failure' ? screenName : 'pause';
      this.screenHistory = [];
      this._syncChamberLabels();
      this.setState('overlay', screenName);
      if (typeof this.callbacks.onPauseChange === 'function') {
        this.callbacks.onPauseChange(true);
      }
    }

    pauseIfPlaying() {
      if (this.state === 'stage') {
        this._openOverlay('pause');
      }
    }

    _resumeChamber() {
      if (this.playingChamberId === null || this.overlayOrigin !== 'pause') return;
      this.screenHistory = [];
      this.setState('stage');
      if (typeof this.callbacks.onPauseChange === 'function') {
        this.callbacks.onPauseChange(false);
      }
    }

    _advanceToNextChamber() {
      const originId = this.playingChamberId || this.selectedChamberId;
      const currentIdx = CHAMBERS.findIndex((c) => c.id === originId);
      const next = CHAMBERS[currentIdx + 1];
      if (next && next.unlocked) {
        this._enterChamberStage(next.id);
      } else {
        this.playingChamberId = null;
        this.screenHistory = [];
        this.setState('menu', 'levels');
      }
    }

    _renderLevelGrid() {
      if (!this.levelGrid) return;
      this.levelGrid.innerHTML = '';

      let clearedCount = 0;

      for (let i = 0; i < CHAMBERS.length; i += 1) {
        const chamber = CHAMBERS[i];
        const record = this.progressData.completed[chamber.id];
        const isCleared = Boolean(record);
        if (isCleared) clearedCount += 1;

        const isSelected = chamber.id === this.selectedChamberId;

        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'level-card';
        if (isSelected) card.classList.add('is-selected');
        if (!chamber.unlocked) card.classList.add('is-locked');
        if (isCleared) card.classList.add('is-cleared');

        card.disabled = !chamber.unlocked;
        card.dataset.chamberId = String(chamber.id);
        card.setAttribute('role', 'option');
        card.setAttribute('aria-selected', String(isSelected));

        const statusTag = !chamber.unlocked
          ? 'Locked'
          : isCleared
          ? 'Cleared'
          : chamber.difficulty;

        const metaLeft = isCleared ? `Best ${formatDuration(record.bestTimeSec)}` : chamber.fog.label;
        const metaRight = `${chamber.threadMax}m · ≤${chamber.maxTensionPct}%`;

        card.innerHTML = `
          <div class="level-card__top">
            <span class="level-card__num">${chamber.code}</span>
            <span class="level-card__tag">${statusTag}</span>
          </div>
          <h3 class="level-card__name">${chamber.name}</h3>
          <div class="level-card__pattern">${chamber.patternName}</div>
          <div class="level-card__meta">
            <span>${metaLeft}</span>
            <span>${metaRight}</span>
          </div>
        `;

        this.levelGrid.appendChild(card);
      }

      if (this.els.levelsProgressSummary) {
        this.els.levelsProgressSummary.textContent = `${clearedCount} / ${CHAMBERS.length} Cleared`;
      }
    }

    _syncChamberLabels() {
      const chamber = this.getSelectedChamber();
      const activeChamber =
        CHAMBERS.find((c) => c.id === this.playingChamberId) || chamber;
      const label = `${chamber.code} · ${chamber.name}`;
      const activeLabel = `${activeChamber.code} · ${activeChamber.name}`;
      if (this.els.menuSelectedLevel) this.els.menuSelectedLevel.textContent = label;
      if (this.els.levelsPlayBadge) this.els.levelsPlayBadge.textContent = chamber.code;
      if (this.els.pauseLevelSubtitle) this.els.pauseLevelSubtitle.textContent = activeLabel;
      if (this.els.levelsObjectiveText) {
        this.els.levelsObjectiveText.textContent = `${chamber.objective} (${chamber.threadMax} m spool · ${chamber.fog.label})`;
      }
    }

    _handleClick(event) {
      if (!(event.target instanceof Element)) return;

      const chamberCard = event.target.closest('[data-chamber-id]');
      if (chamberCard) {
        this._playUiSound('tap');
        this.selectChamber(Number(chamberCard.dataset.chamberId));
        return;
      }

      const screenTrigger = event.target.closest('[data-screen-target]');
      if (screenTrigger) {
        this._playUiSound('tap');
        this.openScreen(screenTrigger.dataset.screenTarget);
        return;
      }

      const actionTrigger = event.target.closest('[data-action]');
      if (!actionTrigger) return;

      const action = actionTrigger.dataset.action;
      if (action === 'toggle-mute') {
        this.toggleMute();
      } else if (action === 'play') {
        this._lastSeamTrackKey = '';
        this._playUiSound('start');
        this._enterChamberStage();
      } else if (action === 'restart') {
        this._lastSeamTrackKey = '';
        this._playUiSound('start');
        this._enterChamberStage(this.playingChamberId || this.selectedChamberId);
      } else if (action === 'pause') {
        this._playUiSound('tap');
        this._openOverlay('pause');
      } else if (action === 'resume') {
        this._playUiSound('tap');
        this._resumeChamber();
      } else if (action === 'next-level') {
        this._lastSeamTrackKey = '';
        this._playUiSound('start');
        this._advanceToNextChamber();
      } else if (action === 'exit-to-title') {
        this._playUiSound('tap');
        this.playingChamberId = null;
        this.overlayOrigin = 'pause';
        this.screenHistory = [];
        this._syncChamberLabels();
        this.setState('menu', 'title');
        if (typeof this.callbacks.onExitChamber === 'function') {
          this.callbacks.onExitChamber();
        }
      } else if (action === 'reset-progress') {
        this._playUiSound('tap');
        this._handleResetProgress();
      } else if (action === 'back') {
        this._playUiSound('tap');
        this.goBack();
      }
    }

    _handleResetProgress() {
      if (!this._resetConfirmArmed) {
        this._resetConfirmArmed = true;
        if (this.els.resetProgressBtn) {
          this.els.resetProgressBtn.textContent = 'Confirm Reset';
        }
        return;
      }

      this._resetConfirmArmed = false;
      this.progressData = ProgressStorage.clear();
      this.progressData.settings = { ...this.settings };
      ProgressStorage.save(this.progressData);

      this.selectedChamberId = CHAMBERS[0].id;
      this._applySavedProgress();
      this._renderLevelGrid();
      this._syncChamberLabels();

      if (this.els.resetProgressBtn) {
        this.els.resetProgressBtn.textContent = 'Cleared';
      }
    }

    _disarmResetButton() {
      this._resetConfirmArmed = false;
      if (this.els.resetProgressBtn) {
        this.els.resetProgressBtn.textContent = 'Reset';
      }
    }

    _handleSettingChange(event) {
      if (!(event.target instanceof Element)) return;
      const input = event.target.closest('[data-setting]');
      if (!input) return;

      const key = input.dataset.setting;
      const value = input.type === 'checkbox' ? Boolean(input.checked) : input.value;
      this.settings = { ...this.settings, [key]: value };
      this.progressData.settings = { ...this.settings };
      ProgressStorage.save(this.progressData);

      this.body.classList.toggle('reduced-motion', Boolean(this.settings.reducedMotion));
      this._syncMuteControls();

      if (typeof this.callbacks.onSettingsChange === 'function') {
        this.callbacks.onSettingsChange(this.settings);
      }
      if (key === 'forgeAudio' && value) {
        this._playUiSound('tap');
      }
    }

    _handleKeyDown(event) {
      if (
        (event.key === 'm' || event.key === 'M') &&
        !event.repeat &&
        !(event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)
      ) {
        this.toggleMute();
        return;
      }

      if (event.key !== 'Escape') return;

      if (this.state === 'stage') {
        this._openOverlay('pause');
      } else if (this.state === 'overlay') {
        if (this.screenHistory.length > 0) {
          this.goBack();
        } else if (this.activeScreen === 'pause') {
          this._resumeChamber();
        }
      } else if (this.state === 'menu' && this.activeScreen !== 'title') {
        this.goBack();
      }
    }

    _syncView() {
      if (this.state !== 'stage') {
        this._hideStageTransition();
      }
      this.body.dataset.state = this.state;
      this.body.dataset.gameState = this.getGameState();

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
      this._hideStageTransition();
      document.removeEventListener('click', this._boundClick);
      document.removeEventListener('change', this._boundChange);
      window.removeEventListener('keydown', this._boundKeyDown);
      const canvasEl = document.getElementById('game-canvas');
      if (canvasEl) {
        canvasEl.removeEventListener('pointerdown', this._boundStagePointerDown);
      }
    }
  }

  /**
   * Application shell managing the animation loop and module wiring.
   */
  class VolcanicThreadworksApp {
    constructor() {
      this.version = GAME_VERSION;
      this.ui = null;
      this.sound = null;
      this.backdrop = null;
      this.stage = null;
      this.engine = null;
      this.rafId = null;
      this.lastTimestamp = 0;
      this._boundAppVisibility = () => {
        if (document.visibilityState === 'hidden' && this.ui) {
          this.ui.pauseIfPlaying();
        }
      };
    }

    init() {
      const canvas = document.getElementById('game-canvas');
      const frame = document.getElementById('canvas-frame');

      if (!canvas || !frame) {
        throw new Error('Required canvas stage elements are missing from DOM.');
      }

      this.ui = new UIManager({
        onStartChamber: (chamber) => {
          if (this.sound) {
            this.sound.unlock();
          }
          if (this.engine) {
            this.engine.loadChamber(chamber);
          }
        },
        onPauseChange: (paused) => {
          if (this.engine) {
            this.engine.setPaused(paused);
          }
        },
        canPause: () => !this.engine || !this.engine._finale.active,
        onExitChamber: () => {
          if (this.engine) {
            this.engine.stop();
          }
          if (this.sound) {
            this.sound.updateAmbienceAndMotion(0, 0, 0, false, true);
          }
        },
        onSettingsChange: (nextSettings) => {
          if (this.backdrop) {
            this.backdrop.applySettings(nextSettings);
          }
          if (this.engine) {
            this.engine.setReducedMotion(nextSettings.reducedMotion);
          }
          if (this.sound) {
            this.sound.setMuted(!nextSettings.forgeAudio);
          }
        },
        onUiSound: (kind) => {
          if (this.sound) {
            this.sound.unlock();
            this.sound.playUiClick(kind);
          }
        },
      });

      this.sound = new SoundEngine(this.ui.settings.forgeAudio);
      this.backdrop = new AmbientBackdrop(this.ui.settings);

      this.stage = new CanvasStage(canvas, frame, (width, height, dpr) => {
        this.backdrop.setDimensions(width, height, dpr);
        this.ui.updateResolution(width, height);
      });

      this.engine = new ThreadEngine(
        this.stage,
        {
          onTelemetry: (data) => this.ui.updateTelemetry(data),
          onVictory: (summary) => this.ui.showVictory(summary),
          onFailure: (summary) => this.ui.showFailure(summary),
        },
        this.sound
      );

      this.ui.init();
      this.backdrop.applySettings(this.ui.settings);
      this.engine.setReducedMotion(this.ui.settings.reducedMotion);
      this.stage.init();
      this.engine.init();
      document.addEventListener('visibilitychange', this._boundAppVisibility);
      this.start();
    }

    start() {
      if (this.rafId !== null) return;
      this.lastTimestamp = performance.now();

      const loop = (timestamp) => {
        const dt = Math.min(0.05, Math.max(0, (timestamp - this.lastTimestamp) / 1000));
        this.lastTimestamp = timestamp;

        this.backdrop.update(dt);
        this.engine.update(dt);

        this.backdrop.render(this.stage.ctx);
        if (this.ui.state !== 'menu') {
          this.engine.render(this.stage.ctx);
        }

        this.rafId = window.requestAnimationFrame(loop);
      };

      this.rafId = window.requestAnimationFrame(loop);
    }

    destroy() {
      if (this.rafId !== null) {
        window.cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      document.removeEventListener('visibilitychange', this._boundAppVisibility);
      if (this.engine) this.engine.destroy();
      if (this.stage) this.stage.destroy();
      if (this.ui) this.ui.destroy();
      if (this.sound) this.sound.destroy();
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    const app = new VolcanicThreadworksApp();
    app.init();
    window.VolcanicThreadworks = app;
  });
})();
