/*!
 * Preloader multi-étapes — sans dépendance
 *
 * Configuration : une liste de catégories, chacune = une étape (« Step i/N : label »).
 *   { label, inline?, maxConcurrent?, files: [ 'chemin' | { src, inline?, label? } ], task? }
 *
 * Aucune détection de type de fichier. Chaque fichier est traité de l'une de ces trois façons :
 *   (rien)            préchargé : téléchargé dans le cache du navigateur, rien n'est conservé ni intégré ;
 *                     l'application y fait référence ensuite (<script src>, import(), fetch(), url()…).
 *   inline: true      fichier JavaScript téléchargé puis exécuté dans la page, dans l'ordre déclaré.
 *   inline: 'module'  module ES préchargé (modulepreload) puis importé, dans l'ordre déclaré.
 * `inline` peut être posé sur la catégorie (valeur par défaut de ses fichiers) ou sur chaque fichier
 * (la valeur du fichier l'emporte). Seuls les fichiers JS peuvent être intégrés de cette façon.
 *
 * Requêtes simultanées :
 *   maxConcurrent  nombre maximal de requêtes HTTP en même temps (défaut : 6). Les fichiers au-delà
 *                  attendent leur tour, dans l'ordre déclaré. S'applique à tout : sondage de taille (HEAD),
 *                  téléchargements, modulepreload. Se règle globalement dans la configuration passée à run(),
 *                  et peut être surchargé par catégorie (la valeur de la catégorie l'emporte).
 *                  Valeur ≥ 1 ; Infinity = pas de limite.
 *
 * Une catégorie peut aussi avoir une fonction `task({ report })` (exécutée après ses fichiers ; report(0..1) fait avancer la barre).
 */
(() => {
  'use strict';

  const DEFAULT_MAX_CONCURRENT = 6;                 // limite usuelle des navigateurs par hôte en HTTP/1.1
  
  const abs = (u) => new URL(u, document.baseURI).href;
  const noop = () => {};
  const fmtBytes = (n) => n >= 1048576 ? new Intl.NumberFormat(language_preload, {maximumFractionDigits: 1}).format(n / 1048576) + ' '+translations.MB[language_preload] : Math.max(1, Math.round(n / 1024)) + ' '+translations.KB[language_preload];

  // Limiteur de concurrence : limit(fn) lance fn() dès qu'un emplacement est libre (file d'attente FIFO)
  function createLimiter(max) {
    const n = Number(max);
    const cap = n >= 1 ? Math.floor(n) : DEFAULT_MAX_CONCURRENT;   // valeur invalide → défaut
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

  /* ---------- Téléchargement avec progression en octets ----------
   * keep = true : renvoie le texte ; sinon le contenu est jeté (il reste dans le cache du navigateur).
   * limit : limiteur de concurrence du step en cours. */
  function download(item, limit, keep = false) {
    return limit(async () => {
      const res = await fetch(item.src);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      item.total = Number(res.headers.get('Content-Length')) || item.total;
      if (!res.body) {                               // pas de streaming : tout ou rien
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

  // Balise <script> classique (sans progression d'octets) : repli si le CORS bloque fetch()
  const scriptViaTag = (src) => new Promise((resolve, reject) => {
    const el = Object.assign(document.createElement('script'), { src, async: false });
    el.onload = () => resolve();
    el.onerror = () => reject(new Error('Error'));
    document.head.appendChild(el);
  });

  /* ---------- Préparation d'un fichier : télécharge, puis renvoie la fonction d'intégration ---------- */
  async function prepare(item, limit) {
    // Module ES intégré : préchargement natif (compté dans la limite), puis import à l'exécution
    if (item.inline === 'module') {
      const href = abs(item.src);
      await limit(() => new Promise((resolve) => {
        const link = document.createElement('link');
        link.rel = 'modulepreload';
        link.href = href;
        if (item.crossOrigin) link.crossOrigin = item.crossOrigin;
        link.onload = link.onerror = () => resolve();   // une erreur sera signalée par l'import()
        document.head.appendChild(link);
      }));
      return async () => { await import(/* @vite-ignore */ href); }; 
    }

    // Script intégré : exécuté dans la page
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
        item.loaded = item.total = 0;                // repli : <script src>
        return () => scriptViaTag(item.src);
      }
    }

    // Simple préchargement : le fichier atterrit dans le cache du navigateur, sans rien conserver
    try {
      await download(item, limit);
    } catch (err) {
      if (!(err instanceof TypeError)) throw err;    // erreur réseau/CORS uniquement (pas un HTTP 404, etc.)
      item.loaded = item.total = 0;                  // repli : requête opaque, sans progression, qui remplit aussi le cache
      await limit(() => fetch(item.src, { mode: 'no-cors' }));
    }
    return noop;
  }

  /* ---------- Interface ---------- */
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

  /* ---------- Exécution ---------- */
  async function run(config) {
    const {
      categories,
      steps: stepsAlias,
      onProgress = noop,
      onComplete = noop,
      fadeMs = 350,
      stepPauseMs = 250,   // pause après un step, pour laisser voir la barre à 100 %
      maxConcurrent = DEFAULT_MAX_CONCURRENT,   // requêtes simultanées (surchargeable par catégorie)
    } = config;

    const defs = categories || stepsAlias || [];
    const steps = defs.map((d) => ({
      ...d,
      state: 'pending',
      fraction: 0,
      items: (d.files || d.items || []).map((it) => {
        const o = typeof it === 'string' ? { src: it } : it;
        return { ...o, inline: o.inline ?? d.inline ?? false, loaded: 0, total: 0, done: false, executed: false };
      }),
    }));

    const ui = buildUI(steps);
    ui.title.textContent = translations.PRELOAD_TITLE[language_preload];
    steps.forEach((s, i) => { ui.rows[i].label.textContent = translations.STEP[language_preload]+` ${i + 1}/${steps.length} : ${s.label[language_preload]}`; });

    // Avancement d'un step pondéré par le poids (octets) de ses fichiers :
    // un fichier de 2 Mo pèse 20 fois plus dans la barre qu'un fichier de 100 Ko.
    function stepFraction(s) {
      const known = s.items.filter((it) => it.total > 0).map((it) => it.total);
      const avg = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1;
      let done = 0, all = 0;
      for (const it of s.items) {
        const w = it.total > 0 ? it.total : it.done ? (it.loaded || avg) : avg;  // poids inconnu : moyenne des autres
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
        // Seul le step en cours est visible. Un step terminé reste affiché à 100 % jusqu'au démarrage du suivant
        // (ou pendant le fondu de sortie s'il est le dernier), pour qu'on voie la barre arriver au bout.
        row.li.hidden = !(s.state === 'active' || s.state === 'error' || (s.state === 'done' && (i === last || steps[i + 1].state === 'pending')));
        row.li.dataset.state = s.state;
        row.bar.style.transform = `scaleX(${s.fraction})`;
        const bytes = s.items.reduce((a, it) => a + it.loaded, 0);
        row.stat.textContent = s.state === 'pending' ? '' : s.state === 'error' ? 'Échec'
          : (s.items.length && bytes ? fmtBytes(bytes) + ' · ' : '') + Math.round(s.fraction * 100) + ' %';
      });
      onProgress(steps);
    }

    // Pré-vol : récupère la taille de chaque fichier (HEAD) pour que la barre soit pondérée dès le début.
    // Ces requêtes passent aussi par le limiteur ; le délai de 4 s ne démarre qu'une fois la requête lancée.
    async function probeSizes(items, limit) {
      await Promise.all(items.map((it) => limit(async () => {
        if (it.total > 0) return;
        const ctl = new AbortController();
        const t = setTimeout(() => ctl.abort(), 4000);
        try {
          const res = await fetch(it.src, { method: 'HEAD', signal: ctl.signal });
          if (res.ok) it.total = Number(res.headers.get('Content-Length')) || 0;
        } catch (_) { /* taille inconnue : sera connue à la réponse du GET */ }
        clearTimeout(t);
      })));
    }

    async function runStep(s) {
      s.state = 'active';
      render();

      // Un limiteur par step (les steps s'exécutent l'un après l'autre) : maxConcurrent de la catégorie, sinon global
      const limit = createLimiter(s.maxConcurrent ?? maxConcurrent);

      // 1) Téléchargement en parallèle (dans la limite), 2) intégration dans l'ordre déclaré (dépendances entre scripts)
      const pending = s.items.filter((it) => !it.executed);
      await probeSizes(pending, limit);
      pending.forEach((it) => { it.loaded = 0; it.onchange = render; });
      const prepared = pending.map((it) => {
        const p = prepare(it, limit);
        p.catch(noop);                               // évite l'« unhandled rejection » si un item plus tôt échoue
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
        s.taskStarted = true;                        // la barre suit désormais report()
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

    // Boucle avec reprise sur l'étape en échec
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