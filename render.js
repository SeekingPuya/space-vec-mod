/* ============================================================
   render.js – SVG-Zeichenroutinen für alle Diagramme
   ============================================================ */

'use strict';

const Render = (() => {

  const SVG_NS = 'http://www.w3.org/2000/svg';

  /** Sichtbare Zahlen: DE → Komma, EN → Punkt (SVG-Geometrie weiter mit Punkt). */
  function fmtLocaleNum(n, fractionDigits) {
    const lang = document.documentElement.getAttribute('lang') || 'de';
    if (lang === 'de') {
      return new Intl.NumberFormat('de-DE', {
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
      }).format(n);
    }
    return n.toFixed(fractionDigits);
  }

  /** Hinweis unter dem Zeitspur-Panel (Sprache über <html lang>). */
  function traceTimeAxisHint() {
    const lang = document.documentElement.getAttribute('lang') || 'de';
    return lang === 'de' ? 'Zeit \u2192' : 'Time \u2192';
  }

  /** SVG-Text: kursives I + tiefgestellter Index (ohne HTML) */
  function appendISub(textEl, subChar, after = '') {
    const ti = el('tspan', {
      'font-style': 'italic',
      'font-family': "'Segoe UI',system-ui,sans-serif",
    });
    ti.textContent = 'I';
    const ts = el('tspan', { 'baseline-shift': 'sub', 'font-size': '0.72em' });
    ts.textContent = subChar;
    textEl.appendChild(ti);
    textEl.appendChild(ts);
    if (after) {
      const ta = el('tspan');
      ta.textContent = after;
      textEl.appendChild(ta);
    }
  }

  /* ============================================================
     Hilfsfunktionen
     ============================================================ */

  function el(tag, attrs = {}) {
    const e = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    return e;
  }

  function setAttrs(e, attrs) {
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  }

  /** Mappe physikalischen Wert → SVG-Pixel im Vektorplot */
  function mapV(val, scale, center) { return center + val * scale; }

  /* ============================================================
     VEKTOR-PLOT  (αβ, dq, xy)
     ============================================================ */

  /**
   * Initialisiert ein 2D-Raumzeiger-Diagramm in einem SVG-Element.
   * Erzeugt statische Achsen, Kreisführung und dynamische Elemente.
   *
   * @param {SVGElement} svgEl   – Ziel-SVG (viewBox 0 0 300 300)
   * @param {object} opts
   *   .xLabel {string}   – Beschriftung x-Achse
   *   .yLabel {string}   – Beschriftung y-Achse
   *   .color  {string}   – Hauptfarbe des Zeigers
   *   .color2 {string}   – Farbe 2. Zeiger (optional, Tab C)
   *   .maxVal {number}   – physikalischer Maximalwert (Achsenlänge)
   * @returns {object} handle mit update(x1,y1, x2,y2) Funktion
   */
  function initVectorPlot(svgEl, opts = {}) {
    const W = 300, H = 300;
    const cx = W / 2, cy = H / 2;
    const PAD = 30;
    const maxVal = opts.maxVal ?? 1.0;
    /* Komponenten bis ±maxVal: Ecke liegt bei ||(x,y)|| = maxVal·√2 */
    const scale = (W / 2 - PAD) / (maxVal * Math.SQRT2);
    const xLbl = opts.xLabel ?? 'x';
    const yLbl = opts.yLabel ?? 'y';
    const color1 = opts.color  ?? '#e67e22';
    const color2 = opts.color2 ?? '#7c3aed';

    const localeTickEls = [];

    svgEl.innerHTML = '';

    /* Grid circles */
    for (const r of [0.33, 0.67, 1.0]) {
      svgEl.appendChild(el('circle', {
        cx, cy, r: r * scale * maxVal,
        fill: 'none', stroke: '#dce8f5', 'stroke-width': '0.8',
      }));
    }

    /* Axes */
    svgEl.appendChild(el('line', {
      x1: PAD, y1: cy, x2: W - PAD, y2: cy,
      stroke: '#a8c2d8', 'stroke-width': '1',
    }));
    svgEl.appendChild(el('line', {
      x1: cx, y1: PAD, x2: cx, y2: H - PAD,
      stroke: '#a8c2d8', 'stroke-width': '1',
    }));

    /* Axis labels (von Tick-Werten weg versetzt) */
    svgEl.appendChild(el('text', {
      x: W - PAD + 2, y: cy + 16,
      fill: '#5a7090', 'font-size': '11', 'font-family': 'Segoe UI,sans-serif',
      'text-anchor': 'start',
    })).textContent = xLbl;

    svgEl.appendChild(el('text', {
      x: cx + 18, y: PAD + 2,
      fill: '#5a7090', 'font-size': '11', 'font-family': 'Segoe UI,sans-serif',
      'text-anchor': 'start',
    })).textContent = yLbl;

    /* Axis tick values (+max am positiven x-Ende unterhalb der Achse) */
    const vTickH = el('text', {
      x: cx + scale * maxVal, y: cy + 14,
      fill: '#5a7090', 'font-size': '10', 'font-family': 'Segoe UI,sans-serif',
      'text-anchor': 'middle',
    });
    vTickH.textContent = fmtLocaleNum(maxVal, 1);
    svgEl.appendChild(vTickH);
    localeTickEls.push({ n: maxVal, el: vTickH });

    const vTickV = el('text', {
      x: cx - 12, y: cy - scale * maxVal + 4,
      fill: '#5a7090', 'font-size': '10', 'font-family': 'Segoe UI,sans-serif',
      'text-anchor': 'end',
    });
    vTickV.textContent = fmtLocaleNum(maxVal, 1);
    svgEl.appendChild(vTickV);
    localeTickEls.push({ n: maxVal, el: vTickV });

    /* ---- Trail polylines ---- */
    const TRAIL_MAX = 600; // Punkte gespeichert

    const trail1 = el('polyline', {
      class: 'trail', fill: 'none',
      stroke: color1, 'stroke-width': '1.5', opacity: '0.5',
    });
    svgEl.appendChild(trail1);

    const trail2 = el('polyline', {
      class: 'trail', fill: 'none',
      stroke: color2, 'stroke-width': '1.5', opacity: '0.5',
      'stroke-dasharray': '5 3',
    });
    svgEl.appendChild(trail2);

    /* ---- Arrow defs (marker) ---- */
    const defs = el('defs');
    const marker1 = el('marker', {
      id: `ah-${svgEl.id}-1`, markerWidth: '8', markerHeight: '8',
      refX: '6', refY: '3', orient: 'auto',
    });
    marker1.appendChild(el('path', { d: 'M0,0 L0,6 L8,3 z', fill: color1 }));
    defs.appendChild(marker1);

    const marker2 = el('marker', {
      id: `ah-${svgEl.id}-2`, markerWidth: '8', markerHeight: '8',
      refX: '6', refY: '3', orient: 'auto',
    });
    marker2.appendChild(el('path', { d: 'M0,0 L0,6 L8,3 z', fill: color2 }));
    defs.appendChild(marker2);

    svgEl.insertBefore(defs, svgEl.firstChild);

    /* ---- Arrow lines ---- */
    const arrow1 = el('line', {
      x1: cx, y1: cy, x2: cx, y2: cy,
      stroke: color1, 'stroke-width': '2.5',
      'marker-end': `url(#ah-${svgEl.id}-1)`,
    });
    svgEl.appendChild(arrow1);

    const arrow2 = el('line', {
      x1: cx, y1: cy, x2: cx, y2: cy,
      stroke: color2, 'stroke-width': '2',
      'stroke-dasharray': '6 3',
      'marker-end': `url(#ah-${svgEl.id}-2)`,
    });
    svgEl.appendChild(arrow2);

    /* ---- Tip dots ---- */
    const dot1 = el('circle', { cx, cy, r: 3.5, fill: color1 });
    const dot2 = el('circle', { cx, cy, r: 3, fill: color2 });
    svgEl.appendChild(dot1);
    svgEl.appendChild(dot2);

    /* ---- Angle arc (small, at center) ---- */
    const ARC_R = 18;
    const angleArc = el('path', {
      fill: 'none', stroke: '#c07900', 'stroke-width': '1.2', opacity: '0.7',
    });
    svgEl.appendChild(angleArc);

    /* ---- Magnitude text ---- */
    const magText = el('text', {
      x: W - PAD - 2, y: PAD + 12,
      fill: '#5a7090', 'font-size': '9', 'text-anchor': 'end',
      'font-family': 'Segoe UI,sans-serif',
    });
    svgEl.appendChild(magText);

    /* ---- State ---- */
    let pts1 = [];
    let pts2 = [];

    function toSVG(x, y) {
      return [mapV(x, scale, cx), mapV(-y, scale, cy)]; // SVG y-Achse invertiert
    }

    function polyStr(pts) {
      return pts.map(p => p.join(',')).join(' ');
    }

    /**
     * Update-Funktion für jeden Frame.
     * @param {number} x1, y1  – Statorstrom (physikalisch)
     * @param {number|null} x2, y2 – Rotorstrom (null wenn nicht vorhanden)
     */
    function update(x1, y1, x2 = null, y2 = null) {
      const [sx1, sy1] = toSVG(x1, y1);
      setAttrs(arrow1, { x2: sx1, y2: sy1 });
      setAttrs(dot1,   { cx: sx1, cy: sy1 });

      pts1.push([sx1, sy1]);
      if (pts1.length > TRAIL_MAX) pts1.shift();

      trail1.setAttribute('points', polyStr(pts1));

      if (x2 !== null) {
        const [sx2, sy2] = toSVG(x2, y2);
        setAttrs(arrow2, { x2: sx2, y2: sy2, display: '' });
        setAttrs(dot2,   { cx: sx2, cy: sy2, display: '' });
        pts2.push([sx2, sy2]);
        if (pts2.length > TRAIL_MAX) pts2.shift();
        trail2.setAttribute('points', polyStr(pts2));
      } else {
        setAttrs(arrow2, { display: 'none' });
        setAttrs(dot2,   { display: 'none' });
        trail2.setAttribute('points', '');
      }

      /* Angle arc */
      const angle = Math.atan2(y1, x1);
      const normAngle = angle < 0 ? angle + 2 * Math.PI : angle;
      if (Math.abs(x1) > 0.01 || Math.abs(y1) > 0.01) {
        const large = normAngle > Math.PI ? 1 : 0;
        const aex = cx + ARC_R * Math.cos(-normAngle);
        const aey = cy + ARC_R * Math.sin(-normAngle);
        angleArc.setAttribute('d',
          `M ${cx + ARC_R} ${cy} A ${ARC_R} ${ARC_R} 0 ${large} 0 ${aex.toFixed(1)} ${aey.toFixed(1)}`);
      }

      /* Magnitude text (bewusst leer – keine Betragsanzeige im Kreisdiagramm) */
      magText.textContent = '';
    }

    function reset() {
      pts1 = []; pts2 = [];
      trail1.setAttribute('points', '');
      trail2.setAttribute('points', '');
      setAttrs(arrow1, { x2: cx, y2: cy });
      setAttrs(arrow2, { x2: cx, y2: cy });
      setAttrs(dot1, { cx, cy });
      setAttrs(dot2, { cx, cy });
      angleArc.setAttribute('d', '');
      magText.textContent = '';
    }

    function refreshLocale() {
      for (const { n, el } of localeTickEls) {
        el.textContent = fmtLocaleNum(n, 1);
      }
    }

    return { update, reset, refreshLocale };
  }

  /* ============================================================
     GENERIC PHASOR UNROLL PLOT
     Left: phasor circle (rotating vector + trail + projections)
     Right: scrolling x(t) and y(t) sine traces with connector lines
     ViewBox: 0 0 600 300

     opts:
       .xLabel  {string}  – horizontal axis name in circle (e.g. 'α', 'd', 'x')
       .yLabel  {string}  – vertical axis name in circle   (e.g. 'β', 'q', 'y')
       .colorX  {string}  – color for x/horizontal component
       .colorY  {string}  – color for y/vertical component
       .color2X {string}  – rotor x color (Tab C)
       .color2Y {string}  – rotor y color (Tab C)
       .maxVal  {number}
       .windowT {number}
     update(t, x1, y1, x2?, y2?)
     ============================================================ */

  function initPhasorUnrollPlot(svgEl, opts = {}) {
    const W = 1000, H = 300;

    /* ---- Layout ---- */
    const CIRCLE_W = 300;            // width of left phasor panel (square)
    const TRACE_X0 = CIRCLE_W + 4;  // x start of right trace panel
    const TRACE_W  = W - TRACE_X0;  // width of right trace panel = 696
    const PAD_CIRCLE = 30;
    const cx = CIRCLE_W / 2;
    const cy = H / 2;

    const PAD_TT = 26, PAD_BT = 28, PAD_LT = 14, PAD_RT = 16;
    const TW = TRACE_W - PAD_LT - PAD_RT;
    const TH = H - PAD_TT - PAD_BT;
    const tcy = PAD_TT + TH / 2;    // y center of trace area

    const maxVal  = opts.maxVal  ?? 1.0;
    const windowT = opts.windowT ?? 10;
    const cAlpha  = opts.colorX  ?? opts.colorAlpha  ?? '#f59e0b';
    const cBeta   = opts.colorY  ?? opts.colorBeta   ?? '#38bdf8';
    const c2Alpha = opts.color2X ?? opts.color2Alpha ?? '#22d3ee';
    const c2Beta  = opts.color2Y ?? opts.color2Beta  ?? '#ec4899';
    const xLbl    = opts.xLabel  ?? 'α';
    const yLbl    = opts.yLabel  ?? 'β';

    const circleR = (CIRCLE_W / 2 - PAD_CIRCLE);
    /* |α| und |β| ≤ maxVal ⇒ ||(α,β)|| ≤ maxVal·√2 */
    const circleScale = circleR / (maxVal * Math.SQRT2);

    /** Numerische Tick-Beschriftungen (Komma/Punkt bei Sprachwechsel) */
    const localeTickEls = [];

    svgEl.innerHTML = '';

    /* ================================================================
       DEFS: clip paths + arrow markers
       ================================================================ */
    const defs = el('defs');

    /* Clip: circle panel */
    const cpCircle = el('clipPath', { id: `cpC-${svgEl.id}` });
    cpCircle.appendChild(el('rect', { x: 0, y: 0, width: CIRCLE_W, height: H }));
    defs.appendChild(cpCircle);

    /* Clip: trace panel */
    const cpTrace = el('clipPath', { id: `cpT-${svgEl.id}` });
    cpTrace.appendChild(el('rect', {
      x: TRACE_X0 + PAD_LT, y: PAD_TT,
      width: TW, height: TH,
    }));
    defs.appendChild(cpTrace);

    /* Arrow markers for phasor */
    function makeMarker(id, color) {
      const m = el('marker', {
        id, markerWidth: '8', markerHeight: '8',
        refX: '6', refY: '3', orient: 'auto',
      });
      m.appendChild(el('path', { d: 'M0,0 L0,6 L8,3 z', fill: color }));
      defs.appendChild(m);
    }
    makeMarker(`mA1-${svgEl.id}`, cAlpha);
    makeMarker(`mA2-${svgEl.id}`, c2Alpha);

    svgEl.appendChild(defs);

    /* ================================================================
       DIVIDER line between circle and trace panels
       ================================================================ */
    svgEl.appendChild(el('line', {
      x1: CIRCLE_W + 1, y1: 0, x2: CIRCLE_W + 1, y2: H,
      stroke: '#c8d8ec', 'stroke-width': '1.2',
    }));

    /* ================================================================
       PHASOR CIRCLE (left panel)
       ================================================================ */

    /* Background */
    svgEl.appendChild(el('rect', {
      x: 0, y: 0, width: CIRCLE_W, height: H,
      fill: '#f4f8fd', rx: '0',
    }));

    /* Grid circles – brighter for dark-mode readability */
    for (const r of [0.33, 0.67, 1.0]) {
      svgEl.appendChild(el('circle', {
        cx, cy, r: r * circleR,
        fill: 'none', stroke: '#d0dde8', 'stroke-width': r === 1.0 ? '1.2' : '0.8',
        'stroke-dasharray': r === 1.0 ? '' : '2 4',
      }));
    }

    /* Axes in circle */
    svgEl.appendChild(el('line', {
      x1: PAD_CIRCLE - 4, y1: cy, x2: CIRCLE_W - PAD_CIRCLE + 4, y2: cy,
      stroke: '#a0b8d0', 'stroke-width': '1.2',
    }));
    svgEl.appendChild(el('line', {
      x1: cx, y1: PAD_CIRCLE - 4, x2: cx, y2: H - PAD_CIRCLE + 4,
      stroke: '#a0b8d0', 'stroke-width': '1.2',
    }));

    /* Achsenbeschriftungen (nicht auf Tick-Zahlen legen) */
    svgEl.appendChild(el('text', {
      x: CIRCLE_W - PAD_CIRCLE + 2, y: cy + 22,
      fill: cAlpha, 'font-size': '16', 'font-family': 'Segoe UI,sans-serif',
      'font-weight': 'bold',
    })).textContent = xLbl;

    svgEl.appendChild(el('text', {
      x: cx + 20, y: PAD_CIRCLE - 2,
      fill: cBeta, 'font-size': '16', 'font-family': 'Segoe UI,sans-serif',
      'font-weight': 'bold',
    })).textContent = yLbl;

    /* Tick-Werte +max unter bzw. links neben den Achsenenden */
    const circleTickH = el('text', {
      x: cx + circleR - 6, y: cy + 16,
      fill: '#5a7090', 'font-size': '10', 'font-family': 'Segoe UI,sans-serif',
      'text-anchor': 'end',
    });
    circleTickH.textContent = fmtLocaleNum(maxVal, 1);
    svgEl.appendChild(circleTickH);
    localeTickEls.push({ n: maxVal, el: circleTickH });

    const circleTickV = el('text', {
      x: cx - 8, y: cy - circleR + 12,
      fill: '#5a7090', 'font-size': '10', 'font-family': 'Segoe UI,sans-serif',
      'text-anchor': 'end',
    });
    circleTickV.textContent = fmtLocaleNum(maxVal, 1);
    svgEl.appendChild(circleTickV);
    localeTickEls.push({ n: maxVal, el: circleTickV });

    /* Phasor trail */
    const phasorTrail = el('polyline', {
      fill: 'none', stroke: cAlpha, 'stroke-width': '1.4', opacity: '0.4',
    });
    svgEl.appendChild(phasorTrail);

    const phasorTrail2 = el('polyline', {
      fill: 'none', stroke: c2Alpha, 'stroke-width': '1.2', opacity: '0.35',
      'stroke-dasharray': '5 3',
    });
    svgEl.appendChild(phasorTrail2);

    /* Projection lines from tip to axes (α: horizontal, β: vertical) */
    const projAlpha = el('line', {
      x1: cx, y1: cy, x2: cx, y2: cy,
      stroke: cAlpha, 'stroke-width': '1.2', 'stroke-dasharray': '4 3', opacity: '0.7',
    });
    svgEl.appendChild(projAlpha);

    const projBeta = el('line', {
      x1: cx, y1: cy, x2: cx, y2: cy,
      stroke: cBeta, 'stroke-width': '1.2', 'stroke-dasharray': '4 3', opacity: '0.7',
    });
    svgEl.appendChild(projBeta);

    /* Projection dots on axes */
    const dotOnAlphaAxis = el('circle', { cx, cy, r: 4, fill: cAlpha });
    const dotOnBetaAxis  = el('circle', { cx, cy, r: 4, fill: cBeta });
    svgEl.appendChild(dotOnAlphaAxis);
    svgEl.appendChild(dotOnBetaAxis);

    /* Phasor vector arrow – stator stream uses primary axis color */
    const phasorArrow = el('line', {
      x1: cx, y1: cy, x2: cx, y2: cy,
      stroke: '#1e3a5f', 'stroke-width': '3',
      'stroke-linecap': 'round',
      'marker-end': `url(#mA1-${svgEl.id})`,
    });
    svgEl.appendChild(phasorArrow);

    const phasorArrow2 = el('line', {
      x1: cx, y1: cy, x2: cx, y2: cy,
      stroke: c2Alpha, 'stroke-width': '2',
      'stroke-dasharray': '6 3',
      'marker-end': `url(#mA2-${svgEl.id})`,
    });
    svgEl.appendChild(phasorArrow2);

    /* Tip dot */
    const tipDot = el('circle', { cx, cy, r: 3.5, fill: '#1e3a5f' });
    svgEl.appendChild(tipDot);

    /* Angle arc */
    const ARC_R = 26;
    const angleArc = el('path', {
      fill: 'none', stroke: '#c07900', 'stroke-width': '1.5', opacity: '0.8',
    });
    svgEl.appendChild(angleArc);

    /* Angle label */
    const angleLbl = el('text', {
      x: cx + ARC_R + 6, y: cy - 8,
      fill: '#c07900', 'font-size': '13', 'font-family': 'Segoe UI,sans-serif',
      'font-weight': '600',
    });
    angleLbl.textContent = 'θ';
    svgEl.appendChild(angleLbl);

    /* Magnitude text – top-left of circle panel */
    const magText = el('text', {
      x: 8, y: 16,
      fill: cAlpha, 'font-size': '12', 'text-anchor': 'start',
      'font-family': 'Segoe UI,sans-serif', 'font-weight': '700',
    });
    svgEl.appendChild(magText);

    /* Rotor magnitude text – shown only when 2nd phasor present */
    const magText2 = el('text', {
      x: 8, y: 32,
      fill: c2Alpha, 'font-size': '12', 'text-anchor': 'start',
      'font-family': 'Segoe UI,sans-serif', 'font-weight': '700',
    });
    svgEl.appendChild(magText2);

    /* ================================================================
       TRACE PANEL (right panel)
       ================================================================ */

    /* Background */
    svgEl.appendChild(el('rect', {
      x: TRACE_X0, y: 0, width: TRACE_W, height: H,
      fill: '#f4f8fd',
    }));

    const TX0 = TRACE_X0 + PAD_LT;  // left edge of drawable trace area
    const TX1 = TX0 + TW;           // right edge (= "now" cursor)

    /* Zero line */
    svgEl.appendChild(el('line', {
      x1: TX0, y1: tcy, x2: TX1, y2: tcy,
      stroke: '#a0b8d0', 'stroke-width': '1', 'stroke-dasharray': '3 3',
    }));

    /* ±max grid lines + Tick-Texte */
    for (const v of [-maxVal, maxVal]) {
      const gy = tcy - (v / maxVal) * (TH / 2);
      svgEl.appendChild(el('line', {
        x1: TX0, y1: gy, x2: TX1, y2: gy,
        stroke: '#d0dde8', 'stroke-width': '0.8',
      }));
      const trTick = el('text', {
        x: TX0 - 4, y: gy + 4,
        fill: '#5a7090', 'font-size': '10', 'text-anchor': 'end',
        'font-family': 'Segoe UI,sans-serif',
      });
      trTick.textContent = fmtLocaleNum(v, 1);
      svgEl.appendChild(trTick);
      localeTickEls.push({ n: v, el: trTick });
    }

    const traceHintEl = el('text', {
      x: TX0 + TW / 2, y: H - 8,
      fill: '#5a7090', 'font-size': '10', 'text-anchor': 'middle',
      'font-family': 'Segoe UI,sans-serif',
    });
    traceHintEl.textContent = traceTimeAxisHint();
    svgEl.appendChild(traceHintEl);

    /* Trace polylines: α and β for stator */
    const traceAlpha = el('polyline', {
      fill: 'none', stroke: cAlpha, 'stroke-width': '2.2',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      'clip-path': `url(#cpT-${svgEl.id})`,
    });
    svgEl.appendChild(traceAlpha);

    const traceBeta = el('polyline', {
      fill: 'none', stroke: cBeta, 'stroke-width': '2.2',
      'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      'clip-path': `url(#cpT-${svgEl.id})`,
    });
    svgEl.appendChild(traceBeta);

    /* Trace polylines for rotor (Tab C) */
    const traceAlpha2 = el('polyline', {
      fill: 'none', stroke: c2Alpha, 'stroke-width': '1.7',
      'stroke-dasharray': '6 3', 'stroke-linecap': 'round',
      'clip-path': `url(#cpT-${svgEl.id})`,
    });
    svgEl.appendChild(traceAlpha2);

    const traceBeta2 = el('polyline', {
      fill: 'none', stroke: c2Beta, 'stroke-width': '1.7',
      'stroke-dasharray': '6 3', 'stroke-linecap': 'round',
      'clip-path': `url(#cpT-${svgEl.id})`,
    });
    svgEl.appendChild(traceBeta2);

    /* "Now" vertical cursor in trace panel */
    const nowLine = el('line', {
      x1: TX1, y1: PAD_TT, x2: TX1, y2: H - PAD_BT,
      stroke: '#00509B', 'stroke-width': '1.2', 'stroke-dasharray': '3 3',
    });
    svgEl.appendChild(nowLine);

    /* Connector: horizontal dashed line from circle tip to trace panel (α level) */
    const connectorAlpha = el('line', {
      x1: cx, y1: cy, x2: TX1, y2: cy,
      stroke: cAlpha, 'stroke-width': '1', 'stroke-dasharray': '3 4', opacity: '0.5',
    });
    svgEl.appendChild(connectorAlpha);

    /* Connector: for β, a dashed line from circle tip down/up to trace panel (β level) */
    const connectorBeta = el('line', {
      x1: cx, y1: cy, x2: TX1, y2: cy,
      stroke: cBeta, 'stroke-width': '1', 'stroke-dasharray': '3 4', opacity: '0.5',
    });
    svgEl.appendChild(connectorBeta);

    /* Current-value dots at "now" in trace panel */
    const nowDotAlpha = el('circle', { cx: TX1, cy: tcy, r: 3.5, fill: cAlpha });
    const nowDotBeta  = el('circle', { cx: TX1, cy: tcy, r: 3.5, fill: cBeta });
    svgEl.appendChild(nowDotAlpha);
    svgEl.appendChild(nowDotBeta);

    /* Mini-Legende rechts oben im Zeitspur-Panel (kein Überlappen mit y-Ticks) */
    const legendX = TX0 + TW - 4;
    const lblAlpha = el('text', {
      x: legendX, y: PAD_TT + 16,
      fill: cAlpha, 'font-size': '13', 'font-family': 'Segoe UI,sans-serif',
      'font-weight': 'bold', 'text-anchor': 'end',
    });
    appendISub(lblAlpha, xLbl, '');
    svgEl.appendChild(lblAlpha);

    const lblBeta = el('text', {
      x: legendX, y: PAD_TT + 34,
      fill: cBeta, 'font-size': '13', 'font-family': 'Segoe UI,sans-serif',
      'font-weight': 'bold', 'text-anchor': 'end',
    });
    appendISub(lblBeta, yLbl, '');
    svgEl.appendChild(lblBeta);

    /* ================================================================
       STATE
       ================================================================ */
    let history = [];
    const TRAIL_MAX = 400;
    let phasorPts1 = [];
    let phasorPts2 = [];

    function iToY(val) {
      const v = Math.max(-maxVal, Math.min(maxVal, val));
      return tcy - (v / maxVal) * (TH / 2);
    }

    function tToX(tSample, tNow) {
      // tNow → TX1,  tNow-windowT → TX0
      return TX0 + TW * ((tSample - (tNow - windowT)) / windowT);
    }

    function circleSVG(x, y) {
      return [cx + x * circleScale, cy - y * circleScale];
    }

    function buildTrace(key, tNow) {
      return history
        .filter(s => s.t >= tNow - windowT - 0.1)
        .map(s => {
          const x = tToX(s.t, tNow);
          let y = iToY(s[key]);
          y = Math.min(PAD_TT + TH - 1, Math.max(PAD_TT + 1, y));
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(' ');
    }

    /* ================================================================
       UPDATE
       ================================================================ */
    function update(t, alpha, beta, alpha2 = null, beta2 = null) {
      /* -- history -- */
      const sample = { t, alpha, beta };
      if (alpha2 !== null) { sample.alpha2 = alpha2; sample.beta2 = beta2; }
      history.push(sample);
      const cutoff = t - windowT - 0.5;
      while (history.length > 0 && history[0].t < cutoff) history.shift();

      /* -- phasor circle -- */
      const [sx, sy] = circleSVG(alpha, beta);
      setAttrs(phasorArrow, { x2: sx.toFixed(1), y2: sy.toFixed(1) });
      setAttrs(tipDot, { cx: sx.toFixed(1), cy: sy.toFixed(1) });

      phasorPts1.push([sx, sy]);
      if (phasorPts1.length > TRAIL_MAX) phasorPts1.shift();
      phasorTrail.setAttribute('points', phasorPts1.map(p => p.join(',')).join(' '));

      /* projection lines from tip to axes */
      // α projection: horizontal from tip → α-axis (y = cy), then dot on axis
      setAttrs(projAlpha, { x1: sx.toFixed(1), y1: sy.toFixed(1), x2: sx.toFixed(1), y2: cy });
      setAttrs(dotOnAlphaAxis, { cx: sx.toFixed(1), cy });

      // β projection: vertical from tip → β-axis (x = cx), then dot on axis
      setAttrs(projBeta, { x1: sx.toFixed(1), y1: sy.toFixed(1), x2: cx, y2: sy.toFixed(1) });
      setAttrs(dotOnBetaAxis, { cx, cy: sy.toFixed(1) });

      /* angle arc */
      const angle = Math.atan2(beta, alpha);
      const normAngle = angle < 0 ? angle + 2 * Math.PI : angle;
      if (Math.abs(alpha) > 0.01 || Math.abs(beta) > 0.01) {
        const large = normAngle > Math.PI ? 1 : 0;
        const aex = cx + ARC_R * Math.cos(-normAngle);
        const aey = cy + ARC_R * Math.sin(-normAngle);
        angleArc.setAttribute('d',
          `M ${cx + ARC_R} ${cy} A ${ARC_R} ${ARC_R} 0 ${large} 0 ${aex.toFixed(1)} ${aey.toFixed(1)}`);
      }
      magText.textContent = '';

      /* rotor phasor */
      if (alpha2 !== null) {
        const [sx2, sy2] = circleSVG(alpha2, beta2);
        setAttrs(phasorArrow2, { x2: sx2.toFixed(1), y2: sy2.toFixed(1), display: '' });
        phasorPts2.push([sx2, sy2]);
        if (phasorPts2.length > TRAIL_MAX) phasorPts2.shift();
        phasorTrail2.setAttribute('points', phasorPts2.map(p => p.join(',')).join(' '));

        magText2.textContent = '';
      } else {
        phasorArrow2.setAttribute('display', 'none');
        phasorTrail2.setAttribute('points', '');
        magText2.textContent = '';
      }

      /* -- trace panel -- */
      traceAlpha.setAttribute('points', buildTrace('alpha', t));
      traceBeta.setAttribute('points', buildTrace('beta', t));

      if (alpha2 !== null) {
        traceAlpha2.setAttribute('points', buildTrace('alpha2', t));
        traceBeta2.setAttribute('points', buildTrace('beta2', t));
      } else {
        traceAlpha2.setAttribute('points', '');
        traceBeta2.setAttribute('points', '');
      }

      /* -- connectors: from circle tip to "now" position in trace at same y-level -- */
      const alphaY = iToY(alpha);  // y in trace panel for current α value
      const betaY  = iToY(beta);

      // The horizontal connector bridges the gap between the two panels
      // From: right edge of circle panel at tip-y  →  TX1 at trace-y (same physical value)
      setAttrs(connectorAlpha, {
        x1: CIRCLE_W, y1: sy.toFixed(1),  // right edge of circle panel at β-adjusted height
        x2: TX1,      y2: alphaY.toFixed(1),
      });
      setAttrs(connectorBeta, {
        x1: CIRCLE_W, y1: sy.toFixed(1),
        x2: TX1,      y2: betaY.toFixed(1),
      });

      setAttrs(nowDotAlpha, { cx: TX1, cy: alphaY.toFixed(1) });
      setAttrs(nowDotBeta,  { cx: TX1, cy: betaY.toFixed(1) });
    }

    function reset() {
      history = [];
      phasorPts1 = [];
      phasorPts2 = [];
      phasorTrail.setAttribute('points', '');
      phasorTrail2.setAttribute('points', '');
      traceAlpha.setAttribute('points', '');
      traceBeta.setAttribute('points', '');
      traceAlpha2.setAttribute('points', '');
      traceBeta2.setAttribute('points', '');
      setAttrs(phasorArrow, { x2: cx, y2: cy });
      setAttrs(phasorArrow2, { x2: cx, y2: cy });
      setAttrs(tipDot, { cx, cy });
      angleArc.setAttribute('d', '');
      magText.textContent = '';
      magText2.textContent = '';
    }

    function refreshLocale() {
      for (const { n, el } of localeTickEls) {
        el.textContent = fmtLocaleNum(n, 1);
      }
      traceHintEl.textContent = traceTimeAxisHint();
    }

    return { update, reset, refreshLocale };
  }

  /* Convenience wrappers ---------------------------------------- */

  function initAlphaBetaUnrollPlot(svgEl, opts = {}) {
    return initPhasorUnrollPlot(svgEl, {
      xLabel: 'α', yLabel: 'β',
      ...opts,
    });
  }

  function initDQUnrollPlot(svgEl, opts = {}) {
    return initPhasorUnrollPlot(svgEl, {
      xLabel: 'd', yLabel: 'q',
      ...opts,
    });
  }

  function initXYUnrollPlot(svgEl, opts = {}) {
    return initPhasorUnrollPlot(svgEl, {
      xLabel: 'x', yLabel: 'y',
      ...opts,
    });
  }

  /* ============================================================
     ABC-ZEITPLOT  (Sinuskurven im gleitenden Zeitfenster)
     ============================================================ */

  /**
   * Initialisiert den abc-Zeitplot (600×160 viewBox).
   *
   * @param {SVGElement} svgEl
   * @param {object} opts
   *   .colors  {string[3]}  – Farben für a, b, c
   *   .colors2 {string[3]}  – Farben für Rotorstrom (gestrichelt) (optional)
   *   .maxVal  {number}     – Y-Maximalwert
   *   .windowT {number}     – sichtbares Zeitfenster in s
   *   .omega_s {number}     – zur Achsenbeschriftung
   * @returns {object} handle mit update() und reset()
   */
  function initAbcPlot(svgEl, opts = {}) {
    const W = 1000, H = 180;
    const PAD_L = 50, PAD_R = 20, PAD_T = 18, PAD_B = 26;
    const PW = W - PAD_L - PAD_R;
    const PH = H - PAD_T - PAD_B;
    const cy = PAD_T + PH / 2;

    const maxVal  = opts.maxVal  ?? 1.0;
    const windowT = opts.windowT ?? 10;
    const colors  = opts.colors  ?? ['#f87171', '#34d399', '#00509B'];
    const colors2 = opts.colors2 ?? null;

    svgEl.innerHTML = '';

    /* Zero line */
    svgEl.appendChild(el('line', {
      x1: PAD_L, y1: cy, x2: W - PAD_R, y2: cy,
      stroke: '#a0b8d0', 'stroke-width': '1', 'stroke-dasharray': '3 3',
    }));
    /* ±max grid + y-Tick-Texte (für Sprachwechsel aktualisierbar) */
    const localeTickEls = [];
    for (const v of [-maxVal, maxVal]) {
      const gy = cy - (v / maxVal) * (PH / 2);
      svgEl.appendChild(el('line', {
        x1: PAD_L, y1: gy, x2: W - PAD_R, y2: gy,
        stroke: '#d0dde8', 'stroke-width': '0.8',
      }));
      const yTick = el('text', {
        x: PAD_L - 6, y: gy + 4,
        fill: '#5a7090', 'font-size': '11', 'text-anchor': 'end',
        'font-family': 'Segoe UI,sans-serif',
      });
      yTick.textContent = fmtLocaleNum(v, 1);
      svgEl.appendChild(yTick);
      localeTickEls.push({ n: v, el: yTick });
    }

    /* Axes */
    svgEl.appendChild(el('line', {
      x1: PAD_L, y1: PAD_T, x2: PAD_L, y2: H - PAD_B,
      stroke: '#a0b8d0', 'stroke-width': '1.2',
    }));
    svgEl.appendChild(el('line', {
      x1: PAD_L, y1: H - PAD_B, x2: W - PAD_R, y2: H - PAD_B,
      stroke: '#a0b8d0', 'stroke-width': '1.2',
    }));

    /* Y-Achse: Beschriftung links, gedreht — kollidiert nicht mit y-Ticks */
    const yAxisCap = el('text', {
      x: 12, y: cy,
      fill: '#4a6080', 'font-size': '12', 'font-family': 'Segoe UI,sans-serif',
      'text-anchor': 'middle', 'font-weight': '600',
      transform: `rotate(-90 12 ${cy})`,
    });
    const yItalic = el('tspan', {
      'font-style': 'italic',
      'font-family': "'Segoe UI',system-ui,sans-serif",
    });
    yItalic.textContent = 'I';
    const yUnit = el('tspan');
    yUnit.textContent = ' (p.u.)';
    yAxisCap.appendChild(yItalic);
    yAxisCap.appendChild(yUnit);
    svgEl.appendChild(yAxisCap);

    /* Zeit: nur vertikale „jetzt“-Linie — Zahlenwerte stehen im Header */

    /* ---- History buffer (ring buffer approach) ---- */
    const SAMPLE_RATE = 60; // Samples per second (approximate)
    const MAX_SAMPLES = Math.ceil(windowT * SAMPLE_RATE) + 10;

    // Each sample: { t, a, b, c, ra, rb, rc }
    let history = [];

    /* ---- Polylines for 3 stator + 3 rotor curves ---- */
    const polylines = [];

    for (let i = 0; i < 3; i++) {
      const pl = el('polyline', {
        fill: 'none', stroke: colors[i],
        'stroke-width': '2.3', 'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        'clip-path': `url(#clip-${svgEl.id})`,
      });
      svgEl.appendChild(pl);
      polylines.push(pl);
    }

    const polylines2 = [];
    if (colors2) {
      for (let i = 0; i < 3; i++) {
        const pl = el('polyline', {
          fill: 'none', stroke: colors2[i],
          'stroke-width': '1.7', 'stroke-dasharray': '6 3',
          'stroke-linecap': 'round',
          'clip-path': `url(#clip-${svgEl.id})`,
        });
        svgEl.appendChild(pl);
        polylines2.push(pl);
      }
    }

    /* Clip path to keep curves inside plot area */
    const defs = el('defs');
    const cp = el('clipPath', { id: `clip-${svgEl.id}` });
    cp.appendChild(el('rect', {
      x: PAD_L, y: PAD_T,
      width: PW, height: PH,
    }));
    defs.appendChild(cp);
    svgEl.insertBefore(defs, svgEl.firstChild);

    /* ---- Now-line (vertical cursor) ---- */
    const nowLine = el('line', {
      x1: PAD_L + PW, y1: PAD_T,
      x2: PAD_L + PW, y2: H - PAD_B,
      stroke: '#00509B', 'stroke-width': '1.5', 'stroke-dasharray': '4 3',
    });
    svgEl.appendChild(nowLine);

    /* ---- Helper ---- */
    function tToX(tSample, tNow) {
      // Map time to x: tNow is at right edge (PAD_L+PW), tNow-windowT at PAD_L
      return PAD_L + PW * ((tSample - (tNow - windowT)) / windowT);
    }

    function iToY(val) {
      return cy - (val / maxVal) * (PH / 2);
    }

    function buildPolyStr(key, tNow) {
      return history
        .filter(s => s.t >= tNow - windowT - 0.1)
        .map(s => `${tToX(s.t, tNow).toFixed(1)},${iToY(s[key]).toFixed(1)}`)
        .join(' ');
    }

    /**
     * @param {number} t     – aktuelle Zeit
     * @param {{a,b,c}} stator
     * @param {{a,b,c}|null} rotor
     */
    function update(t, stator, rotor = null) {
      const sample = { t, a: stator.a, b: stator.b, c: stator.c };
      if (rotor) { sample.ra = rotor.a; sample.rb = rotor.b; sample.rc = rotor.c; }
      history.push(sample);

      // Keep only relevant history
      const cutoff = t - windowT - 0.5;
      while (history.length > 0 && history[0].t < cutoff) history.shift();

      const keys = ['a', 'b', 'c'];
      for (let i = 0; i < 3; i++) {
        polylines[i].setAttribute('points', buildPolyStr(keys[i], t));
      }

      if (colors2 && rotor) {
        const rkeys = ['ra', 'rb', 'rc'];
        for (let i = 0; i < 3; i++) {
          polylines2[i].setAttribute('points', buildPolyStr(rkeys[i], t));
        }
      }

      const xNow = PAD_L + PW;
      setAttrs(nowLine, { x1: xNow, x2: xNow });
    }

    function reset() {
      history = [];
      for (const pl of [...polylines, ...polylines2]) pl.setAttribute('points', '');
    }

    function refreshLocale() {
      for (const { n, el } of localeTickEls) {
        el.textContent = fmtLocaleNum(n, 1);
      }
    }

    return { update, reset, refreshLocale };
  }

  /* ============================================================
     CLARKE-TRAFO-DIAGRAMM  (statisch, einmal aufgebaut)
     ============================================================ */

  /**
   * Zeichnet das Clarke-Transformationsdiagramm:
   * 3 Phasenachsen bei 0°, 240°, 120° + αβ-Achsen
   *
   * @param {SVGElement} svgEl – viewBox 0 0 220 220
   */
  function drawClarkeTrafo(svgEl) {
    svgEl.innerHTML = '';
    const cx = 110, cy = 110, r = 80;

    const cssVar = (name, fb) => {
      const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
      return v || fb;
    };

    const phaseAngles = [0, -120, 120]; // a, b, c in Grad
    const phaseColors = [
      cssVar('--c-ia', '#f87171'),
      cssVar('--c-ib', '#34d399'),
      cssVar('--c-ic', '#60a5fa'),
    ];
    const phaseNames  = ['a', 'b', 'c'];

    // Phase axes
    for (let i = 0; i < 3; i++) {
      const ang = phaseAngles[i] * Math.PI / 180;
      const ex = cx + r * Math.cos(ang);
      const ey = cy - r * Math.sin(ang);

      svgEl.appendChild(el('line', {
        x1: cx, y1: cy, x2: ex, y2: ey,
        stroke: phaseColors[i], 'stroke-width': '1.5', opacity: '0.7',
      }));
      svgEl.appendChild(el('circle', {
        cx: ex, cy: ey, r: 3, fill: phaseColors[i],
      }));
      let lx = cx + (r + 14) * Math.cos(ang);
      let ly = cy - (r + 14) * Math.sin(ang) + 4;
      /* „a“ liegt auf der α-Achse: nach oben versetzen, Kollision mit α vermeiden */
      if (i === 0) {
        lx = cx + r * 0.42;
        ly = cy - 18;
      }
      svgEl.appendChild(el('text', {
        x: lx, y: ly,
        fill: phaseColors[i], 'font-size': '12', 'font-family': 'Segoe UI,sans-serif',
        'text-anchor': 'middle', 'font-weight': 'bold',
      })).textContent = phaseNames[i];
    }

    // α-axis (= a-axis, 0°) – highlighted in orange
    svgEl.appendChild(el('line', {
      x1: cx - r * 0.3, y1: cy,
      x2: cx + r * 1.05, y2: cy,
      stroke: '#e67e22', 'stroke-width': '2',
    }));
    svgEl.appendChild(el('text', {
      x: cx + r - 8, y: cy + 16,
      fill: '#e67e22', 'font-size': '11', 'font-family': 'Segoe UI,sans-serif',
      'text-anchor': 'middle',
    })).textContent = '\u03b1';

    // β-axis (90°) – perpendicular
    svgEl.appendChild(el('line', {
      x1: cx, y1: cy + r * 0.3,
      x2: cx, y2: cy - r * 1.05,
      stroke: '#e67e22', 'stroke-width': '2',
    }));
    svgEl.appendChild(el('text', {
      x: cx - 18, y: cy - r + 6,
      fill: '#e67e22', 'font-size': '11', 'font-family': 'Segoe UI,sans-serif',
      'text-anchor': 'middle',
    })).textContent = '\u03b2';

    svgEl.appendChild(el('circle', { cx, cy, r: 3, fill: '#5a7090' }));
  }

  /* ============================================================
     PARK-TRAFO-DIAGRAMM  (animiert – dq dreht mit)
     ============================================================ */

  /**
   * Initialisiert das Park-Transformationsdiagramm.
   * αβ-Achsen sind statisch; dq-Achsen drehen mit θ_e.
   *
   * @param {SVGElement} svgEl – viewBox 0 0 220 220
   * @returns {{ update(theta_e, i_s_ab) }}
   */
  function initParkTrafo(svgEl) {
    svgEl.innerHTML = '';
    const cx = 110, cy = 110, r = 82;

    // αβ-Achsen (statisch) — Beschriftungen separat, damit sie nicht mit „d“/„q“ kollidieren
    const abLines = [
      { dx: 1, dy: 0, color: '#e67e22' },
      { dx: 0, dy: -1, color: '#e67e22' },
    ];
    for (const { dx, dy, color } of abLines) {
      svgEl.appendChild(el('line', {
        x1: cx - dx * r * 0.2, y1: cy - dy * r * 0.2,
        x2: cx + dx * r,       y2: cy + dy * r,
        stroke: color, 'stroke-width': '1.5', opacity: '0.5',
      }));
    }
    svgEl.appendChild(el('text', {
      x: cx + r - 6, y: cy + 18,
      fill: '#e67e22', 'font-size': '11', 'font-family': 'Segoe UI,sans-serif',
      opacity: '0.85',
    })).textContent = '\u03b1';
    svgEl.appendChild(el('text', {
      x: cx - 20, y: cy - r + 10,
      fill: '#e67e22', 'font-size': '11', 'font-family': 'Segoe UI,sans-serif',
      opacity: '0.85',
    })).textContent = '\u03b2';

    // dq-Achsen (dynamisch, drehen mit θ)
    const dqAxisD = el('line', {
      x1: cx, y1: cy, x2: cx + r, y2: cy,
      stroke: '#9b59b6', 'stroke-width': '2',
    });
    const dqAxisQ = el('line', {
      x1: cx, y1: cy, x2: cx, y2: cy - r,
      stroke: '#9b59b6', 'stroke-width': '2',
    });
    const dqLblD = el('text', {
      x: cx + r + 4, y: cy + 4,
      fill: '#9b59b6', 'font-size': '11', 'font-family': 'Segoe UI,sans-serif',
      'font-weight': 'bold',
    });
    dqLblD.textContent = 'd';
    const dqLblQ = el('text', {
      x: cx + 4, y: cy - r - 2,
      fill: '#9b59b6', 'font-size': '11', 'font-family': 'Segoe UI,sans-serif',
      'font-weight': 'bold',
    });
    dqLblQ.textContent = 'q';

    svgEl.appendChild(dqAxisD);
    svgEl.appendChild(dqAxisQ);
    svgEl.appendChild(dqLblD);
    svgEl.appendChild(dqLblQ);

    // Arc showing θ
    const arcPath = el('path', {
      fill: 'none', stroke: '#c07900', 'stroke-width': '1.2', opacity: '0.7',
    });
    svgEl.appendChild(arcPath);

    const thetaLbl = el('text', {
      x: cx + 28, y: cy - 10,
      fill: '#c07900', 'font-size': '10', 'font-family': 'Segoe UI,sans-serif',
    });
    thetaLbl.textContent = 'θ';
    svgEl.appendChild(thetaLbl);

    // Marker for current vector
    const defs = el('defs');
    const mId = `pm-${svgEl.id}`;
    const marker = el('marker', {
      id: mId, markerWidth: '8', markerHeight: '8',
      refX: '6', refY: '3', orient: 'auto',
    });
    marker.appendChild(el('path', { d: 'M0,0 L0,6 L8,3 z', fill: '#e67e22' }));
    defs.appendChild(marker);
    svgEl.insertBefore(defs, svgEl.firstChild);

    const vecArrow = el('line', {
      x1: cx, y1: cy, x2: cx + r * 0.7, y2: cy,
      stroke: '#e67e22', 'stroke-width': '2.5',
      'marker-end': `url(#${mId})`,
    });
    svgEl.appendChild(vecArrow);

    // Center dot
    svgEl.appendChild(el('circle', { cx, cy, r: 3, fill: '#5a7090' }));

    function update(theta_e, alpha, beta) {
      const c = Math.cos(theta_e);
      const s = Math.sin(theta_e);

      // Rotate dq axes
      const dex = cx + r * c;
      const dey = cy - r * s;
      const qex = cx + r * (-s);
      const qey = cy - r * c;

      setAttrs(dqAxisD, { x1: cx, y1: cy, x2: dex, y2: dey });
      setAttrs(dqAxisQ, { x1: cx, y1: cy, x2: qex, y2: qey });

      const dLbl = { x: cx + (r + 12) * c - 2, y: cy - (r + 12) * s + 4 };
      const qLbl = { x: cx + (r + 12) * (-s) - 2, y: cy - (r + 12) * c + 4 };
      setAttrs(dqLblD, { x: dLbl.x, y: dLbl.y });
      setAttrs(dqLblQ, { x: qLbl.x, y: qLbl.y });

      // Arc from 0 to θ_e
      const arcR = 22;
      const arcNorm = theta_e % (2 * Math.PI);
      const ae = arcNorm < 0 ? arcNorm + 2 * Math.PI : arcNorm;
      if (ae > 0.02 && ae < 2 * Math.PI - 0.02) {
        const large = ae > Math.PI ? 1 : 0;
        const aex = cx + arcR * Math.cos(-ae);
        const aey = cy + arcR * Math.sin(-ae);
        arcPath.setAttribute('d',
          `M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 ${large} 0 ${aex.toFixed(1)} ${aey.toFixed(1)}`);
        if (ae > 0.15 && ae < 2 * Math.PI - 0.15) {
          const mid = ae / 2;
          const tr = arcR + 12;
          setAttrs(thetaLbl, {
            x: cx + tr * Math.cos(-mid),
            y: cy + tr * Math.sin(-mid),
            display: '',
          });
        } else {
          thetaLbl.setAttribute('display', 'none');
        }
      } else {
        arcPath.setAttribute('d', '');
        thetaLbl.setAttribute('display', 'none');
      }

      // Current vector in αβ (Skalierung wie Hauptdiagramm: |α|,|β| ≤ 1,5 p.u.)
      const maxC = 1.5;
      const scale = (r - 8) / (maxC * Math.SQRT2);
      const vex = cx + alpha * scale;
      const vey = cy - beta * scale;
      setAttrs(vecArrow, { x2: vex.toFixed(1), y2: vey.toFixed(1) });
    }

    function reset() {
      update(0, 0, 0);
    }

    function refreshLocale() { /* keine lokalisierten Zahlen */ }

    return { update, reset, refreshLocale };
  }

  /**
   * Aktualisiert alle statischen Zahlenbeschriftungen in den Plots (Komma/Punkt),
   * ohne Historie oder Animation zurückzusetzen.
   * @param {Record<string, { refreshLocale?: () => void }>} handles z. B. plotsA
   */
  function refreshAllPlotLocales(handles) {
    if (!handles) return;
    for (const key of ['abc', 'ab', 'dq', 'xy']) {
      const h = handles[key];
      if (h && typeof h.refreshLocale === 'function') h.refreshLocale();
    }
    const park = handles.parkTrafo;
    if (park && typeof park.refreshLocale === 'function') park.refreshLocale();
  }

  /* ============================================================
     Public API
     ============================================================ */
  return {
    initVectorPlot,
    initPhasorUnrollPlot,
    initAlphaBetaUnrollPlot,
    initDQUnrollPlot,
    initXYUnrollPlot,
    initAbcPlot,
    drawClarkeTrafo,
    initParkTrafo,
    refreshAllPlotLocales,
  };

})();
