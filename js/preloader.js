/*!
 * MULTI-STEP PRELOADER — NO DEPENDENCIES
 *
 * CONFIGURATION: A LIST OF CATEGORIES, EACH = ONE STEP ("STEP I/N : LABEL").
 *   { label, inline?, maxConcurrent?, files: [ 'path' | { src, inline?, label? } ], task? }
 *
 * NO FILE TYPE DETECTION. EACH FILE IS HANDLED IN ONE OF THESE THREE WAYS:
 *   (nothing)        PRELOADED: DOWNLOADED INTO THE BROWSER CACHE, NOTHING KEPT OR INTEGRATED;
 *                     THE APP REFERENCES IT LATER (<script src>, import(), fetch(), url()…).
 *   inline: true      JAVASCRIPT FILE DOWNLOADED THEN EXECUTED IN THE PAGE, IN DECLARED ORDER.
 *   inline: 'module'  ES MODULE PRELOADED (MODULEPRELOAD) THEN IMPORTED, IN DECLARED ORDER.
 * `INLINE` CAN BE SET ON THE CATEGORY (DEFAULT FOR ITS FILES) OR ON EACH FILE
 * (THE FILE VALUE WINS). ONLY JS FILES CAN BE INTEGRATED THIS WAY.
 *
 * SIMULTANEOUS REQUESTS:
 *   maxConcurrent  MAX NUMBER OF SIMULTANEOUS HTTP REQUESTS (DEFAULT: 6). FILES BEYOND
 *                  WAIT THEIR TURN, IN DECLARED ORDER. APPLIES TO EVERYTHING: SIZE PROBING (HEAD),
 *                  DOWNLOADS, MODULEPRELOAD. SET GLOBALLY IN THE CONFIG PASSED TO RUN(),
 *                  AND CAN BE OVERRIDDEN PER CATEGORY (THE CATEGORY VALUE WINS).
 *                  VALUE ≥ 1; INFINITY = NO LIMIT.
 *
 * A CATEGORY CAN ALSO HAVE A `TASK({ REPORT })` FUNCTION (RUN AFTER ITS FILES; REPORT(0..1) ADVANCES THE BAR).
 */
(() => {
  'use strict';

  const DEFAULT_MAX_CONCURRENT = 6;                 // USUAL BROWSER LIMIT PER HOST OVER HTTP/1.1
  
  const abs = (u) => new URL(u, document.baseURI).href;
  const noop = () => {};
  const fmtBytes = (n) => n >= 1048576 ? new Intl.NumberFormat(language_preload, {maximumFractionDigits: 1}).format(n / 1048576) + ' '+translations.MB[language_preload] : Math.max(1, Math.round(n / 1024)) + ' '+translations.KB[language_preload];

  // CONCURRENCY LIMITER: LIMIT(FN) RUNS FN() AS SOON AS A SLOT IS FREE (FIFO QUEUE)
  function createLimiter(max) {
    const n = Number(max);
    const cap = n >= 1 ? Math.floor(n) : DEFAULT_MAX_CONCURRENT;   // INVALID VALUE → DEFAULT
    let active = 0;
    const queue = [];
    const next = () => {
      if (active >= cap || !queue.length) return;
      const { fn, resolve, reject } = queue.shift();
      active++;
      fn().then(resolve, reject).finally(() => { active--; next(); });
    };
    return (fn) => new Promise((resolve, reject) => { queue.push({ fn, resolve, reject }); next(); });
  }

  /* ---------- DOWNLOAD WITH BYTE PROGRESS ----------
   * KEEP = TRUE: RETURNS THE TEXT; OTHERWISE THE CONTENT IS DISCARDED (IT STAYS IN THE BROWSER CACHE).
   * LIMIT: CONCURRENCY LIMITER FOR THE CURRENT STEP. */
  function download(item, limit, keep = false) {
    return limit(async () => {
      const res = await fetch(item.src);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      item.total = Number(res.headers.get('Content-Length')) || item.total;
      if (!res.body) {                               // NO STREAMING: ALL OR NOTHING
        const blob = await res.blob();
        item.loaded = item.total = blob.size || 1;
        return keep ? blob.text() : undefined;
      }
      const reader = res.body.getReader();
      const chunks = [];
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (keep) chunks.push(value);
        item.loaded += value.length;
        item.onchange();
      }
      return keep ? new Blob(chunks).text() : undefined;
    });
  }

  // CLASSIC <SCRIPT> TAG (NO BYTE PROGRESS): FALLBACK IF CORS BLOCKS FETCH()
  const scriptViaTag = (src) => new Promise((resolve, reject) => {
    const el = Object.assign(document.createElement('script'), { src, async: false });
    el.onload = () => resolve();
    el.onerror = () => reject(new Error('Error'));
    document.head.appendChild(el);
  });

  /* ---------- FILE PREPARATION: DOWNLOAD, THEN RETURN THE INTEGRATION FUNCTION ---------- */
  async function prepare(item, limit) {
    // INLINED ES MODULE: NATIVE PRELOAD (COUNTED IN THE LIMIT), THEN IMPORT AT RUNTIME
    if (item.inline === 'module') {
      const href = abs(item.src);
      await limit(() => new Promise((resolve) => {
        const link = document.createElement('link');
        link.rel = 'modulepreload';
        link.href = href;
        if (item.crossOrigin) link.crossOrigin = item.crossOrigin;
        link.onload = link.onerror = () => resolve();   // AN ERROR WILL BE REPORTED BY THE IMPORT()
        document.head.appendChild(link);
      }));
      return async () => { await import(/* @vite-ignore */ href); }; 
    }

    // INLINED SCRIPT: EXECUTED IN THE PAGE
    if (item.inline) {
      try {
        const code = await download(item, limit, true);
        return () => {
          const s = document.createElement('script');
          s.textContent = `${code}\n//# sourceURL=${abs(item.src)}`;
          document.head.appendChild(s);
          s.remove();
        };
      } catch (err) {
        item.loaded = item.total = 0;                // FALLBACK: <SCRIPT SRC>
        return () => scriptViaTag(item.src);
      }
    }

    // SIMPLE PRELOAD: THE FILE LANDS IN THE BROWSER CACHE, NOTHING KEPT
    try {
      await download(item, limit);
    } catch (err) {
      if (!(err instanceof TypeError)) throw err;    // NETWORK/CORS ERROR ONLY (NOT AN HTTP 404, ETC.)
      item.loaded = item.total = 0;                  // FALLBACK: OPAQUE REQUEST, NO PROGRESS, ALSO FILLS THE CACHE
      await limit(() => fetch(item.src, { mode: 'no-cors' }));
    }
    return noop;
  }

  /* ---------- UI ---------- */
  function buildUI(steps) {
    const root = document.createElement('div');
    root.className = 'pl';
    root.setAttribute('role', 'status');
    root.setAttribute('aria-live', 'polite');
    root.innerHTML = `
      <div class="pl-card shadow">
        <div class="pl-title"></div>
        <ol class="pl-steps">${steps.map((s) => `
          <li class="pl-step" data-state="pending">
            <span class="pl-label"></span>
            <span class="pl-stat"></span>
            <div class="pl-bar pl-bar-sm"><i></i></div>
          </li>`).join('')}
        </ol>
      </div>`;
    document.body.appendChild(root);
    const $ = (el, sel) => el.querySelector(sel);
    return {
      root,
      title: $(root, '.pl-title'),
      rows: [...root.querySelectorAll('.pl-step')].map((li) => ({
        li,
        label: $(li, '.pl-label'),
        stat: $(li, '.pl-stat'),
        bar: $(li, '.pl-bar i'),
      })),
    };
  }

  /* ---------- EXECUTION ---------- */
  async function run(config) {
    const {
      categories,
      steps: stepsAlias,
      onProgress = noop,
      onComplete = noop,
      fadeMs = 350,
      stepPauseMs = 250,   // PAUSE AFTER A STEP, TO LET THE BAR REACH 100%
      maxConcurrent = DEFAULT_MAX_CONCURRENT,   // SIMULTANEOUS REQUESTS (OVERRIDABLE PER CATEGORY)
    } = config;

    const defs = categories || stepsAlias || [];
    const steps = defs.map((d) => ({
      ...d,
      state: 'pending',
      fraction: 0,
      items: (d.files || d.items || []).map((it) => {
        const o = typeof it === 'string' ? { src: it } : it;
        return { ...o, src: asset_url(o.src), inline: o.inline ?? d.inline ?? false, loaded: 0, total: 0, done: false, executed: false };
      }),
    }));

    const ui = buildUI(steps);
    ui.title.textContent = translations.PRELOAD_TITLE[language_preload];
    steps.forEach((s, i) => { ui.rows[i].label.textContent = translations.STEP[language_preload]+` ${i + 1}/${steps.length} : ${s.label[language_preload]}`; });

    // STEP PROGRESS WEIGHTED BY THE SIZE (BYTES) OF ITS FILES:
    // A 2 MB FILE COUNTS 20 TIMES MORE IN THE BAR THAN A 100 KB FILE.
    function stepFraction(s) {
      const known = s.items.filter((it) => it.total > 0).map((it) => it.total);
      const avg = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1;
      let done = 0, all = 0;
      for (const it of s.items) {
        const w = it.total > 0 ? it.total : it.done ? (it.loaded || avg) : avg;  // UNKNOWN WEIGHT: AVERAGE OF THE OTHERS
        all += w;
        done += it.done ? w : it.total > 0 ? Math.min(it.loaded, it.total * 0.98) : 0;
      }
      return all ? done / all : 0;
    }

    const last = steps.length - 1;
    function render() {
      steps.forEach((s, i) => {
        if (s.items.length && !s.taskStarted) s.fraction = s.state === 'done' ? 1 : Math.max(s.fraction, stepFraction(s));
        const row = ui.rows[i];
        // ONLY THE CURRENT STEP IS VISIBLE. A FINISHED STEP STAYS AT 100% UNTIL THE NEXT ONE STARTS
        // (OR DURING THE EXIT FADE IF IT IS THE LAST), SO THE BAR IS SEEN REACHING THE END.
        row.li.hidden = !(s.state === 'active' || s.state === 'error' || (s.state === 'done' && (i === last || steps[i + 1].state === 'pending')));
        row.li.dataset.state = s.state;
        row.bar.style.transform = `scaleX(${s.fraction})`;
        const bytes = s.items.reduce((a, it) => a + it.loaded, 0);
        row.stat.textContent = s.state === 'pending' ? '' : s.state === 'error' ? 'Échec'
          : (s.items.length && bytes ? fmtBytes(bytes) + ' · ' : '') + Math.round(s.fraction * 100) + ' %';
      });
      onProgress(steps);
    }

    // PRE-FLIGHT: FETCHES EACH FILE'S SIZE (HEAD) SO THE BAR IS WEIGHTED FROM THE START.
    // THESE REQUESTS ALSO GO THROUGH THE LIMITER; THE 4S TIMEOUT STARTS ONLY ONCE THE REQUEST IS LAUNCHED.
    async function probeSizes(items, limit) {
      await Promise.all(items.map((it) => limit(async () => {
        if (it.total > 0) return;
        const ctl = new AbortController();
        const t = setTimeout(() => ctl.abort(), 4000);
        try {
          const res = await fetch(it.src, { method: 'HEAD', signal: ctl.signal });
          if (res.ok) it.total = Number(res.headers.get('Content-Length')) || 0;
        } catch (_) { /* UNKNOWN SIZE: WILL BE KNOWN FROM THE GET RESPONSE */ }
        clearTimeout(t);
      })));
    }

    async function runStep(s) {
      s.state = 'active';
      render();

      // ONE LIMITER PER STEP (STEPS RUN ONE AFTER ANOTHER): CATEGORY MAXCONCURRENT, ELSE GLOBAL
      const limit = createLimiter(s.maxConcurrent ?? maxConcurrent);

      // 1) PARALLEL DOWNLOAD (WITHIN THE LIMIT), 2) INTEGRATION IN DECLARED ORDER (DEPENDENCIES BETWEEN SCRIPTS)
      const pending = s.items.filter((it) => !it.executed);
      await probeSizes(pending, limit);
      pending.forEach((it) => { it.loaded = 0; it.onchange = render; });
      const prepared = pending.map((it) => {
        const p = prepare(it, limit);
        p.catch(noop);                               // AVOIDS "UNHANDLED REJECTION" IF AN EARLIER ITEM FAILS
        return p;
      });
      for (let i = 0; i < pending.length; i++) {
        const it = pending[i];
        try {
          const execute = await prepared[i];
          await execute();
        } catch (err) {
          err.message = `${it.label || it.src} — ${err.message}`;
          throw err;
        }
        it.done = it.executed = true;
        render();
      }

      if (s.task) {
        s.taskStarted = true;                        // THE BAR NOW FOLLOWS REPORT()
        await s.task({
          report(fraction) {
            s.fraction = Math.max(s.fraction, Math.min(1, fraction));
            render();
          },
        });
      }
      s.state = 'done';
      s.fraction = 1;
      render();
      if (s !== steps[last] && stepPauseMs) {
        await new Promise((r) => setTimeout(r, stepPauseMs));
      }
    }

    // LOOP WITH RETRY ON THE FAILED STEP
    for (const s of steps) {
      for (;;) {
        try {
          await runStep(s);
          break;
        } catch (err) {
          console.error('[Preloader]', err);
          s.state = 'error';
          render();
          await new Promise((res) => { });
        }
      }
    }

    ui.root.classList.add('pl-out');
    ui.root.remove();
    onComplete();
  }

  window.Preloader = { run };
})();