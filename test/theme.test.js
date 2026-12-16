'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const ROOT = path.join(__dirname, '..');
const themeSource = fs.readFileSync(path.join(ROOT, 'js', 'theme.js'), 'utf8');

function creerPage(themeEnregistre, modeSombreSysteme) {
  const attributs = {};
  const listeners = new Map();
  const ecouteursSysteme = [];
  let stockage = themeEnregistre;
  const racine = {
    setAttribute(nom, valeur) { attributs[nom] = valeur; },
    removeAttribute(nom) { delete attributs[nom]; },
    getAttribute(nom) { return Object.hasOwn(attributs, nom) ? attributs[nom] : null; }
  };
  const meta = {
    content: '',
    setAttribute(nom, valeur) { if (nom === 'content') this.content = valeur; }
  };
  const media = {
    matches: modeSombreSysteme,
    addEventListener(type, callback) { if (type === 'change') ecouteursSysteme.push(callback); }
  };
  const fenetre = {
    localStorage: {
      getItem() { return stockage; },
      setItem(_cle, valeur) { stockage = valeur; }
    },
    matchMedia() { return media; },
    addEventListener(type, callback) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(callback);
    },
    dispatchEvent(event) {
      (listeners.get(event.type) || []).forEach((callback) => callback(event));
      return true;
    },
    CustomEvent: function CustomEvent(type, init) { this.type = type; this.detail = init.detail; }
  };
  const document = {
    documentElement: racine,
    querySelector(selector) { return selector === 'meta[name="theme-color"]' ? meta : null; }
  };

  vm.runInNewContext(themeSource, { window: fenetre, document }, { filename: 'theme.js' });
  return {
    window: fenetre,
    root: racine,
    media,
    meta,
    ecouteursSysteme,
    getStockage() { return stockage; }
  };
}

test('toutes les pages initialisent le thème partagé avant leur CSS', () => {
  const pages = fs.readdirSync(ROOT).filter((nom) => nom.endsWith('.html'));
  assert.ok(pages.length > 0, 'aucune page HTML à vérifier');

  for (const nom of pages) {
    const html = fs.readFileSync(path.join(ROOT, nom), 'utf8');
    const initialisation = html.indexOf('js/theme.js');
    const feuillePrincipale = html.indexOf('css/style.css');
    assert.ok(initialisation >= 0, `${nom} ne charge pas le gestionnaire de thème`);
    assert.ok(feuillePrincipale >= 0, `${nom} ne charge pas la feuille commune`);
    assert.ok(initialisation < feuillePrincipale, `${nom} charge le thème après le CSS`);
  }

  const serviceWorker = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.match(serviceWorker, /CACHE_NAME\s*=\s*["']sunupermis-v\d+["']/);
  assert.match(serviceWorker, /"js\/theme\.js"/);
});

test('le choix clair reste prioritaire sur un système configuré en sombre entre les pages', () => {
  const pageClair = creerPage('', true);
  assert.equal(pageClair.root.getAttribute('data-theme'), null);
  assert.equal(pageClair.window.SunuPermisTheme.getTheme(), 'light');
  assert.equal(pageClair.meta.content, '#10332B');

  pageClair.window.SunuPermisTheme.toggle();
  assert.equal(pageClair.getStockage(), 'dark');
  const pageSuivanteSombre = creerPage(pageClair.getStockage(), false);
  assert.equal(pageSuivanteSombre.root.getAttribute('data-theme'), 'dark');

  pageSuivanteSombre.window.SunuPermisTheme.setTheme('light');
  const pageSuivanteClaire = creerPage(pageSuivanteSombre.getStockage(), true);
  assert.equal(pageSuivanteClaire.root.getAttribute('data-theme'), null);
  assert.equal(pageSuivanteClaire.window.SunuPermisTheme.getTheme(), 'light');
});

test('les changements de thème sont synchronisés entre onglets et suivent le système sans préférence enregistrée', () => {
  const page = creerPage(null, false);
  assert.equal(page.root.getAttribute('data-theme'), null);

  page.media.matches = true;
  page.ecouteursSysteme.forEach((callback) => callback());
  assert.equal(page.root.getAttribute('data-theme'), 'dark');
  assert.equal(page.meta.content, '#0E1512');

  page.window.localStorage.setItem('sp_theme', 'light');
  page.window.dispatchEvent({ type: 'storage', key: 'sp_theme' });
  assert.equal(page.root.getAttribute('data-theme'), null);

  page.media.matches = false;
  page.ecouteursSysteme.forEach((callback) => callback());
  assert.equal(page.root.getAttribute('data-theme'), null, 'la préférence explicite ne doit pas suivre le système');
});
