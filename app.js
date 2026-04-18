/* ============================================================
   app.js – Animationsschleife, Tabs, Start/Pause, KaTeX-Gleichungen
   ============================================================ */

'use strict';

/* ============================================================
   Sprache / Language
   ============================================================ */

let currentLang = 'de';

const TRANSLATIONS = {
  de: {
    'app-title':       'Raumzeiger-Visualisierung',
    'logo-name':       'Institut für Antriebssysteme und Leistungselektronik',
    'tab-a':           'Tab A \u2013 Statorstrom',
    'tab-c':           'Tab C \u2013 Stator + Rotor',
    'btn-reset':       'Reset',
    /* plot subtitles – Tab A */
    'subtitle-abc-a':  'Dreiphasige Statorstr\u00f6me (zeitlich)',
    'subtitle-ab-a':   'Statorfestes Koordinatensystem (Clarke)',
    'subtitle-dq-a':   'Flussfestes Koordinatensystem (Park)',
    'subtitle-xy-a':   'Rotorfestes Koordinatensystem',
    /* plot subtitles – Tab C */
    'subtitle-abc-c':  'Stator- und Rotorstr\u00f6me (zeitlich)',
    'subtitle-ab-c':   'Statorfestes Koordinatensystem',
    'subtitle-dq-c':   'Flussfestes Koordinatensystem',
    'subtitle-xy-c':   'Rotorfestes Koordinatensystem',
    /* equation headings */
    'eq-h-abc':        'Dreiphasige Str\u00f6me (abc)',
    'eq-h-clarke':     'Clarke-Transformation (abc \u2192 \u03b1\u03b2)',
    'eq-h-park':       'Park-Transformation (\u03b1\u03b2 \u2192 dq)',
    'eq-h-xy':         'Rotorfestes System (\u03b1\u03b2 \u2192 xy)',
    'eq-h-params':     'Parameter',
    /* equation paragraphs (may contain HTML) */
    'eq-p-abc-a':
      'Die drei Statorstr\u00f6me sind symmetrische Sinussignale mit Phasenversatz 120\u00b0. Gemeinsam repr\u00e4sentieren sie einen rotierenden Magnetfluss.',
    'eq-p-clarke-a':
      'Clarke fasst die drei Phasenstrom zu einem Raumzeiger in einem <em>statorfesten</em> 2D-System zusammen. Der Zeiger rotiert mit \u03c9<sub>s</sub>.',
    'eq-p-park-a':
      'Park dreht das \u03b1\u03b2-System mit dem Flusswinkel \u03b8<sub>e</sub>\u202f=\u202f\u03c9<sub>s</sub>\u00b7t mit. Im eingeschwungenen Zustand steht der Statorstromzeiger <em>still</em> in dq.',
    'eq-p-xy-a':
      'Mit dem Rotorwinkel \u03b8<sub>r</sub>\u202f=\u202f(1\u2212s)\u00b7\u03c9<sub>s</sub>\u00b7t rotiert das xy-System mit dem Rotor. Der Statorstromzeiger rotiert in xy mit der Schlupffrequenz s\u00b7\u03c9<sub>s</sub>.',
    'eq-p-abc-c':
      'Statorstrom i<sub>s</sub> (durchgezogen) und Rotorstrom i<sub>r</sub> (gestrichelt) mit Amplitude 0.8\u202fp.u. und Phasenversatz \u03c6<sub>r</sub>\u202f=\u202f\u2212150\u00b0.',
    'eq-p-clarke-c':
      'Beide Stromzeiger rotieren in \u03b1\u03b2 mit \u03c9<sub>s</sub>\u202f\u2013 der Statorstromzeiger als Kreis, der Rotorstromzeiger versetzt.',
    'eq-p-park-c':
      'Im flussfesten dq-System ist der Statorstromzeiger station\u00e4r. Der Rotorstromzeiger ist ebenfalls konstant (bei station\u00e4rem Betrieb).',
    'eq-p-xy-c':
      'Der Rotorstromzeiger steht in xy nahezu <em>still</em> (rotiert nur mit s\u00b7\u03c9<sub>s</sub>). Der Statorstromzeiger rotiert in xy mit Schlupffrequenz.',
    /* parameter labels */
    'param-slip':      'Schlupf s',
    /* config section */
    'eq-h-config':    'Konfiguration',
    'cfg-label-id':   'd-Strom i<sub>d</sub>',
    'cfg-label-iq':   'q-Strom i<sub>q</sub>',
    'cfg-label-ird':  'd-Rotorstrom i<sub>r,d</sub>',
    'cfg-label-irq':  'q-Rotorstrom i<sub>r,q</sub>',
    /* button states */
    'btn-start-idle':    'Start',
    'btn-start-running': 'Pause',
    'btn-start-paused':  'Weiter',
    /* page title */
    'page-title': 'Raumzeiger-Visualisierung \u2013 Induktionsmaschine',
  },
  en: {
    'app-title':       'Space Vector Visualization',
    'logo-name':       'Institute for Drive Systems and Power Electronics',
    'tab-a':           'Tab A \u2013 Stator Current',
    'tab-c':           'Tab C \u2013 Stator + Rotor',
    'btn-reset':       'Reset',
    /* plot subtitles – Tab A */
    'subtitle-abc-a':  'Three-phase stator currents (time domain)',
    'subtitle-ab-a':   'Stator-fixed coordinate system (Clarke)',
    'subtitle-dq-a':   'Flux-fixed coordinate system (Park)',
    'subtitle-xy-a':   'Rotor-fixed coordinate system',
    /* plot subtitles – Tab C */
    'subtitle-abc-c':  'Stator and rotor currents (time domain)',
    'subtitle-ab-c':   'Stator-fixed coordinate system',
    'subtitle-dq-c':   'Flux-fixed coordinate system',
    'subtitle-xy-c':   'Rotor-fixed coordinate system',
    /* equation headings */
    'eq-h-abc':        'Three-phase Currents (abc)',
    'eq-h-clarke':     'Clarke Transform (abc \u2192 \u03b1\u03b2)',
    'eq-h-park':       'Park Transform (\u03b1\u03b2 \u2192 dq)',
    'eq-h-xy':         'Rotor-fixed System (\u03b1\u03b2 \u2192 xy)',
    'eq-h-params':     'Parameters',
    /* equation paragraphs */
    'eq-p-abc-a':
      'The three stator currents are symmetric sinusoidal signals with a 120\u00b0 phase offset. Together they represent a rotating magnetic flux.',
    'eq-p-clarke-a':
      'Clarke reduces the three phase currents to a space vector in a <em>stator-fixed</em> 2D frame. The vector rotates at \u03c9<sub>s</sub>.',
    'eq-p-park-a':
      'Park rotates the \u03b1\u03b2 frame by the flux angle \u03b8<sub>e</sub>\u202f=\u202f\u03c9<sub>s</sub>\u00b7t. In steady state the stator current vector is <em>stationary</em> in dq.',
    'eq-p-xy-a':
      'Using the rotor angle \u03b8<sub>r</sub>\u202f=\u202f(1\u2212s)\u00b7\u03c9<sub>s</sub>\u00b7t, the xy frame rotates with the rotor. The stator current vector rotates in xy at the slip frequency s\u00b7\u03c9<sub>s</sub>.',
    'eq-p-abc-c':
      'Stator current i<sub>s</sub> (solid) and rotor current i<sub>r</sub> (dashed) with amplitude 0.8\u202fp.u. and phase offset \u03c6<sub>r</sub>\u202f=\u202f\u2212150\u00b0.',
    'eq-p-clarke-c':
      'Both current vectors rotate in \u03b1\u03b2 at \u03c9<sub>s</sub>\u202f\u2013 the stator vector traces a circle, the rotor vector is offset.',
    'eq-p-park-c':
      'In the flux-fixed dq frame the stator current vector is stationary. The rotor current vector is also constant (in steady-state operation).',
    'eq-p-xy-c':
      'The rotor current vector is nearly <em>stationary</em> in xy (rotates only at s\u00b7\u03c9<sub>s</sub>). The stator current vector rotates at the slip frequency.',
    /* parameter labels */
    'param-slip':      'Slip s',
    /* config section */
    'eq-h-config':    'Configuration',
    'cfg-label-id':   'd-axis current i<sub>d</sub>',
    'cfg-label-iq':   'q-axis current i<sub>q</sub>',
    'cfg-label-ird':  'd-axis rotor current i<sub>r,d</sub>',
    'cfg-label-irq':  'q-axis rotor current i<sub>r,q</sub>',
    /* button states */
    'btn-start-idle':    'Start',
    'btn-start-running': 'Pause',
    'btn-start-paused':  'Resume',
    /* page title */
    'page-title': 'Space Vector Visualization \u2013 Induction Machine',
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
    ['eq-abc',      abcTex,    opts],
    ['eq-clarke',   clarkeTex, opts],
    ['eq-park',     parkTex,   opts],
    ['eq-xy',       xyTex,     opts],
    ['eq-abc-c',    abcTex,    opts],
    ['eq-clarke-c', clarkeTex, opts],
    ['eq-park-c',   parkTex,   opts],
    ['eq-xy-c',     xyTex,     opts],
  ];

  for (const [id, tex, o] of targets) {
    const el = document.getElementById(id);
    if (el) katex.render(tex, el, o);
  }
}

/* ============================================================
   Plots initialisieren
   ============================================================ */

const COLORS = {
  /* abc phases (stator) */
  ia: '#f87171', ib: '#34d399', ic: '#60a5fa',
  /* abc rotor — same hues but lighter/washed for dashed */
  ra: '#fca5a5', rb: '#86efac', rc: '#93c5fd',

  /* αβ  – stator: orange / blue;  rotor: cyan / pink (very distinct) */
  s_alpha: '#f59e0b', s_beta:  '#38bdf8',
  r_alpha: '#22d3ee', r_beta:  '#ec4899',

  /* dq  – stator: purple / violet; rotor: yellow / amber */
  s_d: '#a855f7', s_q: '#c4b5fd',
  r_d: '#facc15', r_q: '#fb923c',

  /* xy  – stator: teal / mint;  rotor: rose / magenta */
  s_x: '#14b8a6', s_y: '#6ee7b7',
  r_x: '#f43f5e', r_y: '#e879f9',
};

/* Tab A plots */
const plotsA = {};
/* Tab C plots */
const plotsC = {};

const MAX_VAL = 1.5;  // plot scale – allows user to go up to ±1.5 p.u.

function initPlots() {
  /* ---- Tab A ---- */
  plotsA.abc = Render.initAbcPlot(
    document.getElementById('svg-abc-a'),
    { colors: [COLORS.ia, COLORS.ib, COLORS.ic], maxVal: MAX_VAL, windowT: 12 }
  );
  plotsA.ab = Render.initAlphaBetaUnrollPlot(
    document.getElementById('svg-ab-a'),
    { colorX: COLORS.s_alpha, colorY: COLORS.s_beta, maxVal: MAX_VAL, windowT: 12 }
  );
  plotsA.dq = Render.initDQUnrollPlot(
    document.getElementById('svg-dq-a'),
    { colorX: COLORS.s_d, colorY: COLORS.s_q, maxVal: MAX_VAL, windowT: 12 }
  );
  plotsA.xy = Render.initXYUnrollPlot(
    document.getElementById('svg-xy-a'),
    { colorX: COLORS.s_x, colorY: COLORS.s_y, maxVal: MAX_VAL, windowT: 12 }
  );

  plotsA.parkTrafo = Render.initParkTrafo(
    document.getElementById('svg-park-trafo')
  );
  Render.drawClarkeTrafo(document.getElementById('svg-clarke-trafo'));

  /* ---- Tab C ---- */
  plotsC.abc = Render.initAbcPlot(
    document.getElementById('svg-abc-c'),
    {
      colors:  [COLORS.ia, COLORS.ib, COLORS.ic],
      colors2: [COLORS.ra, COLORS.rb, COLORS.rc],
      maxVal: MAX_VAL, windowT: 12,
    }
  );
  plotsC.ab = Render.initAlphaBetaUnrollPlot(
    document.getElementById('svg-ab-c'),
    {
      colorX:  COLORS.s_alpha, colorY:  COLORS.s_beta,
      color2X: COLORS.r_alpha, color2Y: COLORS.r_beta,
      maxVal: MAX_VAL, windowT: 12,
    }
  );
  plotsC.dq = Render.initDQUnrollPlot(
    document.getElementById('svg-dq-c'),
    {
      colorX:  COLORS.s_d, colorY:  COLORS.s_q,
      color2X: COLORS.r_d, color2Y: COLORS.r_q,
      maxVal: MAX_VAL, windowT: 12,
    }
  );
  plotsC.xy = Render.initXYUnrollPlot(
    document.getElementById('svg-xy-c'),
    {
      colorX:  COLORS.s_x, colorY:  COLORS.s_y,
      color2X: COLORS.r_x, color2Y: COLORS.r_y,
      maxVal: MAX_VAL, windowT: 12,
    }
  );

  plotsC.parkTrafo = Render.initParkTrafo(
    document.getElementById('svg-park-trafo-c')
  );
  Render.drawClarkeTrafo(document.getElementById('svg-clarke-trafo-c'));
}

/* ============================================================
   Animations-State
   ============================================================ */

const state = {
  running: false,
  t: 0,              // simulierte Zeit in s
  lastRaf: null,     // letzter performance.now()-Wert für dt
  rafId: null,
  activeTab: 'a',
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
  const tabC = state.activeTab === 'c';

  /* Physik */
  const s = Physics.computeState(t, tabC);

  /* Zeitzähler */
  document.getElementById('time-display').textContent = t.toFixed(1) + ' s';

  /* Diagramme updaten */
  const plots = tabC ? plotsC : plotsA;

  plots.abc.update(t, s.stator.abc, tabC ? s.rotor.abc : null);

  plots.ab.update(
    t,
    s.stator.ab.alpha, s.stator.ab.beta,
    tabC ? s.rotor.ab.alpha : null,
    tabC ? s.rotor.ab.beta  : null
  );
  plots.dq.update(
    t,
    s.stator.dq.d, s.stator.dq.q,
    tabC ? s.rotor.dq.d : null,
    tabC ? s.rotor.dq.q : null
  );
  plots.xy.update(
    t,
    s.stator.xy.d, s.stator.xy.q,
    tabC ? s.rotor.xy.d : null,
    tabC ? s.rotor.xy.q : null
  );

  /* Park-Trafo-Diagramm animieren */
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
  document.getElementById('time-display').textContent = '0.0 s';
  syncStartButton();

  // Reset all plots in both tabs
  for (const p of Object.values(plotsA)) p.reset && p.reset();
  for (const p of Object.values(plotsC)) p.reset && p.reset();
}

/* ============================================================
   Tab-Logik
   ============================================================ */

function switchTab(tab) {
  state.activeTab = tab;

  // Update tab buttons
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.tab === tab);
    btn.setAttribute('aria-selected', btn.dataset.tab === tab ? 'true' : 'false');
  });

  // Show/hide panels
  document.querySelectorAll('.tab-panel').forEach(panel => {
    panel.classList.toggle('active', panel.id === `tab-${tab}`);
  });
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

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

/* ============================================================
   Config inputs
   ============================================================ */

/**
 * Sync all config UI elements from Physics.CONFIG and recompute
 * the derived labels (|i_s|, φ_s, |i_r|, φ_r).
 * Does NOT reset time or history – live step change is intentional.
 */
function syncConfigUI() {
  const C = Physics.CONFIG;
  const clamp = (v) => Math.max(-1.5, Math.min(1.5, v));

  /* Stator sliders (both tabs share the same CONFIG values) */
  const idVal = clamp(C.i_d);
  const iqVal = clamp(C.i_q);
  ['a', 'c'].forEach(tab => {
    const idEl  = document.getElementById(`cfg-id-${tab}`);
    const idNum = document.getElementById(`cfg-id-${tab}-num`);
    const iqEl  = document.getElementById(`cfg-iq-${tab}`);
    const iqNum = document.getElementById(`cfg-iq-${tab}-num`);
    if (!idEl) return;   // elements not present in this build
    idEl.value  = idVal;
    idNum.value = idVal.toFixed(2);
    iqEl.value  = iqVal;
    iqNum.value = iqVal.toFixed(2);

    const magS = Math.sqrt(idVal * idVal + iqVal * iqVal);
    const phiS = Math.atan2(iqVal, idVal) * 180 / Math.PI;
    const magEl = document.getElementById(`cfg-mag-s-${tab}`);
    const phiEl = document.getElementById(`cfg-phi-s-${tab}`);
    if (magEl) magEl.textContent = magS.toFixed(3);
    if (phiEl) phiEl.textContent = phiS.toFixed(1) + '\u00b0';
  });

  /* Rotor sliders (Tab C only) */
  const irdVal = clamp(C.i_rd);
  const irqVal = clamp(C.i_rq);
  const irdEl  = document.getElementById('cfg-ird-c');
  const irdNum = document.getElementById('cfg-ird-c-num');
  const irqEl  = document.getElementById('cfg-irq-c');
  const irqNum = document.getElementById('cfg-irq-c-num');
  if (irdEl) {
    irdEl.value  = irdVal;
    irdNum.value = irdVal.toFixed(2);
    irqEl.value  = irqVal;
    irqNum.value = irqVal.toFixed(2);

    const magR = Math.sqrt(irdVal * irdVal + irqVal * irqVal);
    const phiR = Math.atan2(irqVal, irdVal) * 180 / Math.PI;
    const magREl = document.getElementById('cfg-mag-r-c');
    const phiREl = document.getElementById('cfg-phi-r-c');
    if (magREl) magREl.textContent = magR.toFixed(3);
    if (phiREl) phiREl.textContent = phiR.toFixed(1) + '\u00b0';
  }
}

/**
 * Called whenever a config input changes.
 * Updates Physics.CONFIG and redraws the current frame when paused.
 */
function onConfigChange() {
  syncConfigUI();

  if (!state.running) {
    /* Redraw the current frozen frame with new values */
    const t = state.t || 0.0001;
    for (const tabC of [false, true]) {
      const s = Physics.computeState(t, tabC);
      const plots = tabC ? plotsC : plotsA;

      plots.abc.update(t, s.stator.abc, tabC ? s.rotor.abc : null);
      plots.ab.update(
        t,
        s.stator.ab.alpha, s.stator.ab.beta,
        tabC ? s.rotor.ab.alpha : null,
        tabC ? s.rotor.ab.beta  : null
      );
      plots.dq.update(
        t,
        s.stator.dq.d, s.stator.dq.q,
        tabC ? s.rotor.dq.d : null,
        tabC ? s.rotor.dq.q : null
      );
      plots.xy.update(
        t,
        s.stator.xy.d, s.stator.xy.q,
        tabC ? s.rotor.xy.d : null,
        tabC ? s.rotor.xy.q : null
      );
      plots.parkTrafo.update(s.theta_e, s.stator.ab.alpha, s.stator.ab.beta);
    }
  }
}

/* Helper: bind a slider + number input pair to a CONFIG key */
function bindConfigPair(sliderId, numId, configKey) {
  const slider = document.getElementById(sliderId);
  const num    = document.getElementById(numId);
  if (!slider || !num) return;   // elements not present – skip gracefully

  function applyValue(raw) {
    const v = parseFloat(raw);
    if (isNaN(v)) return;
    const clamped = Math.max(-1.5, Math.min(1.5, v));
    Physics.CONFIG[configKey] = clamped;
    onConfigChange();
  }

  slider.addEventListener('input', () => applyValue(slider.value));
  num.addEventListener('change',   () => applyValue(num.value));
  num.addEventListener('input',    () => applyValue(num.value));
}

/* Bind all config pairs */
bindConfigPair('cfg-id-a',   'cfg-id-a-num',   'i_d');
bindConfigPair('cfg-iq-a',   'cfg-iq-a-num',   'i_q');
bindConfigPair('cfg-id-c',   'cfg-id-c-num',   'i_d');
bindConfigPair('cfg-iq-c',   'cfg-iq-c-num',   'i_q');
bindConfigPair('cfg-ird-c',  'cfg-ird-c-num',  'i_rd');
bindConfigPair('cfg-irq-c',  'cfg-irq-c-num',  'i_rq');

/* ============================================================
   Init
   ============================================================ */

renderEquations();
initPlots();
syncConfigUI();    // populate derived labels on first load

// Draw initial t=0 frame so diagrams aren't blank
(function drawInitialFrame() {
  const t0 = 0.0001; // tiny offset to avoid zero-length arrows

  for (const tabC of [false, true]) {
    const s = Physics.computeState(t0, tabC);
    const plots = tabC ? plotsC : plotsA;

    plots.abc.update(t0, s.stator.abc, tabC ? s.rotor.abc : null);
    plots.ab.update(
      t0,
      s.stator.ab.alpha, s.stator.ab.beta,
      tabC ? s.rotor.ab.alpha : null,
      tabC ? s.rotor.ab.beta  : null
    );
    plots.dq.update(
      t0,
      s.stator.dq.d, s.stator.dq.q,
      tabC ? s.rotor.dq.d : null,
      tabC ? s.rotor.dq.q : null
    );
    plots.xy.update(
      t0,
      s.stator.xy.d, s.stator.xy.q,
      tabC ? s.rotor.xy.d : null,
      tabC ? s.rotor.xy.q : null
    );
    plots.parkTrafo.update(s.theta_e, s.stator.ab.alpha, s.stator.ab.beta);
  }
})();
