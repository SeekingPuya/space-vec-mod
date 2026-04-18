/* ============================================================
   app.js – Animationsschleife, Start/Pause, KaTeX-Gleichungen
   ============================================================ */

'use strict';

/* ============================================================
   Sprache / Language
   ============================================================ */

let currentLang = 'de';

/** Sichtbare Zahlen: DE → Komma, EN → Punkt */
function fmtLocaleNum(n, fractionDigits) {
  if (currentLang === 'de') {
    return new Intl.NumberFormat('de-DE', {
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
    }).format(n);
  }
  return n.toFixed(fractionDigits);
}

function parseLocaleDecimalInput(raw) {
  const s = String(raw).trim().replace(/\s/g, '').replace(',', '.');
  const v = parseFloat(s);
  return Number.isFinite(v) ? v : NaN;
}

const TRANSLATIONS = {
  de: {
    'app-title':       'Raumzeiger-Visualisierung',
    'app-subtitle':    'Induktionsmaschine',
    'logo-name':       'Institut für Antriebssysteme und Leistungselektronik',
    'btn-reset':       'Reset',
    'plot-label-abc':  'Dreiphasenstr\u00f6me (abc)',
    'plot-label-ab':   'Statorfestes \u03b1\u03b2-System (Clarke)',
    'plot-label-dq':   'Flussfestes dq-System (Park)',
    'plot-label-xy':   'Rotorfestes xy-System',
    'subtitle-abc-a':  'Zeitverlauf \u00b7 symmetrisch \u00b7 120\u00b0 Phasenversatz',
    'subtitle-ab-a':   'Raumzeiger und Komponenten',
    'subtitle-dq-a':   'Raumzeiger und Komponenten',
    'subtitle-xy-a':   'Raumzeiger und Komponenten',
    /* equation headings */
    'eq-h-abc':        'Dreiphasige Str\u00f6me (abc)',
    'eq-h-clarke':     'Clarke-Transformation (abc \u2192 \u03b1\u03b2)',
    'eq-h-park':       'Park-Transformation (\u03b1\u03b2 \u2192 dq)',
    'eq-h-xy':         'Rotorfestes System (\u03b1\u03b2 \u2192 xy)',
    /* equation paragraphs (may contain HTML) */
    'eq-p-abc-a':
      'Die drei Statorstr\u00f6me sind symmetrische Sinussignale mit Phasenversatz 120\u00b0. Gemeinsam repr\u00e4sentieren sie einen rotierenden Magnetfluss.',
    'eq-p-clarke-a':
      'Clarke fasst die drei Phasenstr\u00f6me zu einem Raumzeiger in einem <em>statorfesten</em> 2D-System zusammen. Der Zeiger rotiert mit \u03c9<sub>s</sub>.',
    'eq-p-park-a':
      'Park dreht das \u03b1\u03b2-System mit dem Flusswinkel \u03b8<sub>e</sub>\u202f=\u202f\u03c9<sub>s</sub>\u00b7t mit. Im eingeschwungenen Zustand steht der Statorstromzeiger <em>still</em> in dq.',
    'eq-p-xy-a':
      'Mit dem Rotorwinkel \u03b8<sub>r</sub>\u202f=\u202f(1\u2212s)\u00b7\u03c9<sub>s</sub>\u00b7t rotiert das xy-System mit dem Rotor. Der Statorstromzeiger rotiert in xy mit der Schlupffrequenz s\u00b7\u03c9<sub>s</sub>.',
    /* config section */
    'eq-h-config':    'Konfiguration',
    'cfg-label-id':   'd-Strom <span class="legend-i"><i>I</i></span><sub>d</sub> (p.u.)',
    'cfg-label-iq':   'q-Strom <span class="legend-i"><i>I</i></span><sub>q</sub> (p.u.)',
    'cfg-label-slip': 'Schlupf <span class="legend-i"><i>s</i></span>',
    'cfg-range-id':   '\u22121,5 \u2026 +1,5 p.u.',
    'cfg-range-iq':   '\u22121,5 \u2026 +1,5 p.u.',
    'cfg-range-slip': '0 \u2026 1',
    'cfg-phi-label':  '\u03c6<sub>s</sub>',
    /* button states */
    'btn-start-idle':    'Start',
    'btn-start-running': 'Pause',
    'btn-start-paused':  'Weiter',
    /* page title */
    'page-title': 'Raumzeiger-Visualisierung \u2013 Induktionsmaschine',
    'footer-line-1':
      'IAL \u00b7 Leibniz Universit\u00e4t Hannover \u00b7 Demonstrator zur Raumzeigertheorie',
    'footer-line-2': 'Keine Gew\u00e4hr f\u00fcr industrielle Parametrierung.',
  },
  en: {
    'app-title':       'Space Vector Visualization',
    'app-subtitle':    'Induction machine',
    'logo-name':       'Institute for Drive Systems and Power Electronics',
    'btn-reset':       'Reset',
    'plot-label-abc':  'Three-phase currents (abc)',
    'plot-label-ab':   'Stator-fixed \u03b1\u03b2 frame (Clarke)',
    'plot-label-dq':   'Flux-fixed dq frame (Park)',
    'plot-label-xy':   'Rotor-fixed xy frame',
    'subtitle-abc-a':  'Time domain \u00b7 symmetric \u00b7 120\u00b0 phase shift',
    'subtitle-ab-a':   'Phasor and components',
    'subtitle-dq-a':   'Phasor and components',
    'subtitle-xy-a':   'Phasor and components',
    /* equation headings */
    'eq-h-abc':        'Three-phase Currents (abc)',
    'eq-h-clarke':     'Clarke Transform (abc \u2192 \u03b1\u03b2)',
    'eq-h-park':       'Park Transform (\u03b1\u03b2 \u2192 dq)',
    'eq-h-xy':         'Rotor-fixed System (\u03b1\u03b2 \u2192 xy)',
    /* equation paragraphs */
    'eq-p-abc-a':
      'The three stator currents are symmetric sinusoidal signals with a 120\u00b0 phase offset. Together they represent a rotating magnetic flux.',
    'eq-p-clarke-a':
      'Clarke reduces the three phase currents to a space vector in a <em>stator-fixed</em> 2D frame. The vector rotates at \u03c9<sub>s</sub>.',
    'eq-p-park-a':
      'Park rotates the \u03b1\u03b2 frame by the flux angle \u03b8<sub>e</sub>\u202f=\u202f\u03c9<sub>s</sub>\u00b7t. In steady state the stator current vector is <em>stationary</em> in dq.',
    'eq-p-xy-a':
      'Using the rotor angle \u03b8<sub>r</sub>\u202f=\u202f(1\u2212s)\u00b7\u03c9<sub>s</sub>\u00b7t, the xy frame rotates with the rotor. The stator current vector rotates in xy at the slip frequency s\u00b7\u03c9<sub>s</sub>.',
    /* config section */
    'eq-h-config':    'Configuration',
    'cfg-label-id':   'd-axis current <span class="legend-i"><i>I</i></span><sub>d</sub> (p.u.)',
    'cfg-label-iq':   'q-axis current <span class="legend-i"><i>I</i></span><sub>q</sub> (p.u.)',
    'cfg-label-slip': 'Slip <span class="legend-i"><i>s</i></span>',
    'cfg-range-id':   '\u22121.5 \u2026 +1.5 p.u.',
    'cfg-range-iq':   '\u22121.5 \u2026 +1.5 p.u.',
    'cfg-range-slip': '0 \u2026 1',
    'cfg-phi-label':  '\u03c6<sub>s</sub>',
    /* button states */
    'btn-start-idle':    'Start',
    'btn-start-running': 'Pause',
    'btn-start-paused':  'Resume',
    /* page title */
    'page-title': 'Space Vector Visualization \u2013 Induction Machine',
    'footer-line-1':
      'IAL \u00b7 Leibniz University Hannover \u00b7 Space-vector theory demonstrator',
    'footer-line-2': 'Not intended as industrial tuning advice.',
  },
};

/**
 * Apply all [data-i18n] translations and update dynamic UI elements.
 * @param {'de'|'en'} lang
 */
function setLanguage(lang) {
  currentLang = lang;
  document.documentElement.lang = lang;
  document.title = TRANSLATIONS[lang]['page-title'];

  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.dataset.i18n;
    const text = TRANSLATIONS[lang][key];
    if (text !== undefined) {
      /* Use innerHTML so sub/em tags in paragraph translations are rendered */
      el.innerHTML = text;
    }
  });

  /* Language toggle button shows the OTHER language */
  document.getElementById('btn-lang').textContent = lang === 'de' ? 'EN' : 'DE';

  /* Sync the Start button text with current animation state */
  syncStartButton();

  syncConfigUI();
  refreshTimeDisplay();
  if (!state.running) {
    initPlots();
    onConfigChange();
  } else {
    /* Laufende Simulation: Plots nicht neu aufbauen, nur Trennzeichen in Achsen/Ticks */
    Render.refreshAllPlotLocales(plotsA);
  }
}

/** Update the Start/Pause/Resume button label to match current state + language. */
function syncStartButton() {
  const btn = document.getElementById('btn-start');
  const t = TRANSLATIONS[currentLang];
  if (state.running) {
    btn.textContent = t['btn-start-running'];
  } else if (state.t > 0) {
    btn.textContent = t['btn-start-paused'];
  } else {
    btn.textContent = t['btn-start-idle'];
  }
}

/* ============================================================
   KaTeX-Gleichungen rendern
   ============================================================ */

function renderEquations() {
  const opts = { displayMode: true, throwOnError: false };

  /* abc */
  const abcTex = String.raw`
    \begin{aligned}
      i_a(t) &= \hat{I}\cos(\omega_s t) \\
      i_b(t) &= \hat{I}\cos\!\left(\omega_s t - \tfrac{2\pi}{3}\right) \\
      i_c(t) &= \hat{I}\cos\!\left(\omega_s t + \tfrac{2\pi}{3}\right)
    \end{aligned}`;

  /* Clarke */
  const clarkeTex = String.raw`
    \begin{pmatrix} i_\alpha \\ i_\beta \end{pmatrix}
    = \frac{2}{3}
    \begin{pmatrix} 1 & -\tfrac{1}{2} & -\tfrac{1}{2} \\[4pt]
                    0 & \tfrac{\sqrt{3}}{2} & -\tfrac{\sqrt{3}}{2} \end{pmatrix}
    \begin{pmatrix} i_a \\ i_b \\ i_c \end{pmatrix}`;

  /* Park */
  const parkTex = String.raw`
    \begin{pmatrix} i_d \\ i_q \end{pmatrix}
    = \begin{pmatrix} \cos\theta_e & \sin\theta_e \\
                     -\sin\theta_e & \cos\theta_e \end{pmatrix}
    \begin{pmatrix} i_\alpha \\ i_\beta \end{pmatrix},
    \quad \theta_e = \omega_s t`;

  /* xy */
  const xyTex = String.raw`
    \begin{pmatrix} i_x \\ i_y \end{pmatrix}
    = \begin{pmatrix} \cos\theta_r & \sin\theta_r \\
                     -\sin\theta_r & \cos\theta_r \end{pmatrix}
    \begin{pmatrix} i_\alpha \\ i_\beta \end{pmatrix},
    \quad \theta_r = (1-s)\,\omega_s t`;

  const targets = [
    ['eq-abc',    abcTex,    opts],
    ['eq-clarke', clarkeTex, opts],
    ['eq-park',   parkTex,   opts],
    ['eq-xy',     xyTex,     opts],
  ];

  for (const [id, tex, o] of targets) {
    const el = document.getElementById(id);
    if (el) katex.render(tex, el, o);
  }
}

/* ============================================================
   Plots initialisieren
   ============================================================ */

/** Liest Plotfarben aus CSS-Variablen (:root), damit HTML/CSS/JS konsistent bleiben. */
function plotColorsFromCss() {
  const cs = getComputedStyle(document.documentElement);
  const pick = (name, fb) => {
    const v = cs.getPropertyValue(name).trim();
    return v || fb;
  };
  return {
    ia: pick('--c-ia', '#f87171'),
    ib: pick('--c-ib', '#34d399'),
    ic: pick('--c-ic', '#60a5fa'),
    s_alpha: pick('--c-ab-alpha', '#f59e0b'),
    s_beta: pick('--c-ab-beta', '#38bdf8'),
    s_d: pick('--c-dq-d', '#a855f7'),
    s_q: pick('--c-dq-q', '#c4b5fd'),
    s_x: pick('--c-xy-x', '#14b8a6'),
    s_y: pick('--c-xy-y', '#6ee7b7'),
  };
}

const plotsA = {};

const MAX_VAL = 1.5;  // plot scale – allows user to go up to ±1.5 p.u.

function initPlots() {
  const C = plotColorsFromCss();
  plotsA.abc = Render.initAbcPlot(
    document.getElementById('svg-abc-a'),
    { colors: [C.ia, C.ib, C.ic], maxVal: MAX_VAL, windowT: 12 }
  );
  plotsA.ab = Render.initAlphaBetaUnrollPlot(
    document.getElementById('svg-ab-a'),
    { colorX: C.s_alpha, colorY: C.s_beta, maxVal: MAX_VAL, windowT: 12 }
  );
  plotsA.dq = Render.initDQUnrollPlot(
    document.getElementById('svg-dq-a'),
    { colorX: C.s_d, colorY: C.s_q, maxVal: MAX_VAL, windowT: 12 }
  );
  plotsA.xy = Render.initXYUnrollPlot(
    document.getElementById('svg-xy-a'),
    { colorX: C.s_x, colorY: C.s_y, maxVal: MAX_VAL, windowT: 12 }
  );

  plotsA.parkTrafo = Render.initParkTrafo(
    document.getElementById('svg-park-trafo')
  );
  Render.drawClarkeTrafo(document.getElementById('svg-clarke-trafo'));
}

/* ============================================================
   Animations-State
   ============================================================ */

const state = {
  running: false,
  t: 0,              // simulierte Zeit in s
  lastRaf: null,     // letzter performance.now()-Wert für dt
  rafId: null,
};

/* ============================================================
   Frame-Logik
   ============================================================ */

function step(now) {
  if (!state.running) return;

  const dt = state.lastRaf === null ? 0 : (now - state.lastRaf) / 1000;
  state.lastRaf = now;
  state.t += dt;

  const t = state.t;
  const s = Physics.computeState(t);

  refreshTimeDisplay();

  const plots = plotsA;
  plots.abc.update(t, s.stator.abc, null);
  plots.ab.update(t, s.stator.ab.alpha, s.stator.ab.beta, null, null);
  plots.dq.update(t, s.stator.dq.d, s.stator.dq.q, null, null);
  plots.xy.update(t, s.stator.xy.d, s.stator.xy.q, null, null);
  plots.parkTrafo.update(s.theta_e, s.stator.ab.alpha, s.stator.ab.beta);

  state.rafId = requestAnimationFrame(step);
}

/* ============================================================
   Start / Pause / Reset
   ============================================================ */

function startAnimation() {
  state.running = true;
  state.lastRaf = null;
  document.getElementById('btn-start').classList.add('running');
  syncStartButton();
  state.rafId = requestAnimationFrame(step);
}

function pauseAnimation() {
  state.running = false;
  if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }
  document.getElementById('btn-start').classList.remove('running');
  syncStartButton();
}

function resetAnimation() {
  pauseAnimation();
  state.t = 0;
  Object.assign(Physics.CONFIG, Physics.DEFAULT_CONFIG);
  syncConfigUI();
  refreshTimeDisplay();
  syncStartButton();

  for (const p of Object.values(plotsA)) p.reset && p.reset();
}

/* ============================================================
   Event Listeners
   ============================================================ */

document.getElementById('btn-start').addEventListener('click', () => {
  if (!state.running) {
    startAnimation();
  } else {
    pauseAnimation();
  }
});

document.getElementById('btn-reset').addEventListener('click', resetAnimation);

document.getElementById('btn-lang').addEventListener('click', () => {
  setLanguage(currentLang === 'de' ? 'en' : 'de');
});

/* ============================================================
   Config inputs
   ============================================================ */

/**
 * Sync all config UI elements from Physics.CONFIG and recompute φ<sub>s</sub>.
 * Does NOT reset time or history – live step change is intentional.
 */
function syncConfigUI() {
  const C = Physics.CONFIG;
  const clampI = (v) => Math.max(-1.5, Math.min(1.5, v));
  const clampS = (v) => Math.max(0, Math.min(1, v));

  const idVal = clampI(C.i_d);
  const iqVal = clampI(C.i_q);
  C.i_d = idVal;
  C.i_q = iqVal;
  const slipVal = clampS(C.slip);
  C.slip = slipVal;

  const idEl  = document.getElementById('cfg-id-a');
  const idNum = document.getElementById('cfg-id-a-num');
  const iqEl  = document.getElementById('cfg-iq-a');
  const iqNum = document.getElementById('cfg-iq-a-num');
  const slipEl  = document.getElementById('cfg-slip-a');
  const slipNum = document.getElementById('cfg-slip-a-num');
  if (idEl) {
    idEl.value  = String(idVal);
    idNum.value = fmtLocaleNum(idVal, 2);
    iqEl.value  = String(iqVal);
    iqNum.value = fmtLocaleNum(iqVal, 2);
  }
  if (slipEl) {
    slipEl.value  = String(slipVal);
    slipNum.value = fmtLocaleNum(slipVal, 2);
  }

  const phiS = Math.atan2(iqVal, idVal) * 180 / Math.PI;
  const phiEl = document.getElementById('cfg-phi-s-a');
  if (phiEl) phiEl.textContent = fmtLocaleNum(phiS, 1) + '\u00b0';
}

function refreshTimeDisplay() {
  const el = document.getElementById('time-display');
  if (el) el.textContent = fmtLocaleNum(state.t, 1) + ' s';
}

/**
 * Called whenever a config input changes.
 * Updates Physics.CONFIG and redraws the current frame when paused.
 */
function onConfigChange() {
  syncConfigUI();

  if (!state.running) {
    const t = state.t || 0.0001;
    const s = Physics.computeState(t);
    const plots = plotsA;
    plots.abc.update(t, s.stator.abc, null);
    plots.ab.update(t, s.stator.ab.alpha, s.stator.ab.beta, null, null);
    plots.dq.update(t, s.stator.dq.d, s.stator.dq.q, null, null);
    plots.xy.update(t, s.stator.xy.d, s.stator.xy.q, null, null);
    plots.parkTrafo.update(s.theta_e, s.stator.ab.alpha, s.stator.ab.beta);
  }
}

/**
 * Bind slider + text field to Physics.CONFIG[configKey].
 * @param {{ min?: number, max?: number }} range
 */
function bindConfigPair(sliderId, numId, configKey, range = {}) {
  const slider = document.getElementById(sliderId);
  const num    = document.getElementById(numId);
  if (!slider || !num) return;

  const min = range.min ?? -1.5;
  const max = range.max ?? 1.5;

  function applyValue(raw) {
    const v = parseLocaleDecimalInput(raw);
    if (isNaN(v)) return;
    const clamped = Math.max(min, Math.min(max, v));
    Physics.CONFIG[configKey] = clamped;
    onConfigChange();
  }

  slider.addEventListener('input', () => applyValue(slider.value));
  num.addEventListener('change',   () => applyValue(num.value));
  num.addEventListener('input',    () => applyValue(num.value));
}

bindConfigPair('cfg-id-a',   'cfg-id-a-num',   'i_d');
bindConfigPair('cfg-iq-a',   'cfg-iq-a-num',   'i_q');
bindConfigPair('cfg-slip-a', 'cfg-slip-a-num', 'slip', { min: 0, max: 1 });

/* ============================================================
   Init
   ============================================================ */

renderEquations();
setLanguage('de');
