# Volcanic Threadworks (`v1.0.0`)

Spin luminous magma filaments across fractured basalt vaults. Guide a glowing forge shuttle around subterranean bobbins in sequence, manage rising thread tension below each chamber's ceiling, navigate around carved basalt pillars and crusting magma vents, and read targets through drifting ash-fog across 10 handcrafted chambers.

---

## Quick Start

Volcanic Threadworks is a zero-dependency vanilla HTML5 Canvas / CSS / JavaScript web game (`1280 × 720` responsive logical viewport):

- **Open directly**: Double-click `index.html` (works over `file://` without a build step or server), **or**
- **Serve locally**: Host the workspace directory with any static HTTP server and open `index.html`.

---

## Controls

| Input | Action |
| --- | --- |
| **Mouse Drag** / **Touch Drag** | Guide the forge shuttle across the chamber to wind or unwind thread |
| **`M`** (or HUD **Sound / Muted** button) | Toggle procedural Web Audio sound effects and magma ambience |
| **`Esc`** (or HUD **Pause** button) | Pause / resume active chamber, or return from sub-menus |

---

## How to Play

1. **Follow Seam Order & Direction (`01 -> 02 -> ...`)**:
   Each chamber displays a target order in the HUD (`Seam Pattern`) and on bobbin collars. Curved chevrons show whether a spool requires clockwise (**CW**), counter-clockwise (**CCW**), or unconstrained (**ANY**) winding, along with exact wrap counts (e.g., `1/2`).
2. **Unwind Mistakes Cleanly**:
   If you wrap around the wrong bobbin or wind in the wrong direction, retrace your loop cleanly around that bobbin to release anchors and recover slack.
3. **Control Tension & Spool Budget**:
   Rapid whipping, out-of-order/reverse errors, pillar snags, low remaining spool, and vent heat all raise **Tension**. Keep tension below the chamber's red cap marker and complete all seam patterns before thread runs out or the timer expires.
4. **Steer Around Pillars & Magma Vents**:
   Basalt pillars snag filament runs; crusting magma vents spike heat rapidly on contact and sever thread if sustained.
5. **Read Drifting Ash-Fog**:
   Dashed approach shimmer warns before ash-fog obscures distant bobbin indicators. Bringing the shuttle close gently parts and clears mist locally.

---

## 10-Chamber Progression

Chambers unlock sequentially as you complete each stage and are saved locally in `localStorage` (`volcanic_threadworks_progress_v1`) along with best times, remaining thread records, peak tension, and display/audio settings:

| # | Chamber | Pattern | Spool Limit | Tension Cap | Fog Intensity |
| --- | --- | --- | --- | --- | --- |
| **01** | Basalt Vault | Twin Crest Seam (2 steps) | `300 m` | `100%` | Trace Mist |
| **02** | Magma Loom | Serpent Weave (4 steps) | `380 m` | `100%` | Light Drift |
| **03** | Obsidian Spire | Caldera Crown (4 steps) | `315 m` | `84%` | Light Drift |
| **04** | Ember Conduit | Cross Conduit (4 steps) | `345 m` | `82%` | Moving Ash-Fog |
| **05** | Caldera Crucible | Caldera Crucible (6 steps) | `410 m` | `80%` | Thick Veil |
| **06** | Basalt Archway | Archway Lock (5 steps) | `360 m` | `76%` | Dense Shroud |
| **07** | Magma Hourglass | Hourglass Knot (6 steps) | `410 m` | `75%` | Ash Surge |
| **08** | Venturi Braid | Venturi Braid (6 steps) | `440 m` | `73%` | Caldera Fog |
| **09** | Obsidian Gauntlet | Gauntlet Return (7 steps) | `520 m` | `72%` | Abyssal Mist |
| **10** | Core Nexus | Core Singularity (6 steps) | `525 m` | `70%` | Caldera Shroud *(Finale)* |

---

## Features & Project Structure

- `index.html`: Responsive HUD bars, chamber entry transition overlay, Title Menu, 10-Chamber Level Selection grid, Forge Guide (*How to Play*), Settings (*Ember Density*, *Magma Fissure Glow*, *Forge Ambience*, *Reduced Motion*, *Progress Reset*), Pause, Victory, and Failure overlays.
- `style.css`: Subterranean basalt-and-ember theme, animated HUD meters with red tension cap markers, desktop/tablet/mobile breakpoints, and `prefers-reduced-motion` support.
- `game.js`: Self-contained `SoundEngine` (Web Audio procedural winding ticks, bell seams, magma rumble/bubbles, vent hiss, victory/failure cues), `CanvasStage` DPR scaling, `AmbientBackdrop` cached cavern layers, `ThreadEngine` kinematic wrap/collision/fog simulation, `ProgressStorage`, and `UIManager`.
- `assets/emblem.svg`: Vector forge emblem and favicon.
