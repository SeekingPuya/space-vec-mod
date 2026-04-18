/* ============================================================
   app.js – Animationsschleife, Tabs, Start/Pause, KaTeX-Gleichungen
   ============================================================ */

'use strict';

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
  ia: '#e74c3c', ib: '#2ecc71', ic: '#3498db',
  ab: '#e67e22',
  dq: '#9b59b6',
  xy: '#1abc9c',
  r_ab: '#8e44ad',
  r_dq: '#f39c12',
  r_xy: '#e74c3c',
};

/* Tab A plots */
const plotsA = {};
/* Tab C plots */
const plotsC = {};

function initPlots() {
  /* ---- Tab A ---- */
  plotsA.abc = Render.initAbcPlot(
    document.getElementById('svg-abc-a'),
    { colors: [COLORS.ia, COLORS.ib, COLORS.ic], maxVal: 1.0, windowT: 12 }
  );
  plotsA.ab = Render.initAlphaBetaUnrollPlot(
    document.getElementById('svg-ab-a'),
    { colorAlpha: COLORS.ab, colorBeta: COLORS.ic, maxVal: 1.0, windowT: 12 }
  );
  plotsA.dq = Render.initDQUnrollPlot(
    document.getElementById('svg-dq-a'),
    { colorX: COLORS.dq, colorY: '#a78bfa', maxVal: 1.0, windowT: 12 }
  );
  plotsA.xy = Render.initXYUnrollPlot(
    document.getElementById('svg-xy-a'),
    { colorX: COLORS.xy, colorY: '#34d399', maxVal: 1.0, windowT: 12 }
  );

  /* Park trafo diagram Tab A */
  plotsA.parkTrafo = Render.initParkTrafo(
    document.getElementById('svg-park-trafo')
  );
  Render.drawClarkeTrafo(document.getElementById('svg-clarke-trafo'));

  /* ---- Tab C ---- */
  plotsC.abc = Render.initAbcPlot(
    document.getElementById('svg-abc-c'),
    {
      colors:  [COLORS.ia, COLORS.ib, COLORS.ic],
      colors2: [COLORS.ia, COLORS.ib, COLORS.ic],
      maxVal: 1.0, windowT: 12,
    }
  );
  plotsC.ab = Render.initAlphaBetaUnrollPlot(
    document.getElementById('svg-ab-c'),
    {
      colorAlpha: COLORS.ab,    colorBeta: COLORS.ic,
      color2Alpha: COLORS.r_dq, color2Beta: COLORS.r_ab,
      maxVal: 1.0, windowT: 12,
    }
  );
  plotsC.dq = Render.initDQUnrollPlot(
    document.getElementById('svg-dq-c'),
    { colorX: COLORS.dq, colorY: '#a78bfa', color2X: COLORS.r_dq, color2Y: '#fbbf24', maxVal: 1.0, windowT: 12 }
  );
  plotsC.xy = Render.initXYUnrollPlot(
    document.getElementById('svg-xy-c'),
    { colorX: COLORS.xy, colorY: '#34d399', color2X: COLORS.r_xy, color2Y: '#fb7185', maxVal: 1.0, windowT: 12 }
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
  document.getElementById('btn-start').textContent = 'Pause';
  document.getElementById('btn-start').classList.add('running');
  state.rafId = requestAnimationFrame(step);
}

function pauseAnimation() {
  state.running = false;
  if (state.rafId) { cancelAnimationFrame(state.rafId); state.rafId = null; }
  document.getElementById('btn-start').textContent = 'Weiter';
  document.getElementById('btn-start').classList.remove('running');
}

function resetAnimation() {
  pauseAnimation();
  state.t = 0;
  document.getElementById('time-display').textContent = '0.0 s';
  document.getElementById('btn-start').textContent = 'Start';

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

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => switchTab(btn.dataset.tab));
});

/* ============================================================
   Init
   ============================================================ */

renderEquations();
initPlots();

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
