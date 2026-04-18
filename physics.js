/* ============================================================
   physics.js – Berechnungen für Induktionsmaschinen-Ströme
   ============================================================ */

'use strict';

const Physics = (() => {

  /* ---- Default Parameter ---- */
  const PARAMS = {
    f_s:    0.2,               // Statorfrequenz in Hz (langsam für gute Sichtbarkeit)
    omega_s: 2 * Math.PI * 0.2, // Statorkreisfrequenz in rad/s
    slip:   0.1,               // Schlupf s
    I_s:    1.0,               // Statorstromamplitude (p.u.)
    I_r:    0.8,               // Rotorstromamplitude (p.u.)
    phi_r: -150 * Math.PI / 180, // Rotorstrom-Phasenversatz in rad
  };

  /**
   * Erzeugt die drei symmetrischen Phasenströme
   * i_a, i_b, i_c = I·cos(ω·t + φ + k·2π/3)
   *
   * @param {number} t       – Zeit in Sekunden
   * @param {number} I       – Amplitude
   * @param {number} omega   – Kreisfrequenz rad/s
   * @param {number} phi     – Phasenversatz rad (default 0)
   * @returns {{ a, b, c }}
   */
  function abc(t, I, omega, phi = 0) {
    const th = omega * t + phi;
    return {
      a:  I * Math.cos(th),
      b:  I * Math.cos(th - 2 * Math.PI / 3),
      c:  I * Math.cos(th + 2 * Math.PI / 3),
    };
  }

  /**
   * Clarke-Transformation (amplitudeninvariant, 2/3-Skalierung)
   *
   *  [α]   2/3 · [1   -1/2   -1/2 ] [a]
   *  [β] =       [0  √3/2  -√3/2  ] [b]
   *                                   [c]
   *
   * @param {{ a, b, c }} i3 – Dreiphasige Ströme
   * @returns {{ alpha, beta }}
   */
  function clarke({ a, b, c }) {
    return {
      alpha: (2 / 3) * (a - 0.5 * b - 0.5 * c),
      beta:  (2 / 3) * (Math.sqrt(3) / 2) * (b - c),
    };
  }

  /**
   * Park-Transformation (αβ → dq)
   *
   *  [d]   [ cos θ   sin θ] [α]
   *  [q] = [-sin θ   cos θ] [β]
   *
   * @param {{ alpha, beta }} iab – αβ-Komponenten
   * @param {number} theta        – Rotationswinkel (θ_e für dq, θ_r für xy) in rad
   * @returns {{ d, q }}  (oder { x, y } – selbe Struktur)
   */
  function park({ alpha, beta }, theta) {
    const c = Math.cos(theta);
    const s = Math.sin(theta);
    return {
      d:  alpha * c + beta * s,
      q: -alpha * s + beta * c,
    };
  }

  /**
   * Berechnet alle Zustandsgrößen für einen Zeitpunkt t.
   *
   * Tab A: nur Statorstrom
   * Tab C: Stator- und Rotorstrom
   *
   * @param {number} t   – Simulationszeit in s
   * @param {boolean} tabC – true für Tab C (mit Rotorstrom)
   * @returns {object}   – vollständiger Zustand
   */
  function computeState(t, tabC = false) {
    const { omega_s, slip, I_s, I_r, phi_r } = PARAMS;

    const theta_e = omega_s * t;                       // Flusswinkel (dq)
    const theta_r = (1 - slip) * omega_s * t;          // Rotorwinkel (xy)
    const omega_r = (1 - slip) * omega_s;              // Rotorkreisfrequenz

    /* -- Statorstrom -- */
    const i_s_abc = abc(t, I_s, omega_s, 0);
    const i_s_ab  = clarke(i_s_abc);
    const i_s_dq  = park(i_s_ab, theta_e);
    const i_s_xy  = park(i_s_ab, theta_r);

    const state = {
      t,
      theta_e,
      theta_r,
      omega_s,
      omega_r,
      slip,
      stator: {
        abc: i_s_abc,
        ab:  i_s_ab,
        dq:  i_s_dq,
        xy:  i_s_xy,
      },
    };

    /* -- Rotorstrom (Tab C) -- */
    if (tabC) {
      const i_r_abc = abc(t, I_r, omega_s, phi_r);
      const i_r_ab  = clarke(i_r_abc);
      const i_r_dq  = park(i_r_ab, theta_e);
      const i_r_xy  = park(i_r_ab, theta_r);

      state.rotor = {
        abc: i_r_abc,
        ab:  i_r_ab,
        dq:  i_r_dq,
        xy:  i_r_xy,
      };
    }

    return state;
  }

  return { PARAMS, abc, clarke, park, computeState };

})();
