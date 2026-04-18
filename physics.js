/* ============================================================
   physics.js – Berechnungen für Induktionsmaschinen-Ströme
   ============================================================ */

'use strict';

const Physics = (() => {

  /* ---- Fixed machine parameters ---- */
  const PARAMS = {
    f_s:     0.2,                    // Statorfrequenz in Hz
    omega_s: 2 * Math.PI * 0.2,     // Statorkreisfrequenz rad/s
  };

  /* ---- Mutable config: dq-Sollwerte --------------------------------
     These are the DC (steady-state) current components in the
     flux-fixed (dq) frame.  All upstream/downstream representations
     are derived via the inverse transforms below.
  ------------------------------------------------------------------- */
  const DEFAULT_CONFIG = Object.freeze({
    i_d:   1.0,   // stator d-axis current (p.u.)
    i_q:   0.0,   // stator q-axis current (p.u.)
    slip:  0.1,   // Schlupf s (0 … 1), beeinflusst θ_r, ω_r und xy-Darstellung
  });

  const CONFIG = { ...DEFAULT_CONFIG };

  /* ============================================================
     Forward transforms
  ============================================================ */

  /**
   * Clarke-Transformation (amplitudeninvariant)
   *   [α]   2/3 · [1   -1/2   -1/2] [a]
   *   [β] =       [0   √3/2  -√3/2] [b]
   *                                   [c]
   */
  function clarke({ a, b, c }) {
    return {
      alpha: (2 / 3) * (a - 0.5 * b - 0.5 * c),
      beta:  (2 / 3) * (Math.sqrt(3) / 2) * (b - c),
    };
  }

  /**
   * Park-Transformation (αβ → dq)
   *   [d]   [ cos θ   sin θ] [α]
   *   [q] = [-sin θ   cos θ] [β]
   */
  function park({ alpha, beta }, theta) {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    return {
      d:  alpha * c + beta * s,
      q: -alpha * s + beta * c,
    };
  }

  /* ============================================================
     Inverse transforms (dq → αβ → abc)
  ============================================================ */

  /**
   * Inverse Park-Transformation (dq → αβ)
   *   [α]   [cos θ  -sin θ] [d]
   *   [β] = [sin θ   cos θ] [q]
   */
  function inversePark({ d, q }, theta) {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    return {
      alpha: d * c - q * s,
      beta:  d * s + q * c,
    };
  }

  /**
   * Inverse Clarke-Transformation (αβ → abc, amplitudeninvariant)
   *   [a]   [1       0    ] [α]
   *   [b] = [-1/2   √3/2  ] [β]
   *   [c]   [-1/2  -√3/2  ]
   */
  function inverseClarke({ alpha, beta }) {
    const s3h = Math.sqrt(3) / 2;
    return {
      a:  alpha,
      b: -0.5 * alpha + s3h * beta,
      c: -0.5 * alpha - s3h * beta,
    };
  }

  /* ============================================================
     State computation
  ============================================================ */

  /**
   * Berechnet alle Zustandsgrößen für einen Zeitpunkt t.
   * Alles wird aus den konfigurierten dq-Werten (CONFIG) abgeleitet.
   *
   * @param {number} t – Simulationszeit in s
   * @returns {object} vollständiger Zustand (Stator)
   */
  function computeState(t) {
    const { omega_s } = PARAMS;
    const { i_d, i_q } = CONFIG;
    const slip = Math.max(0, Math.min(1, CONFIG.slip));

    const theta_e = omega_s * t;                // flux angle (dq frame)
    const theta_r = (1 - slip) * omega_s * t;   // rotor angle (xy frame)
    const omega_r = (1 - slip) * omega_s;

    /* -- Statorstrom: dq (constant) → αβ (rotating) → abc (sinusoidal) -- */
    const i_s_dq  = { d: i_d, q: i_q };
    const i_s_ab  = inversePark(i_s_dq, theta_e);
    const i_s_abc = inverseClarke(i_s_ab);
    const i_s_xy  = park(i_s_ab, theta_r);

    return {
      t, theta_e, theta_r, omega_s, omega_r, slip,
      stator: {
        abc: i_s_abc,
        ab:  i_s_ab,
        dq:  i_s_dq,
        xy:  i_s_xy,
      },
    };
  }

  return {
    PARAMS, CONFIG, DEFAULT_CONFIG, clarke, park, inversePark, inverseClarke, computeState,
  };

})();
