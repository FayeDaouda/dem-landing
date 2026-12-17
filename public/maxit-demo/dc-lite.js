// Mini-moteur de la démo : affiche les écrans de la maquette (fichiers
// .dc.html) tels quels — {{trous}}, <sc-for>, <sc-if>, onClick/onInput et
// class Component extends DCLogic — et enchaîne les écrans par leurs liens.
// Le DOM est mis à jour sur place (pas reconstruit), pour que les animations
// ne se rejouent pas à chaque toucher et que le champ de recherche garde le
// focus.
(function () {
  const BASE = '/maxit-demo/screens/';
  const FIRST = 'Main';
  const W = 390, H = 844;
  const cache = new Map();
  const stage = document.getElementById('stage');
  const badge = document.getElementById('demo-badge');
  let current = null; // { name, comp, root }

  // ── Langue (français / wolof) ───────────────────────────────────────────
  // Les écrans restent écrits en français ; en wolof, chaque texte et chaque
  // attribut lisible est traduit au rendu (dictionnaire i18n-wo.js).
  const LANG_KEY = 'dem_maxit_demo_lang';
  const TR_ATTRS = new Set(['placeholder', 'aria-label', 'title', 'alt']);
  const getLang = () => { try { return localStorage.getItem(LANG_KEY) === 'wo' ? 'wo' : 'fr'; } catch (_) { return 'fr'; } };
  const T = (s) => (getLang() === 'wo' && window.DEMO_WO ? window.DEMO_WO.toWolof(s) : s);
  function applyLang() {
    const wo = getLang() === 'wo';
    document.documentElement.lang = wo ? 'wo' : 'fr';
    document.title = T('DEM dans Max it — démo');
    const text = document.getElementById('demo-badge-text');
    if (text) text.textContent = T('Démo · aucune vraie course');
    document.querySelectorAll('[data-demo-lang]').forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute('data-demo-lang') === (wo ? 'wo' : 'fr'))));
    if (current && current.comp.__render) current.comp.__render();
  }
  window.DEMO_LANG = {
    get: getLang,
    set(lang) { try { localStorage.setItem(LANG_KEY, lang === 'wo' ? 'wo' : 'fr'); } catch (_) { /* navigation privée */ } applyLang(); },
  };
  document.querySelectorAll('[data-demo-lang]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); window.DEMO_LANG.set(b.getAttribute('data-demo-lang')); }));

  class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(patch) {
      const next = typeof patch === 'function' ? patch(this.state) : patch;
      this.state = Object.assign({}, this.state, next);
      if (this.__render) this.__render();
    }
  }

  // ── Chargement d'un écran ───────────────────────────────────────────────
  const escapeHtml = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const looseRe = (text) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '[\\s\\u00A0\\u202F]'), 'g');

  async function source(name) {
    if (!cache.has(name)) cache.set(name, fetch(BASE + name + '.dc.html').then((r) => { if (!r.ok) throw new Error(name); return r.text(); }));
    let text = await cache.get(name);
    for (const [from, to] of window.DEMO.replacements(name)) text = text.replace(looseRe(from), escapeHtml(to));
    return text;
  }

  function parse(text) {
    const doc = new DOMParser().parseFromString(text, 'text/html');
    const xdc = doc.querySelector('x-dc');
    const helmet = xdc.querySelector('helmet');
    const head = helmet ? Array.from(helmet.children) : [];
    if (helmet) helmet.remove();
    const script = doc.querySelector('script[data-dc-script]');
    const Component = new Function('DCLogic', 'DEMO', (script ? script.textContent : 'class Component extends DCLogic { renderVals() { return {}; } }') + '\nreturn Component;')(DCLogic, window.DEMO);
    return { head, template: xdc, Component };
  }

  // ── Trous {{…}} ─────────────────────────────────────────────────────────
  function resolve(expr, scope) {
    const e = expr.trim();
    if (e === 'true') return true;
    if (e === 'false') return false;
    if (e === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(e)) return Number(e);
    let v = scope;
    for (const k of e.split('.')) { if (v == null) return undefined; v = v[k]; }
    return v;
  }
  const HOLE = /\{\{([^}]+)\}\}/g;
  const fill = (str, scope) => str.replace(HOLE, (_, e) => { const v = resolve(e, scope); return v == null ? '' : String(v); });
  const single = (str) => { const m = str.trim().match(/^\{\{([^}]+)\}\}$/); return m ? m[1] : null; };

  // Construit l'arbre rendu (détaché) à partir du modèle
  function build(node, scope, out) {
    for (const child of node.childNodes) {
      if (child.nodeType === 3) { out.appendChild(document.createTextNode(T(fill(child.nodeValue, scope)))); continue; }
      if (child.nodeType !== 1) continue;
      const tag = child.localName;
      if (tag === 'sc-for') {
        const list = resolve(single(child.getAttribute('list') || '') || '', scope) || [];
        const as = child.getAttribute('as') || 'item';
        for (const item of list) build(child, Object.assign({}, scope, { [as]: item }), out);
        continue;
      }
      if (tag === 'sc-if') {
        if (resolve(single(child.getAttribute('value') || '') || 'false', scope)) build(child, scope, out);
        continue;
      }
      const el = child.namespaceURI === 'http://www.w3.org/1999/xhtml'
        ? document.createElement(tag) : document.createElementNS(child.namespaceURI, child.tagName);
      for (const a of Array.from(child.attributes)) {
        if (a.name.startsWith('hint-')) continue;
        if (a.name.startsWith('on')) {
          const fn = resolve(single(a.value) || '', scope);
          if (typeof fn === 'function') (el.__h = el.__h || {})[a.name.slice(2)] = fn;
          continue;
        }
        el.setAttribute(a.name, TR_ATTRS.has(a.name) ? T(fill(a.value, scope)) : fill(a.value, scope));
      }
      build(child, scope, el);
      out.appendChild(el);
    }
    return out;
  }

  // ── Mise à jour sur place ───────────────────────────────────────────────
  function morph(from, to) {
    if (from.nodeType !== to.nodeType || from.nodeName !== to.nodeName) { from.replaceWith(to); return; }
    if (from.nodeType === 3) { if (from.nodeValue !== to.nodeValue) from.nodeValue = to.nodeValue; return; }
    for (const a of Array.from(from.attributes)) if (!to.hasAttribute(a.name)) from.removeAttribute(a.name);
    for (const a of Array.from(to.attributes)) if (from.getAttribute(a.name) !== a.value) from.setAttribute(a.name, a.value);
    from.__h = to.__h;
    const a = Array.from(from.childNodes), b = Array.from(to.childNodes);
    for (let i = 0; i < b.length; i++) { if (i < a.length) morph(a[i], b[i]); else from.appendChild(b[i]); }
    for (let i = b.length; i < a.length; i++) a[i].remove();
  }

  // ── Navigation ──────────────────────────────────────────────────────────
  function screenFromHash() {
    const n = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    return /^[A-Za-z]+$/.test(n) ? n : FIRST;
  }
  function go(name) {
    if (screenFromHash() === name) show(name); else location.hash = '#/' + name;
  }

  async function show(name) {
    let parsed;
    try { parsed = parse(await source(name)); } catch (_) { if (name !== FIRST) return go(FIRST); return; }
    document.querySelectorAll('[data-screen-head]').forEach((n) => n.remove());
    for (const h of parsed.head) {
      if (h.localName === 'link' && document.querySelector(`link[href="${h.getAttribute('href')}"]`)) continue;
      const copy = h.cloneNode(true);
      copy.setAttribute('data-screen-head', '');
      document.head.appendChild(copy);
    }
    const comp = new parsed.Component({});
    const root = document.createElement('div');
    root.className = 'screen';
    const render = () => {
      const vals = Object.assign({}, comp.props, comp.renderVals ? comp.renderVals() : {});
      const next = build(parsed.template, vals, document.createElement('div'));
      if (!root.firstChild) { while (next.firstChild) root.appendChild(next.firstChild); return; }
      morph(root, Object.assign(next, { className: 'screen' }));
    };
    comp.__render = render;
    render();
    stage.replaceChildren(root, badge);
    current = { name, comp, root };
    window.scrollTo(0, 0);
  }

  // Un seul écouteur par type d'événement : le gestionnaire le plus proche,
  // puis le lien vers un autre écran (attendu si le gestionnaire renvoie une promesse)
  function handler(el, type) {
    for (let n = el; n && n !== stage; n = n.parentNode) if (n.__h && n.__h[type]) return n.__h[type];
    return null;
  }
  stage.addEventListener('click', async (e) => {
    const link = e.target.closest && e.target.closest('a[href]');
    if (link) e.preventDefault();
    const fn = handler(e.target, 'click');
    let res;
    if (fn) res = fn(e);
    if (!link) return;
    const href = link.getAttribute('href') || '';
    const m = href.match(/^([A-Za-z]+)\.dc\.html$/);
    if (!m || res === false) return;
    if (res && typeof res.then === 'function') {
      link.style.opacity = '.6';
      try { await res; } catch (_) { /* on continue quand même */ }
    }
    go(m[1]);
  });
  for (const type of ['input', 'change', 'keydown']) {
    stage.addEventListener(type, (e) => { const fn = handler(e.target, type); if (fn) fn(e); });
  }

  // ── Mise à l'échelle sur téléphone et ordinateur ────────────────────────
  function fit() {
    const s = Math.min(window.innerWidth / W, window.innerHeight / H, 1.25);
    stage.style.transform = `translate(-50%, -50%) scale(${s})`;
  }
  window.addEventListener('resize', fit);
  window.addEventListener('hashchange', () => show(screenFromHash()));
  fit();
  applyLang();
  show(screenFromHash());
})();
