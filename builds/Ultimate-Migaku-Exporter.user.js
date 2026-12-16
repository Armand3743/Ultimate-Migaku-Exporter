// ==UserScript==
// @name        Ultimate Migaku Exporter
// @namespace   http://tampermonkey.net/
// @match       https://study.migaku.com/*
// @grant       GM_getResourceURL
// @run-at      document-idle
// @version     1.0.0
// @author      Armand3743
// @description Export Migaku Memory decks to Anki (.apkg) with media and review history, or save wordlists as TXT and CSV.
// @require     data:application/javascript,%3BglobalThis.setImmediate%3DsetTimeout%3B
// @require     https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.13.0/sql-wasm.js
// @require     https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js
// @downloadURL https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.user.js
// @updateURL   https://github.com/Armand3743/Ultimate-Migaku-Exporter/releases/latest/download/Ultimate-Migaku-Exporter.user.js
// ==/UserScript==

(function(){
'use strict';
if(document.getElementById('mgkExportUI') || document.getElementById('mgkFab')) return;
const UMTPlatform = Object.freeze({wasmURL: "https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.13.0/sql-wasm.wasm"});

/* Optional cosmetic supporter recognition. No network calls or export gates. */
const UMETSupporter = (() => {
  // Public configuration only. Keep the signing private key outside this project.
  const productionKey = {"kty":"EC","crv":"P-256","x":"LEJ-SIw5KaO-0PtC0XVq1y8jiYDhpi5karQ4v-mojqo","y":"QWHHHoCmKzY9Y7vtW2d-vVfnEJbOEp2BDtIHxtQNUus","ext":true,"key_ops":["verify"]};
  const config = Object.freeze({ kofiUrl: 'https://ko-fi.com/armand3743#checkoutModal', publicKey: Object.freeze(productionKey) });
  const storageKey = 'umet-supporter-receipt-v1';
  function bytes(s) {
    if (!/^[A-Za-z0-9_-]+$/.test(s)) throw Error('Invalid code');
    return Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')), c=>c.charCodeAt(0));
  }
  async function verify(code, key=config.publicKey) {
    try {
      if (!key || !globalThis.crypto?.subtle || typeof code!=='string' || code.length>2048) return false;
      const [version,body,signature,...extra]=code.trim().split('.');
      if(version!=='umet1'||extra.length||!body||!signature)return false;
      const raw=bytes(body),sig=bytes(signature);
      if(sig.length!==64)return false;
      const claims=JSON.parse(new TextDecoder().decode(raw));
      if(claims.aud!=='ultimate-migaku-export-tool'||claims.kind!=='supporter'||typeof claims.id!=='string'||!Number.isSafeInteger(claims.issuedAt))return false;
      const imported=await crypto.subtle.importKey('jwk',key,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
      return await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},imported,sig,raw);
    } catch { return false; }
  }
  function donationUrl(value) {
    return typeof value==='string' && /^https:\/\/ko-fi\.com\/[a-zA-Z0-9_-]+\/?(?:#checkoutModal)?$/.test(value) ? value : '';
  }
  function mount(modal, settings=config) {
    const credit=modal.querySelector('.mgk-credit');
    if(!credit || modal.querySelector('#umetSupporterSection'))return;
    const url=donationUrl(settings.kofiUrl),key=settings.publicKey;
    // Keep the support entry visible even before Ko-fi is configured.
    const section=document.createElement('div');section.id='umetSupporterSection';
    const badge=document.createElement('button');badge.type='button';badge.id='umetSupporterBadge';badge.setAttribute('aria-label','Donator');badge.hidden=true;badge.innerHTML='<svg class="umet-donator-emblem" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true" focusable="false"><path d="M16 1.5 22 4.7 28.1 5.7 29.3 13 27 21.3 21.5 27 16 30.5 10.5 27 5 21.3 2.7 13 3.9 5.7 10 4.7Z" fill="#9e3c36" stroke="#ffcd83" stroke-width="1.25" stroke-linejoin="round"/><path d="M16 3 26.9 6.9 25 14.8 16 17 6.7 14.8 5.1 6.9Z" fill="#f3a347"/><path d="M16 17 25 14.8 25.8 20.5 21 25.9 16 29Z" fill="#d33b62"/><path d="M16 17 6.7 14.8 6.2 20.5 11 25.9 16 29Z" fill="#a34074"/><path d="M16 23.2 9.7 17.1c-4.1-4 1.4-9.3 5.1-5.8l1.2 1.2 1.2-1.2c3.7-3.5 9.2 1.8 5.1 5.8Z" fill="#fff5df" stroke="#a64a42" stroke-width=".65" stroke-linejoin="round"/><path d="m23.5 3.7.9 2.7 2.7.9-2.7.9-.9 2.7-.9-2.7-2.7-.9 2.7-.9Z" fill="#fff5df"/></svg><span>Donator</span>';const tip=document.createElement('span');tip.id='umetDonatorTip';tip.setAttribute('role','status');tip.hidden=true;tip.textContent='Thanks for your support! ❤️';badge.append(tip);
    let tipTimer;const hideTip=()=>{clearTimeout(tipTimer);tip.hidden=true;};
    badge.addEventListener('click',()=>{clearTimeout(tipTimer);tip.hidden=false;tipTimer=setTimeout(hideTip,3000);});
    badge.addEventListener('keydown',e=>{if(e.key==='Escape'){hideTip();e.stopPropagation();}});
    badge.addEventListener('blur',hideTip);section.append(badge);
    const details=document.createElement('div');details.id='umetSupporterPanel';details.hidden=true;
    const toggle=document.createElement('button');toggle.type='button';toggle.id='umetSupporterToggle';toggle.textContent='☕ Support on Ko-fi';toggle.setAttribute('aria-controls',details.id);toggle.setAttribute('aria-expanded','false');
    toggle.addEventListener('click',()=>{details.hidden=!details.hidden;toggle.setAttribute('aria-expanded',String(!details.hidden));});
    section.append(toggle);
    if(url){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='Donate on Ko-fi ↗';details.append(a);}
    const help=document.createElement('p');help.textContent=url?'Enjoying UME? A small tip helps keep the project growing. Every bit of support means a lot! ❤️':'Ko-fi is coming soon! Thanks for your interest in supporting UME. ❤️';details.append(help);
    let guide;
    if(key){guide=document.createElement('p');guide.textContent='Already donated? Message me on Ko-fi to receive your Donator code, then redeem it below.';details.append(guide);}
    else if(url){const guide=document.createElement('p');guide.textContent='Donator badge redemption is coming soon.';details.append(guide);}
    section.append(details);credit.after(section);
    if(!key)return;
    const input=document.createElement('input');input.className='mgk-input';input.placeholder='Supporter code';input.setAttribute('aria-label','Supporter code');input.maxLength=2048;input.autocomplete='off';details.append(input);
    const apply=document.createElement('button');apply.type='button';apply.className='mgk-text-button';apply.textContent='Redeem code';details.append(apply);
    const remove=document.createElement('button');remove.type='button';remove.className='mgk-text-button';remove.textContent='Remove badge';details.append(remove);
    const status=document.createElement('div');status.setAttribute('role','status');details.append(status);
    let revision=0;
    const show=valid=>{
      badge.hidden=!valid;remove.hidden=!valid;if(!valid&&!tip.hidden)hideTip();
      input.hidden=valid;apply.hidden=valid;
      if(guide)guide.hidden=valid;
      help.textContent=valid?'Thank you for your support! ❤️':(url?'Enjoying UME? A small tip helps keep the project growing. Every bit of support means a lot! ❤️':'Ko-fi is coming soon! Thanks for your interest in supporting UME. ❤️');
      toggle.textContent=valid?'☕ Support again':'☕ Support on Ko-fi';
    };
    show(false);
    // A late asynchronous restore must never undo a newer redeem or removal.
    try{
      const saved=localStorage.getItem(storageKey)||'';
      const current=revision;
      void verify(saved,key).then(valid=>{if(revision===current)show(valid);});
    }catch{}
    apply.addEventListener('click',async()=>{
      const current=++revision,code=input.value.trim();
      apply.disabled=true;
      status.textContent='Verifying code…';
      const valid=await verify(code,key);
      if(revision!==current)return;
      apply.disabled=false;
      if(!valid){status.textContent='Code could not be verified.';return;}
      try{
        localStorage.setItem(storageKey,code);show(true);input.value='';status.textContent='';
      }catch{status.textContent='Unable to save code in this browser.';}
    });
    remove.addEventListener('click',()=>{
      ++revision;apply.disabled=false;
      try{localStorage.removeItem(storageKey);}catch{status.textContent='Unable to remove the saved code in this browser.';return;}
      show(false);status.textContent='Supporter badge removed.';
    });
  }
  return Object.freeze({verify,mount});
})();

/*
 * Ultimate Migaku Exporter — developed and maintained by Armand3743.
 * Independent community project; not affiliated with or endorsed by Migaku.
 *
 * Third-party provenance and licensing (source-only notice):
 * Portions derive from SirOlaf/migaku-anki-exporter (MIT) and
 * wa-ra-ki/Migaku-Exporter (waraki). The latter repository has no visible
 * redistribution license at the time of this revision. Public redistribution
 * requires confirming permission for its contributions.
 * https://github.com/SirOlaf/migaku-anki-exporter
 * https://github.com/wa-ra-ki/Migaku-Exporter
 * The embedded Migaku Japanese note type was obtained from an Anki package;
 * review the applicable template license before public distribution. The
 * upstream Migaku-Anki-Addon repository is GPL-3.0 licensed:
 * https://github.com/migaku-official/Migaku-Anki-Addon
 * External sql.js and JSZip (MIT) dependencies retain their respective licenses.
 *
 * MIT License (original SirOlaf components)
 *
 * Copyright (c) 2025 SirOlaf
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

const CONFIG = {
  STATUS_ELEMENT_ID: "mgkexporterStatusMessage",
  MEDIA_STORE_NAME: "mediacache",
  FAB_ID: "mgkFab",
  MODAL_ID: "mgkExportUI",
  HIDDEN_SELECTION_ID: "mgkDeckSelectHidden",
  MAPPING_STORAGE_KEY: "umet_to_anki_mappings_v1",
  SETTINGS_STORAGE_KEY: "umet_exporter_settings_v1",

  MIGAKU_FIELDS: [
    "Word",
    "Sentence",
    "Translated Sentence",
    "Definitions",
    "Example Sentences",
    "Notes",
    "Images",
    "Sentence Audio",
    "Word Audio",
  ],

  FORBIDDEN_PATTERNS: /\b(migaku|academy|fundamentals|course|lesson)\b/i,

  PERFORMANCE: {
    saver: { start: 3, max: 3, cards: 8, images: 1 },
    balanced: { start: 5, max: 5, cards: 16, images: 2 },
    turbo: { start: 5, max: 12, cards: 24, images: 2 },
    maximum: { start: 5, max: 20, cards: 32, images: 3 },
  },
  PRESETS: {
    smaller: {
      imageMaxDimension: 800,
      imageQuality: 0.7,
      audioSampleRate: 16000,
      maxMediaSizeMB: 3,
      enableImageConversion: true,
      enableAudioConversion: true,
      label: "Smaller file size",
    },
    normal: {
      imageMaxDimension: 1024,
      imageQuality: 0.85,
      audioSampleRate: 22050,
      maxMediaSizeMB: 10,
      enableImageConversion: true,
      enableAudioConversion: true,
      label: "Normal",
    },
    better: {
      imageMaxDimension: 2048,
      imageQuality: 0.95,
      audioSampleRate: 44100,
      maxMediaSizeMB: 50,
      enableImageConversion: false,
      enableAudioConversion: false,
      label: "Better quality",
    },
  },
};

// Browser primitives and preference persistence. Preserve the existing public
// method contracts and storage keys so upgrades do not reset user preferences.
const Utils = {
  log(...values) { console.log("[Migaku Export]", ...values); },
  setStatus(message, color = "") {
    try {
      const node = document.getElementById(CONFIG.STATUS_ELEMENT_ID);
      if (node) {
        node.innerText = message;
        if (color) node.style.color = color;
        const tones = {'#10b981':'success', '#ef4444':'error', '#f59e0b':'warning'};
        node.dataset.tone = tones[color] ?? 'neutral';
      }
      if (QuickExport.quickActive && message !== 'Idle') UI.showQuickStatus(message, color);
      this.log(message);
    } catch (failure) { console.warn('Exporter status update failed', failure); }
  },
  safeGetElement(id) { return document.getElementById(id); },
  safeAddListener(target, type, listener, options) {
    try {
      const node = typeof target === 'string' ? document.querySelector(target) : target;
      if (node?.addEventListener) node.addEventListener(type, listener, options);
    } catch (failure) { console.warn('Could not attach exporter listener', failure); }
  },
  createUUID() { return crypto.randomUUID(); },
  sleep(duration) { return new Promise(done => setTimeout(done, duration)); },
  formatBytes(amount) {
    if (!Number.isFinite(amount) || amount <= 0) return '0 B';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let index = 0, value = amount;
    while (value >= 1024 && index < units.length - 1) { value /= 1024; index++; }
    return Number(value.toFixed(2)) + ' ' + units[index];
  }
};
const PreferenceStore = {
  read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key) ?? '{}');
      return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
    } catch { return {}; }
  },
  write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (error) { console.warn('Unable to persist exporter preference', error); return false; }
  }
};
const Storage = {
  loadSettings() { return PreferenceStore.read(CONFIG.SETTINGS_STORAGE_KEY); },
  saveSettings(delta) { PreferenceStore.write(CONFIG.SETTINGS_STORAGE_KEY, {...this.loadSettings(), ...delta}); },
  loadMappings() { return PreferenceStore.read(CONFIG.MAPPING_STORAGE_KEY); },
  saveMappings(mapping) { PreferenceStore.write(CONFIG.MAPPING_STORAGE_KEY, mapping ?? {}); }
};

// Status display uses the existing theme's progress colors and node IDs.
const Progress = {
  _lastTick: 0,
  ensureUI() {
    const present = document.getElementById('mgkProgressContainer');
    if (present) return present;
    const owner = document.querySelector('#' + CONFIG.MODAL_ID + ' .mgk-controls');
    if (!owner) return null;
    const panel = document.createElement('div');
    panel.id = 'mgkProgressContainer';
    panel.style.marginTop = '14px';
    const labels = document.createElement('div');
    Object.assign(labels.style,{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'8px',fontSize:'0.95rem',color:'rgba(255,255,255,0.75)'});
    const message = document.createElement('div');
    message.id = 'mgkProgressLabel';
    message.textContent = 'Idle';
    const percent = document.createElement('div');
    percent.id = 'mgkProgressPercent';
    percent.textContent = '0%';
    labels.append(message,percent);
    const track = document.createElement('div');
    Object.assign(track.style,{height:'12px',background:'rgba(255,255,255,0.1)',borderRadius:'999px',overflow:'hidden',backdropFilter:'blur(10px)'});
    track.setAttribute('role','progressbar');
    track.setAttribute('aria-valuemin','0');
    track.setAttribute('aria-valuemax','100');
    track.setAttribute('aria-valuenow','0');
    track.setAttribute('aria-label','Export progress');
    const fill = document.createElement('div');
    fill.id = 'mgkProgressBar';
    Object.assign(fill.style,{height:'100%',width:'0%',background:'linear-gradient(90deg,#ff982d,#e91449)',transition:'width 260ms ease',borderRadius:'inherit'});
    track.append(fill); panel.append(labels,track); owner.append(panel);
    return panel;
  },
  show(label = 'Starting...', percent = 0) {
    const panel = this.ensureUI();
    if (panel) panel.style.display = 'block';
    this.set(percent,label);
  },
  hide() {
    const panel = document.getElementById('mgkProgressContainer');
    if (panel) panel.style.display = 'none';
    this.set(0,'Idle');
  },
  tick(percent,label) {
    const timestamp = performance.now();
    if (timestamp - this._lastTick < 125 && percent < 100) return;
    this._lastTick = timestamp;
    this.set(percent,label);
  },
  set(percent = 0,label = '') {
    this.ensureUI();
    const bounded = Math.min(100,Math.max(0,Number(percent)||0));
    const fill = document.getElementById('mgkProgressBar');
    const message = document.getElementById('mgkProgressLabel');
    const number = document.getElementById('mgkProgressPercent');
    if (fill) {
      fill.style.width = bounded + '%';
      fill.parentElement.setAttribute('aria-valuenow',String(Math.round(bounded)));
    }
    if (message) message.innerText = label;
    if (number) number.innerText = Math.round(bounded) + '%';
    if (label) Utils.setStatus(label);
  }
};

// media processing functions
const MediaProcessor = {
  // decompress gzip - needed for migaku's db format
  async decompressBlobGzip(blob) {
    const bytes = await new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    return new Uint8Array(bytes);
  },

  imageResizeToBlob(imgBlob, maxDim = 1024, quality = 0.85) {
    return new Promise((resolve) => {
      const img = new Image();
      const url = URL.createObjectURL(imgBlob);
      let canvas;
      let finished = false;
      const finish = (blob) => {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        URL.revokeObjectURL(url);
        img.onload = img.onerror = null;
        if (canvas) { canvas.width = 0; canvas.height = 0; }
        resolve(blob || null);
      };
      const timer = setTimeout(() => finish(null), 30000);
      img.onload = () => {
        try {
          const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
          canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
          canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
          canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
          canvas.toBlob(finish, 'image/jpeg', quality);
        } catch (_) { finish(null); }
      };
      img.onerror = () => finish(null);
      img.src = url;
    });
  },
};

// firebase auth to get media from migaku's servers
// A read-only adapter for existing IndexedDB stores. Never create missing
// databases, migrate their schema, or write to the user's learning data.
function readExistingStore(database, store, operation, fallback) {
  return new Promise(resolve => {
    let open;
    let connection;
    let finished = false;
    function finish(value) {
      if (finished) return;
      finished = true;
      if (connection) connection.close();
      resolve(value);
    }
    try { open = indexedDB.open(database); }
    catch { finish(fallback); return; }
    open.onupgradeneeded = () => {
      open.transaction.abort();
      finish(fallback);
    };
    open.onblocked = () => finish(fallback);
    open.onerror = () => finish(fallback);
    open.onsuccess = () => {
      connection = open.result;
      if (finished) { connection.close(); return; }
      if (!connection.objectStoreNames.contains(store)) { finish(fallback); return; }
      try {
        const tx = connection.transaction(store,'readonly');
        const request = operation(tx.objectStore(store));
        request.onsuccess = () => finish(request.result ?? fallback);
        request.onerror = () => finish(fallback);
        tx.onabort = () => finish(fallback);
      } catch { finish(fallback); }
    };
  });
}
const FirebaseAuth = {
  getFirebaseLocalStorageRows() {
    return readExistingStore('firebaseLocalStorageDb','firebaseLocalStorage',store=>store.getAll(),[]);
  },
  async exchangeRefreshToken(apiKey, refreshToken) {
    const endpoint = new URL('https://securetoken.googleapis.com/v1/token');
    endpoint.searchParams.set('key',apiKey);
    const form = new URLSearchParams();
    form.set('grant_type','refresh_token');
    form.set('refresh_token',refreshToken);
    const response = await fetch(endpoint.toString(),{method:'POST',body:form});
    if (!response.ok) throw new Error('Migaku session refresh failed');
    return response.json();
  },
  async getAccessToken() {
    const records = await this.getFirebaseLocalStorageRows();
    const session = records[0]?.value;
    if (!session?.apiKey || !session.stsTokenManager?.refreshToken)
      throw new Error('Firebase info missing (cannot fetch media).');
    const data = await this.exchangeRefreshToken(session.apiKey,session.stsTokenManager.refreshToken);
    const ttl = Number(data.expires_in);
    if (!data.access_token || !Number.isFinite(ttl) || ttl <= 0)
      throw new Error('Migaku session refresh returned an invalid token');
    return {token:data.access_token,expiresAt:Date.now()+Math.max(0,ttl-5)*1000};
  }
};

const DatabaseOps = {
  async loadRawSrsDatabaseBlob() {
    // openCursor cannot be used after the database is closed; copy the first
    // stored value with getAll(limit=1), without relying on a particular record key.
    const record = await readExistingStore('srs','data',store=>store.getAll(null,1),[]);
    if (!record[0]?.data) return null;
    try {
      return await MediaProcessor.decompressBlobGzip(new Blob([record[0].data],{type:'application/octet-stream'}));
    } catch (failure) {
      console.warn('Unable to read the compressed Migaku snapshot',failure);
      return null;
    }
  },
  rowArrayToObject(columns,values) {
    return Object.fromEntries(columns.map((key,index)=>[key,key==='del'?values[index]!==0:values[index]]));
  },
  sqlExecToObjects(table) {
    return table?.values.map(values=>this.rowArrayToObject(table.columns,values)) ?? [];
  },
  readRequiredRows(db,statement,parameters) {
    return this.sqlExecToObjects(db.exec(statement,parameters)[0]);
  },
  runQueryToObjects(db,statement,parameters) {
    try { return this.readRequiredRows(db,statement,parameters); }
    catch { return []; }
  },
  listDecks(db) { return this.runQueryToObjects(db,'SELECT id, lang, name, del FROM deck;'); },
  listCardsForDeck(db,id) { return this.readRequiredRows(db,'SELECT * FROM card WHERE deckId=?',[id]); },
  listReviewHistory(db) { return this.readRequiredRows(db,'SELECT * FROM review'); },
  listWordListForLanguage(db,language) {
    return this.runQueryToObjects(db,'SELECT dictForm, secondary, partOfSpeech, language, mod, serverMod, del, knownStatus, hasCard, tracked FROM WordList WHERE language=?',[language]);
  },
  readCardTypes(db) {
    const result = new Map();
    const rows = this.runQueryToObjects(db,'SELECT id, del, lang, name, config FROM card_type');
    for (const row of rows) {
      let configuration;
      try { configuration = JSON.parse(row.config); } catch { configuration = {}; }
      if (!configuration || typeof configuration !== 'object') configuration = {};
      const source = Array.isArray(configuration.fields) && configuration.fields.length ? configuration.fields : [null];
      configuration.fields = source.map((field,index)=>({name:field?.name || 'Field'+(index+1),type:field?.type || 'TEXT'}));
      result.set(row.id,{...row,config:configuration});
    }
    return result;
  }
};

// Fixed official Migaku Japanese note type extracted from the supplied APKG.
// Keep this JSON as TEXT: Anki field and template IDs are signed 64-bit integers.
const OFFICIAL_MIGAKU_MODEL_ID = 1797260460088;
const OFFICIAL_MIGAKU_MODELS_JSON = "{\"1797260460088\":{\"id\":1797260460088,\"name\":\"Migaku Japanese\",\"type\":0,\"mod\":1797272400,\"usn\":-1,\"sortf\":0,\"did\":null,\"tmpls\":[{\"name\":\"Standard\",\"ord\":0,\"qfmt\":\"<div class=\\\"migaku-header\\\">\\n    <svg class=\\\"migaku-logo\\\" width=\\\"30\\\" height=\\\"39\\\" viewBox=\\\"0 0 30 39\\\">\\n        <path fill-rule=\\\"evenodd\\\" clip-rule=\\\"evenodd\\\"\\n            d=\\\"M17.9 25.2947L18.1295 25.4774L18.6805 25.2947H18.956C19.0019 26.254 18.6346 27.2134 17.9918 27.8986C17.6981 28.2537 17.4067 28.6004 17.1201 28.9415C14.4933 32.0665 12.2661 34.7162 12.3903 39C12.3903 39 12.0689 37.2639 11.6557 35.1624C11.4433 34.5836 11.2718 33.9548 11.1 33.3253C10.4178 30.8245 9.73192 28.3106 6.46745 28.858C2.74843 29.3606 0.820054 28.4925 2.10563 25.249C0.661644 23.8747 1.51409 23.5681 2.03641 23.3803C2.27805 23.2934 2.44904 23.2319 2.28929 23.1018C0.178468 22.2675 0.981282 21.3969 1.54393 20.7868C1.87469 20.4281 2.12245 20.1594 1.6465 20.041C-0.235963 19.6298 -0.557358 18.7162 0.957793 17.2543C1.11403 17.0914 1.28714 16.9202 1.46697 16.7423C2.39695 15.8223 3.50664 14.7245 3.39122 13.6909C3.48305 12.3204 3.80444 10.9499 4.2636 9.62504C4.2636 9.53369 4.2636 9.4423 4.3095 9.35095C4.99822 7.66066 5.91649 6.10738 7.11022 4.69118C10.4619 0.396898 16.293 -1.15636 21.3894 0.89942H21.068V1.31058C21.068 1.76741 18.8182 2.90952 18.8182 2.90952L18.8641 2.95517H18.9559V3.00085H18.91L18.91 3.00088H18.8182L18.7723 3.04656L18.6805 3.00088H18.6346L18.5427 2.9552H18.6346L18.6805 2.90952L18.4968 2.86383L18.405 2.90952L18.4509 2.86383H18.3591H18.3132V2.81815L18.2673 2.86383H18.2673H18.1754L18.0836 2.9552H17.9459L17.9918 3.00088L17.9 2.9552L17.8081 3.00088V2.9552L17.7622 3.00088H17.6704L17.7163 3.04656L17.5786 3.00088L17.5327 3.09225H17.4408H17.3949H17.349H17.3031L17.3949 3.13794L17.2572 3.2293H17.2113L17.1194 3.27499H17.0735L17.1194 3.32067H17.0735L16.9817 3.41204H17.0735L16.8898 3.45772L16.9358 3.50341H16.844H16.8439V3.45772L16.6603 3.59477H16.5225V3.68614L16.3848 3.64046L16.4766 3.68614H16.3848H16.2471L16.2011 3.73183H16.1552H16.0634V3.82319H16.1093H16.1552L16.0634 3.86887H16.1552H16.2011L16.293 3.91458L16.3389 3.86887V3.96025L16.2471 4.00593L16.2011 3.96025H16.1093L16.0175 4.00593V4.05161L16.0634 4.00593V4.07118L15.9716 4.09728L16.006 4.13157L15.9716 4.14299H16.0175H16.1093L16.0634 4.18867L16.1552 4.23435H16.3389L16.5225 4.09728H16.6144L16.6603 3.91458L16.7062 4.14299H16.798L16.7521 4.23435L16.8898 4.41709L16.798 4.46276L16.8439 4.59983H17.0276L17.1194 4.50844H17.3031L17.4408 4.32573V4.18867H17.3949L17.5786 4.14299V4.09728L17.6245 4.14299L17.7163 4.09728H17.6245L17.7622 4.00593L17.6245 3.91458H17.5327L17.5786 3.64046L17.6245 3.68614L17.854 3.59477H17.9L18.1295 3.50341L18.0377 3.41204H18.1295V3.36635L18.2213 3.41204V3.36635H18.405L18.5427 3.41204L18.0836 3.68614L18.1754 3.82319L18.1295 3.96025L18.2673 4.00593H18.3591V4.05161L19.0019 4.00593V4.05161L19.2315 4.09728H18.956V4.18867L18.6346 4.14299L18.3591 4.18867L18.4509 4.32573H18.5427V4.50844L18.4509 4.55415L18.2673 4.41709H18.1754L18.0836 4.55415V4.78257H17.9918H17.9V4.82824L17.8081 4.87392L17.854 4.82824L17.7163 4.87392L17.5786 4.78257L17.0735 4.91959V4.96531L16.8439 4.82824L16.5225 4.87392L16.5684 4.82824H16.4307L16.3389 4.73689L16.3848 4.59983L16.6144 4.50844L16.5225 4.46276L16.6144 4.32573L16.293 4.41709L16.2011 4.78257H16.2471L16.293 4.82824H16.2011L16.3848 4.91959L16.2011 4.87392L16.1552 4.96531L16.1093 4.91959H15.9716L16.0175 4.96531H15.7879L15.6961 5.01098H15.6502L15.5584 5.05666L15.5124 4.96531L15.3747 5.10233L15.4665 5.14805H15.2829L15.4206 5.19372L14.9615 5.28507V5.37646L14.9156 5.42214L14.686 5.5592L14.3646 5.46781L14.4105 5.69623H14.1809L14.135 5.65055L13.8595 5.69623L13.9514 5.7419H13.8595V5.83329L14.135 5.87897L14.1809 6.06171H14.3187L14.2728 6.19877V6.24445L14.0432 6.60993H13.079L12.9872 6.56421L12.6658 6.70128L12.7117 6.83834L12.4821 7.29517L12.2526 7.56927L12.3903 7.52359L12.2985 7.66066H12.3444L12.2526 7.93475L12.6658 7.88907L12.8495 8.16316L13.1249 8.02614H13.5841L13.7677 7.8434H13.9973L14.0432 7.70633L14.135 7.66066L14.1809 7.61498L14.135 7.56927L14.0891 7.52359L14.135 7.43224L14.1809 7.38656L14.3646 7.20382L14.8237 7.02108V6.83834L14.9156 6.74696L15.0533 6.70128L15.4206 6.79267L15.9716 6.51854L16.2011 6.60993L16.3389 6.9297L17.2113 7.38656L17.3031 7.61498L17.2113 7.79772H17.3031L17.4408 7.61498L17.5327 7.56927L17.3949 7.43224L17.4867 7.29517H17.6704L17.854 7.43224L17.9 7.38656L17.3949 7.11243L17.4408 7.02108L17.1653 6.97541L16.9358 6.70128L16.7062 6.56421L16.6603 6.3358L16.9358 6.29012L16.9817 6.47286L17.1194 6.38151L17.349 6.74696H17.5327L17.6532 6.82692L17.854 6.88402L17.9918 7.02108L17.9459 7.29517L18.1295 7.38656L18.2673 7.52359H18.3591L18.2673 7.56927L18.3591 7.66066L18.607 7.68806L18.5427 7.66066L18.6346 7.61498V7.52359L18.7264 7.56927L18.5427 7.29517L18.6346 7.2495L18.8641 7.38656L18.8182 7.29517L18.956 7.34085L18.8182 7.20382L19.1855 7.15811L19.507 7.20382L19.4151 7.29517L19.3233 7.38656V7.47791H19.507L19.461 7.66066L19.5529 7.70633H19.461L19.4151 7.66066L19.3692 7.75201L19.5988 7.79772L19.5529 7.8434L19.6906 7.93475L19.6447 7.98042H19.8743L19.6906 8.07181L19.9202 8.02614L20.1956 8.16316H20.3334V8.02614H20.4252L20.7925 8.20888L21.0221 8.11749L21.1139 8.02614H21.3435L21.4812 7.98042V8.20888L21.5731 8.43729L21.2976 9.12254L20.9302 9.16821H20.8384L20.7925 9.07686H20.6089L20.1956 9.2596L19.7365 9.12254H19.3233L19.2315 9.03115L18.8641 8.98547L18.8182 8.89412L18.4968 8.84845L18.1295 9.03115V9.30528L17.9 9.44234L17.6704 9.30528L17.2113 9.16821L17.0735 8.9398L16.6603 8.84845H16.4307L15.9716 8.66571L15.9257 8.57432L16.2011 8.3459L16.0634 8.16316L16.2471 7.98042L16.1093 8.07181L15.9716 7.93475L15.6043 8.02614L15.2829 7.98042L15.0533 8.07181L14.7778 8.02614L14.1809 8.11749L13.9514 8.25455L13.7677 8.30023L13.5382 8.43729H13.3545V8.3459L12.9872 8.39158L12.8495 8.25455L12.7576 8.30023L12.4821 8.66571L11.8853 8.98547L11.7016 9.2596L11.6557 9.53369L11.518 9.71643L11.1966 9.94485L10.9211 9.99053L10.6915 10.2647L10.5078 10.356L10.3242 10.7215L10.0946 10.9042L9.72733 11.4067L9.65385 11.5895L9.72733 11.7722L9.63548 12.0006L9.68138 12.4118L9.45183 12.9143L9.22227 13.1427L9.40592 13.3712V13.5082L9.58958 13.9193L9.72733 13.9651L9.58958 14.0107L9.63548 14.1021L9.68138 14.0564L9.72733 14.2848L9.81914 14.3305L9.91098 14.3762L9.86504 14.4676L9.95688 14.5132V14.7417H10.0487L9.95688 14.7874L10.1405 14.9701V15.0615L10.4619 15.1985L11.0129 15.701L11.2884 15.8381L11.6098 15.6554L12.1148 15.564L12.574 15.7467L13.079 15.5183L13.4922 15.3812L14.0891 15.2442L13.9973 15.3356H14.2268L14.3187 15.3812L14.4105 15.3356L14.3187 15.4269L14.3646 15.4726L14.4564 15.4269L14.3646 15.5183L14.5023 15.7467H14.686V15.6554L14.7319 15.7467V15.6554L14.7778 15.7467L14.8237 15.6554L14.9156 15.7467H15.1451V15.6554L15.237 15.7924L15.3288 15.701L15.4206 15.8838L15.5584 15.8381L15.6043 15.9294H15.5584L15.6043 16.1122L15.4206 16.6147H15.5124V16.7974H15.4665H15.4206L15.463 16.8185L15.4206 17.0716H15.3288L15.5584 17.5284L16.1093 18.0309L16.2471 18.3507L16.3848 18.4421L16.2471 18.4878L16.5684 19.0816L16.4766 19.2644L16.5684 19.4928L16.6603 19.7669L16.6144 20.0867L16.3389 20.4065L16.1552 21.0004V21.5486L16.8439 22.645L16.9817 23.5587L17.5327 24.381L17.7622 24.7465V24.9292L17.6704 25.0205L17.8081 25.3404L17.9 25.2947ZM15.4818 16.8279L15.463 16.8185L15.4665 16.7974L15.4818 16.8279ZM15.4818 16.8279L15.6043 16.8888H15.5124L15.4818 16.8279ZM20.7073 6.19223L20.8384 6.29012H21.0221L20.6548 6.47286L20.517 6.42719L20.4252 6.29012H20.3334L20.517 6.24445L20.4711 6.19877H20.1497L20.1956 6.15306L20.1038 6.10738H20.2875L20.1956 6.06171L20.012 6.10738V6.19877L19.9202 6.29012L19.8743 6.24445L19.9202 6.42719L19.7365 6.47286L19.6906 6.38151V6.6556L19.507 6.83834H19.5988L19.9202 7.11243H19.6447L19.4151 7.29517H19.8743V7.2495H19.9202L19.8743 7.15811L20.2875 7.20382L20.6548 7.02108H20.9762L21.2976 7.20382L21.6649 7.2495H22.0322L22.2158 7.15811L22.2618 7.06676L22.0322 6.88402L21.7108 6.74696L21.068 6.38151L21.2057 6.3358L21.2496 6.16138L21.3435 6.19877L21.2517 6.15306L21.2496 6.16138L21.1139 6.10738H21.2517L21.3435 6.01603L20.7925 6.10738L20.7073 6.19223ZM20.7007 6.19873L20.7073 6.19223L20.7007 6.18732V6.10738L20.6793 6.17133L20.6548 6.15306L20.6777 6.1759L20.6548 6.24445L20.7466 6.3358H20.8384L20.7007 6.19877V6.19873ZM20.7007 6.19873V6.18732L20.6793 6.17133L20.6777 6.1759L20.7007 6.19873ZM16.0175 4.14299L16.1093 4.09728L16.006 4.13157L16.0175 4.14299ZM16.0634 4.07118L16.293 4.00593L16.0634 4.09728V4.07118ZM16.844 3.50341L16.7982 3.59476L16.6604 3.64044V3.59476H16.7522L16.844 3.50341ZM18.7356 7.74289L18.7264 7.75201L18.405 7.70633L18.3591 7.79772L18.4509 8.02614L18.5427 7.98042L18.6346 8.11749V8.02614L18.7723 8.11749L18.6346 7.88907H18.8182L18.7264 7.79772L18.79 7.76608L18.7356 7.74289ZM18.8285 7.7825L18.8641 7.88907V7.79772L18.8285 7.7825ZM19.2776 3.32066L19.2317 3.22929H19.0022L19.2317 3.27497H19.1858L19.2776 3.32066ZM29.1486 11.9092V11.6808L29.0568 11.5438V11.4524H29.0109L28.965 11.361L29.0109 11.3153H28.919L28.965 11.5894L28.8272 11.6808L28.414 11.2697L28.5977 11.224V11.1326L28.414 11.1783L28.2304 10.9956V10.9042L28.1844 10.9499V10.8585H28.1385L28.0926 10.8128V10.8585H28.0467L27.9549 10.6758H27.863L27.7712 10.493L27.0366 10.6301L26.7611 10.5387L26.2561 10.4474L26.0265 10.0819L25.7051 10.2646L25.4755 10.2189L25.2 10.0362L24.9705 9.99052L24.6031 9.53365L24.5572 9.48798L24.4654 9.53365L24.3277 9.39662V9.48798H24.144L24.2358 9.57936L24.144 9.62504H24.2358L24.5113 10.0362L24.8327 10.2646V10.4017L25.0623 10.6758L25.0164 10.4017H25.1541L25.2 10.7671L25.3837 10.8585L25.4755 10.8128H25.7051L26.0265 10.3103V10.493L26.1642 10.7671L26.302 10.9042L26.6234 10.9956L26.8988 11.3153L26.7611 11.7722L26.7152 11.7265L26.6234 11.7722L26.6693 12.092L26.4856 12.1376V12.3204L26.302 12.3661L26.2561 12.5488L25.7969 12.6859L25.751 12.9143L25.4296 13.0513H23.7308V13.0056L23.6849 12.6402L23.1798 11.8636L22.9962 11.6808L22.8125 11.4981L22.7207 11.1783L22.537 10.8585L22.3075 10.7214L22.2156 10.5387L21.6647 9.85346H21.527L21.5729 9.53365L21.481 9.94481L21.2515 9.76211L21.0219 9.4423L21.0678 9.62504L21.2974 9.89913L21.7565 10.6758L21.9402 10.8128H21.8943L21.9861 11.0412L22.3075 11.2697L22.4452 11.4981L22.3993 11.4524L22.4911 12.0463L22.8125 12.229L23.1798 12.96V12.8686L23.2257 12.9143L23.2716 13.0056L23.5012 13.097L24.0522 13.6452L24.0981 13.7366L23.9145 13.8737H24.0522L24.4195 14.1934L24.695 14.0564L24.8327 14.1021L25.0164 14.0107L25.4755 13.965L25.751 13.7823L25.8888 13.8279V14.1934H25.9806L25.7051 14.2848V14.3762V14.5132L25.3378 15.3355C25.5673 15.1985 25.7051 15.2442 25.7969 15.7467C25.9045 16.4156 25.7758 16.9905 25.6599 17.5081C25.5779 17.8742 25.5024 18.2117 25.5214 18.5334C25.5433 18.9028 25.347 19.2205 25.1796 19.4915C24.995 19.7902 24.8456 20.0321 25.0623 20.2237C25.2459 20.4064 25.5673 20.4978 25.8428 20.3608L25.9347 20.2694C25.8888 20.178 26.2101 19.7212 26.3938 19.7669C27.1743 18.7618 27.8171 17.6654 28.2763 16.4776V16.706C28.2763 16.9345 28.2304 17.1629 28.1844 17.3913C28.1385 17.5284 28.2304 17.7111 28.3681 17.7568C28.5058 17.8025 28.6895 17.7111 28.7354 17.5741C29.2404 16.2035 29.5159 14.7873 29.5159 13.3254V12.7772L29.1486 11.9092Z\\\"\\n            fill=\\\"white\\\" />\\n    </svg>\\n</div>\\n\\n<div class=\\\"migaku-card migaku-card-front\\\">\\n    <div class=\\\"migaku-card-content\\\">\\n        {{^Is Audio Card}}\\n            {{^Is Vocabulary Card}}\\n                {{#Sentence}}\\n                    <div class=\\\"field migaku-card-sentence\\\" data-popup=\\\"yes\\\" data-furigana=\\\"no\\\" data-pitch-coloring=\\\"no\\\" data-pitch-shapes=\\\"no\\\">{{editable:Sentence}}</div>\\n                {{/Sentence}}\\n            {{/Is Vocabulary Card}}\\n        {{/Is Audio Card}}\\n        {{^Is Audio Card}}\\n            {{#Is Vocabulary Card}}\\n                {{#Target Word}}\\n                    <div class=\\\"field migaku-card-unknown\\\" data-popup=\\\"yes\\\" data-furigana=\\\"no\\\" data-pitch-coloring=\\\"no\\\" data-pitch-shapes=\\\"no\\\">{{editable:Target Word}}</div>\\n                {{/Target Word}}\\n            {{/Is Vocabulary Card}}\\n        {{/Is Audio Card}}\\n        {{#Is Audio Card}}\\n            {{^Is Vocabulary Card}}\\n                <div class=\\\"migaku-card-sentence-audio\\\">{{editable:Sentence Audio}}</div>\\n            {{/Is Vocabulary Card}}\\n        {{/Is Audio Card}}\\n        {{#Is Audio Card}}\\n            {{#Is Vocabulary Card}}\\n                <div class=\\\"migaku-card-unknown-audio\\\">{{editable:Word Audio}}</div>\\n            {{/Is Vocabulary Card}}\\n        {{/Is Audio Card}}\\n    </div>\\n</div>\\n\\n<!--###MIGAKU JAPANESE SUPPORT JS STARTS###--><script>\\n  (function () {\\n    const USE_WEBKIT_RUBY_LAYOUT =\\n      /AppleWebKit/i.test(navigator.userAgent) &&\\n      !/(Android|Chrome|Chromium|CriOS|Edg|OPR)/i.test(navigator.userAgent)\\n\\n    //// YOMICHAN START ////\\n\\n    const KATAKANA_SMALL_KA_CODE_POINT = 0x30f5\\n    const KATAKANA_SMALL_KE_CODE_POINT = 0x30f6\\n    const KANA_PROLONGED_SOUND_MARK_CODE_POINT = 0x30fc\\n\\n    const HIRAGANA_RANGE = [0x3040, 0x309f]\\n    const KATAKANA_RANGE = [0x30a0, 0x30ff]\\n\\n    const HIRAGANA_CONVERSION_RANGE = [0x3041, 0x3096]\\n    const KATAKANA_CONVERSION_RANGE = [0x30a1, 0x30f6]\\n\\n    const KANA_RANGES = [HIRAGANA_RANGE, KATAKANA_RANGE]\\n\\n    const VOWEL_TO_KANA_MAPPING = new Map([\\n      [\\n        'a',\\n        'ぁあかがさざただなはばぱまゃやらゎわヵァアカガサザタダナハバパマャヤラヮワヵヷ',\\n      ],\\n      ['i', 'ぃいきぎしじちぢにひびぴみりゐィイキギシジチヂニヒビピミリヰヸ'],\\n      [\\n        'u',\\n        'ぅうくぐすずっつづぬふぶぷむゅゆるゥウクグスズッツヅヌフブプムュユルヴ',\\n      ],\\n      [\\n        'e',\\n        'ぇえけげせぜてでねへべぺめれゑヶェエケゲセゼテデネヘベペメレヱヶヹ',\\n      ],\\n      [\\n        'o',\\n        'ぉおこごそぞとどのほぼぽもょよろをォオコゴソゾトドノホボポモョヨロヲヺ',\\n      ],\\n      ['', 'のノ'],\\n    ])\\n\\n    const KANA_TO_VOWEL_MAPPING = (() => {\\n      const map = new Map()\\n      for (const [vowel, characters] of VOWEL_TO_KANA_MAPPING) {\\n        for (const character of characters) {\\n          map.set(character, vowel)\\n        }\\n      }\\n      return map\\n    })()\\n\\n    function getProlongedHiragana(previousCharacter) {\\n      switch (KANA_TO_VOWEL_MAPPING.get(previousCharacter)) {\\n        case 'a':\\n          return 'あ'\\n        case 'i':\\n          return 'い'\\n        case 'u':\\n          return 'う'\\n        case 'e':\\n          return 'え'\\n        case 'o':\\n          return 'う'\\n        default:\\n          return null\\n      }\\n    }\\n\\n    function isCodePointInRange(codePoint, [min, max]) {\\n      return codePoint >= min && codePoint <= max\\n    }\\n\\n    function isCodePointInRanges(codePoint, ranges) {\\n      for (const [min, max] of ranges) {\\n        if (codePoint >= min && codePoint <= max) {\\n          return true\\n        }\\n      }\\n      return false\\n    }\\n\\n    function isCodePointKana(codePoint) {\\n      return isCodePointInRanges(codePoint, KANA_RANGES)\\n    }\\n\\n    function convertKatakanaToHiragana(text, keepProlongedSoundMarks = false) {\\n      let result = ''\\n      const offset =\\n        HIRAGANA_CONVERSION_RANGE[0] - KATAKANA_CONVERSION_RANGE[0]\\n      for (let char of text) {\\n        const codePoint = char.codePointAt(0)\\n        switch (codePoint) {\\n          case KATAKANA_SMALL_KA_CODE_POINT:\\n          case KATAKANA_SMALL_KE_CODE_POINT:\\n            // No change\\n            break\\n          case KANA_PROLONGED_SOUND_MARK_CODE_POINT:\\n            if (!keepProlongedSoundMarks && result.length > 0) {\\n              const char2 = getProlongedHiragana(result[result.length - 1])\\n              if (char2 !== null) {\\n                char = char2\\n              }\\n            }\\n            break\\n          default:\\n            if (isCodePointInRange(codePoint, KATAKANA_CONVERSION_RANGE)) {\\n              char = String.fromCodePoint(codePoint + offset)\\n            }\\n            break\\n        }\\n        result += char\\n      }\\n      return result\\n    }\\n\\n    function createFuriganaSegment(text, reading) {\\n      return { text, reading }\\n    }\\n\\n    function getFuriganaKanaSegments(text, reading) {\\n      const textLength = text.length\\n      const newSegments = []\\n      let start = 0\\n      let state = reading[0] === text[0]\\n      for (let i = 1; i < textLength; ++i) {\\n        const newState = reading[i] === text[i]\\n        if (state === newState) {\\n          continue\\n        }\\n        newSegments.push(\\n          createFuriganaSegment(\\n            text.substring(start, i),\\n            state ? '' : reading.substring(start, i)\\n          )\\n        )\\n        state = newState\\n        start = i\\n      }\\n      newSegments.push(\\n        createFuriganaSegment(\\n          text.substring(start, textLength),\\n          state ? '' : reading.substring(start, textLength)\\n        )\\n      )\\n      return newSegments\\n    }\\n\\n    function segmentizeFurigana(\\n      reading,\\n      readingNormalized,\\n      groups,\\n      groupsStart\\n    ) {\\n      const groupCount = groups.length - groupsStart\\n      if (groupCount <= 0) {\\n        return reading.length === 0 ? [] : null\\n      }\\n\\n      const group = groups[groupsStart]\\n      const { isKana, text } = group\\n      const textLength = text.length\\n      if (isKana) {\\n        const { textNormalized } = group\\n        if (readingNormalized.startsWith(textNormalized)) {\\n          const segments = segmentizeFurigana(\\n            reading.substring(textLength),\\n            readingNormalized.substring(textLength),\\n            groups,\\n            groupsStart + 1\\n          )\\n          if (segments !== null) {\\n            if (reading.startsWith(text)) {\\n              segments.unshift(createFuriganaSegment(text, ''))\\n            } else {\\n              segments.unshift(...getFuriganaKanaSegments(text, reading))\\n            }\\n            return segments\\n          }\\n        }\\n        return null\\n      } else {\\n        let result = null\\n        for (let i = reading.length; i >= textLength; --i) {\\n          const segments = segmentizeFurigana(\\n            reading.substring(i),\\n            readingNormalized.substring(i),\\n            groups,\\n            groupsStart + 1\\n          )\\n          if (segments !== null) {\\n            if (result !== null) {\\n              // More than one way to segmentize the tail; mark as ambiguous\\n              return null\\n            }\\n            const segmentReading = reading.substring(0, i)\\n            segments.unshift(createFuriganaSegment(text, segmentReading))\\n            result = segments\\n          }\\n          // There is only one way to segmentize the last non-kana group\\n          if (groupCount === 1) {\\n            break\\n          }\\n        }\\n        return result\\n      }\\n    }\\n\\n    function distributeFurigana(term, reading) {\\n      if (reading === term) {\\n        // Same\\n        return [createFuriganaSegment(term, '')]\\n      }\\n\\n      const groups = []\\n      let groupPre = null\\n      let isKanaPre = null\\n      for (const c of term) {\\n        const codePoint = c.codePointAt(0)\\n        const isKana = isCodePointKana(codePoint)\\n        if (isKana === isKanaPre) {\\n          groupPre.text += c\\n        } else {\\n          groupPre = { isKana, text: c, textNormalized: null }\\n          groups.push(groupPre)\\n          isKanaPre = isKana\\n        }\\n      }\\n      for (const group of groups) {\\n        if (group.isKana) {\\n          group.textNormalized = convertKatakanaToHiragana(group.text)\\n        }\\n      }\\n\\n      const readingNormalized = convertKatakanaToHiragana(reading)\\n      const segments = segmentizeFurigana(\\n        reading,\\n        readingNormalized,\\n        groups,\\n        0\\n      )\\n      if (segments !== null) {\\n        return segments\\n      }\\n\\n      // Fallback\\n      return [createFuriganaSegment(term, reading)]\\n    }\\n\\n    //// YOMICHAN END ////\\n\\n    function parseSyntax(text) {\\n      let ret = []\\n\\n      // without workarounds for missing spaces: /{([^]*?)}|((\\\\S*)\\\\[(.*?)\\\\](\\\\S*))|([^ {]+)/gm\\n      const syntax_re = /{([^]*?)}|(([^\\\\[\\\\]\\\\s\\\\{\\\\}　]*)\\\\[(.*?)\\\\]([^\\\\[\\\\]\\\\s\\\\{\\\\}　]*))|([^ \\\\u00A0{　]+)/gm\\n\\n      const ja_text_re = new RegExp(\\n        /[\\\\u3041-\\\\u3096\\\\u30A0-\\\\u30FF\\\\u3400-\\\\u4DB5\\\\u4E00-\\\\u9FCB\\\\uF900-\\\\uFA6A\\\\u2E80-\\\\u2FD5\\\\uFF65-\\\\uFF9F\\\\々]/m\\n      )\\n\\n      var match\\n      do {\\n        match = syntax_re.exec(text)\\n        if (match) {\\n          // raw segment in curly braces\\n          if (match[1]) {\\n            ret.push({\\n              type: 'raw',\\n              text: match[1],\\n            })\\n          }\\n          // syntax segment\\n          if (match[2]) {\\n            const braket_parts = match[4].split(';')\\n\\n            const first_parts = braket_parts[0].split(',')\\n\\n            const reading = first_parts[0] || ''\\n            const dict_form = first_parts[1] || ''\\n\\n            const pitch_accent_parts = braket_parts[1] || ''\\n            const pitch_accents = pitch_accent_parts.split(',')\\n\\n            const pre_text_match = match[3]\\n\\n            let i = pre_text_match.length\\n            while (i > 0) {\\n              if (!ja_text_re.test(pre_text_match[i - 1])) {\\n                break\\n              }\\n              i--\\n            }\\n\\n            if (i > 0) {\\n              ret.push({\\n                type: 'plain',\\n                text: pre_text_match.substring(0, i),\\n              })\\n            }\\n\\n            const pre_text = pre_text_match.substring(i)\\n\\n            ret.push({\\n              type: 'syntax',\\n              word_pre: pre_text,\\n              word_post: match[5],\\n              reading: reading,\\n              dict_form: dict_form,\\n              pitch_accents: pitch_accents,\\n            })\\n          }\\n          // plain segment\\n          else if (match[6]) {\\n            ret.push({\\n              type: 'plain',\\n              text: match[6],\\n            })\\n          }\\n        }\\n      } while (match)\\n\\n      return ret\\n    }\\n\\n    function pitchGraphElement(text, start, end, drop) {\\n      const ret = document.createElement('span')\\n      ret.classList.add('pitch-container')\\n\\n      ret.appendChild(document.createTextNode(text.substring(0, start)))\\n\\n      const pitch_box = document.createElement('span')\\n      pitch_box.classList.add('pitch-box')\\n      ret.appendChild(pitch_box)\\n\\n      const overbar = document.createElement('span')\\n      overbar.classList.add('pitch-overbar')\\n      pitch_box.appendChild(overbar)\\n\\n      pitch_box.appendChild(\\n        document.createTextNode(text.substring(start, end))\\n      )\\n\\n      if (drop) {\\n        const overbar = document.createElement('span')\\n        overbar.classList.add('pitch-drop')\\n        pitch_box.appendChild(overbar)\\n      }\\n\\n      ret.appendChild(document.createTextNode(text.substring(end)))\\n\\n      return ret\\n    }\\n\\n    function syllablePos(text, idx) {\\n      if (idx == 0) {\\n        return 0\\n      }\\n\\n      if (idx < 0) {\\n        return (\\n          text.length -\\n          syllablePos(text.split('').reverse().join(''), -idx, false)\\n        )\\n      }\\n\\n      let count = 0\\n\\n      for (let i = 0; i < text.length; i++) {\\n        if ('ゃょゅぁぃぇぉぅャョュァィェォゥ'.indexOf(text[i]) < 0) {\\n          count++\\n          if (idx == count) {\\n            return i + 1\\n          }\\n        }\\n      }\\n\\n      return null\\n    }\\n\\n    function parsePitches(pitch_text) {\\n      const pitches = []\\n\\n      for (c of pitch_text) {\\n        if (/[a-zA-Z]/.test(c)) {\\n          pitches.push(c)\\n        } else if (pitches.length) {\\n          pitches[pitches.length - 1] += c\\n        }\\n      }\\n\\n      return pitches\\n    }\\n\\n    function pitchClasses(pitch_text, hover) {\\n      const pitches = parsePitches(pitch_text)\\n      const pitch_classes = []\\n\\n      if (pitches.length >= 1) {\\n        const pre_class = hover ? 'pitch-hover-' : 'pitch-'\\n        pitch_classes.push(pre_class + pitches[0][0])\\n      }\\n      if (pitches.length >= 2) {\\n        const pre_class = hover ? 'pitch-bg-hover-' : 'pitch-bg-'\\n        pitch_classes.push(pre_class + pitches[1][0])\\n      }\\n\\n      return pitch_classes\\n    }\\n\\n    function syntaxElementToNode(syntax_element, field_settings) {\\n      if (syntax_element.type !== 'syntax') {\\n        return document.createTextNode(syntax_element.text)\\n      } else {\\n        const node = document.createElement('span')\\n        node.classList.add('word')\\n\\n        const audio_play_word =\\n          syntax_element.word_pre + syntax_element.word_post\\n        node.addEventListener('click', function () {\\n          pycmd('play_audio-' + audio_play_word)\\n        })\\n\\n        if (field_settings.furigana === 'hidden') {\\n          node.classList.add('furigana-invisible')\\n        } else if (field_settings.furigana === 'hover' && !field.popup) {\\n          node.classList.add('furigana-hover')\\n        }\\n\\n        const text_content = document.createElement('span')\\n        node.appendChild(text_content)\\n\\n        if (\\n          field_settings.pitch_coloring !== 'no' &&\\n          syntax_element.pitch_accents.length\\n        ) {\\n          const pitch_classes = pitchClasses(\\n            syntax_element.pitch_accents[0],\\n            field_settings.pitch_coloring === 'hover'\\n          )\\n          for (let c of pitch_classes) {\\n            text_content.classList.add(c)\\n          }\\n        }\\n\\n        const segments = distributeFurigana(\\n          syntax_element.word_pre,\\n          syntax_element.reading\\n        )\\n\\n        if (\\n          field_settings.furigana !== 'no' &&\\n          (segments.length > 1 || segments[0].reading)\\n        ) {\\n          const ruby_elem = document.createElement(\\n            USE_WEBKIT_RUBY_LAYOUT ? 'span' : 'ruby'\\n          )\\n          text_content.appendChild(ruby_elem)\\n\\n          if (\\n            USE_WEBKIT_RUBY_LAYOUT &&\\n            field_settings.furigana !== 'replace'\\n          ) {\\n            for (const segment of segments) {\\n              if (!segment.reading) {\\n                ruby_elem.appendChild(document.createTextNode(segment.text))\\n                continue\\n              }\\n\\n              const group_elem = document.createElement('span')\\n              group_elem.classList.add('migaku-webkit-ruby')\\n              group_elem.setAttribute(\\n                'aria-label',\\n                `${segment.text} (${segment.reading})`\\n              )\\n\\n              const reading_elem = document.createElement('span')\\n              reading_elem.classList.add('migaku-webkit-ruby-reading')\\n              reading_elem.textContent = segment.reading\\n              reading_elem.setAttribute('aria-hidden', 'true')\\n\\n              const surface_elem = document.createElement('span')\\n              surface_elem.classList.add('migaku-webkit-ruby-surface')\\n              surface_elem.textContent = segment.text\\n\\n              group_elem.appendChild(reading_elem)\\n              group_elem.appendChild(surface_elem)\\n              ruby_elem.appendChild(group_elem)\\n            }\\n\\n            if (syntax_element.word_post) {\\n              ruby_elem.appendChild(\\n                document.createTextNode(syntax_element.word_post)\\n              )\\n            }\\n          } else {\\n            for (const segment of segments) {\\n              if (field_settings.furigana === \\\"replace\\\") {\\n                ruby_elem.appendChild(document.createTextNode(segment.reading))\\n                continue\\n              }\\n\\n              ruby_elem.appendChild(document.createTextNode(segment.text))\\n\\n              const rt_elem = document.createElement('rt')\\n              rt_elem.textContent = segment.reading\\n              ruby_elem.appendChild(rt_elem)\\n            }\\n\\n            if (syntax_element.word_post) {\\n              ruby_elem.appendChild(\\n                document.createTextNode(syntax_element.word_post)\\n              )\\n            }\\n          }\\n        } else {\\n          text_content.textContent =\\n            syntax_element.word_pre + syntax_element.word_post\\n        }\\n\\n        if (field_settings.pitch_shapes !== 'no') {\\n          if (field_settings.pitch_shapes === 'hover') {\\n            node.classList.add('pitch-shape-hover')\\n          }\\n\\n          for (let i = 1; i < syntax_element.pitch_accents.length; i++) {\\n            const pitch_accents = parsePitches(syntax_element.pitch_accents[i])\\n\\n            if (pitch_accents.length == 1) {\\n              const diamond = document.createElement('span')\\n              diamond.classList.add('pitch-diamond')\\n              diamond.classList.add('pitch-bg-' + pitch_accents[0][0])\\n              node.appendChild(diamond)\\n            } else if (pitch_accents.length == 2) {\\n              const circle_l = document.createElement('span')\\n              circle_l.classList.add('pitch-circle-left')\\n              circle_l.classList.add('pitch-bg-' + pitch_accents[0][0])\\n              node.appendChild(circle_l)\\n\\n              const circle_r = document.createElement('span')\\n              circle_r.classList.add('pitch-circle-right')\\n              circle_r.classList.add('pitch-bg-' + pitch_accents[1][0])\\n              node.appendChild(circle_r)\\n            }\\n          }\\n        }\\n\\n        if (field_settings.popup === 'yes') {\\n          const popup_text =\\n            syntax_element.dict_form ||\\n            (syntax_element.reading || syntax_element.word_pre) +\\n            syntax_element.word_post\\n\\n          if (popup_text) {\\n            const popup_hover_box = document.createElement('div')\\n            popup_hover_box.classList.add('popup-hover-box')\\n            node.appendChild(popup_hover_box)\\n\\n            const popup_container = document.createElement('div')\\n            popup_container.classList.add('popup')\\n            node.appendChild(popup_container)\\n\\n            const popup_text_hiragana = convertKatakanaToHiragana(popup_text)\\n\\n            for (const pitch_accent of syntax_element.pitch_accents) {\\n              const pitch_classes = pitchClasses(pitch_accent)\\n\\n              const popup_content_part = document.createElement('div')\\n              popup_content_part.classList.add('pitch-graph')\\n              popup_container.appendChild(popup_content_part)\\n\\n              if (pitch_classes.length == 1) {\\n                let start, end, drop\\n\\n                if (pitch_accent[0] === 'h') {\\n                  start = 1\\n                  end = null\\n                  drop = false\\n                } else if (pitch_accent[0] === 'a') {\\n                  start = 0\\n                  end = 1\\n                  drop = true\\n                } else if (pitch_accent[0] === 'n') {\\n                  start = 1\\n                  end = parseInt(pitch_accent.substring(1))\\n                  drop = true\\n                } else if (pitch_accent[0] === 'o') {\\n                  start = -1\\n                  end = null\\n                  drop = true\\n                } else if (pitch_accent[0] === 'k') {\\n                  start = 1\\n                  end = parseInt(pitch_accent.substring(1))\\n                  drop = true\\n                }\\n\\n                let start_pos = syllablePos(popup_text_hiragana, start)\\n                let end_pos =\\n                  end === null\\n                    ? popup_text_hiragana.length\\n                    : syllablePos(popup_text_hiragana, end)\\n\\n                if (\\n                  start_pos !== null &&\\n                  end_pos !== null &&\\n                  start_pos < end_pos\\n                ) {\\n                  const pitch_graph = pitchGraphElement(\\n                    popup_text_hiragana,\\n                    start_pos,\\n                    end_pos,\\n                    drop\\n                  )\\n                  popup_content_part.appendChild(pitch_graph)\\n                } else {\\n                  popup_content_part.textContent = popup_text_hiragana\\n                }\\n              } else {\\n                popup_content_part.textContent = popup_text_hiragana\\n              }\\n\\n              for (c of pitch_classes) {\\n                popup_content_part.classList.add(c)\\n              }\\n            }\\n\\n            if (popup_container.childNodes.length == 0) {\\n              popup_container.textContent = popup_text_hiragana\\n            }\\n          }\\n        }\\n\\n        return node\\n      }\\n    }\\n\\n    function syntaxToNodes(syntax, field_settings) {\\n      return syntax.map(function (syntax_element) {\\n        return syntaxElementToNode(syntax_element, field_settings)\\n      })\\n    }\\n\\n    function handleFieldTextNodes(\\n      node,\\n      field_settings,\\n      in_curly = { value: false }\\n    ) {\\n      if (node.nodeType == Node.TEXT_NODE) {\\n        let text = node.textContent\\n\\n        // Handle curly braces spanning across tags (ugly, ugly, ugly)\\n        if (in_curly.value) {\\n          text = '{' + text\\n        }\\n        for (let i = text.length - 1; i >= 0; i--) {\\n          if (text[i] == '}') {\\n            in_curly.value = false\\n            break\\n          } else if (text[i] == '{') {\\n            in_curly.value = true\\n            break\\n          }\\n        }\\n        if (in_curly.value) {\\n          text = text + '}'\\n        }\\n\\n        const syntax = parseSyntax(text)\\n        const nodes = syntaxToNodes(syntax, field_settings)\\n\\n        const replacement_node = document.createElement('span')\\n        node.parentNode.insertBefore(replacement_node, node)\\n        for (const child of nodes) {\\n          replacement_node.appendChild(child)\\n        }\\n        node.parentNode.removeChild(node)\\n      } else {\\n        for (let i = 0; i < node.childNodes.length; i++) {\\n          handleFieldTextNodes(node.childNodes[i], field_settings, in_curly)\\n        }\\n      }\\n    }\\n\\n    function migakuJapaneseDisplayTypeToFieldSettings(displayType) {\\n      switch (displayType) {\\n        case \\\"hover\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'no',\\n            pitch_shapes: 'no',\\n            furigana: 'hover',\\n          }\\n        case \\\"reading\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'no',\\n            pitch_shapes: 'no',\\n            furigana: 'replace',\\n          }\\n        case \\\"kanji\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'no',\\n            pitch_shapes: 'no',\\n            furigana: 'no',\\n          }\\n        case \\\"coloredkanji\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'yes',\\n            pitch_shapes: 'no',\\n            furigana: 'no',\\n          }\\n        case \\\"kanjireading\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'no',\\n            pitch_shapes: 'no',\\n            furigana: 'yes',\\n          }\\n        case \\\"coloredkanjireading\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'yes',\\n            pitch_shapes: 'no',\\n            furigana: 'yes',\\n          }\\n        case \\\"coloredhover\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'hover',\\n            pitch_shapes: 'no',\\n            furigana: 'hover',\\n          }\\n        case \\\"coloredreading\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'yes',\\n            pitch_shapes: 'no',\\n            furigana: 'replace',\\n          }\\n      }\\n    }\\n\\n    function handleField(field) {\\n      // Ignore field if it doesn't contain syntax\\n      const syntax_test_re = /[\\\\{\\\\}\\\\[\\\\]]/\\n      if (!syntax_test_re.test(field.textContent)) {\\n        return\\n      }\\n\\n      const field_settings =\\n        field.hasAttribute('display-type')\\n          ? migakuJapaneseDisplayTypeToFieldSettings(field.getAttribute('display-type'))\\n          : {\\n            popup: \\\"no\\\",\\n            pitch_coloring: \\\"no\\\",\\n            pitch_shapes: \\\"no\\\",\\n            furigana: \\\"no\\\",\\n          }\\n\\n      if (field.hasAttribute('data-popup')) field_settings.popup = field.getAttribute('data-popup')\\n      if (field.hasAttribute('data-pitch-coloring')) field_settings.pitch_coloring = field.getAttribute('data-pitch-coloring')\\n      if (field.hasAttribute('data-pitch-shapes')) field_settings.pitch_shapes = field.getAttribute('data-pitch-shapes')\\n      if (field.hasAttribute('data-furigana')) field_settings.furigana = field.getAttribute('data-furigana')\\n\\n      handleFieldTextNodes(field, field_settings)\\n    }\\n\\n    const fields = document.querySelectorAll('.field, .wrapped-japanese')\\n\\n    for (field of fields) {\\n      handleField(field)\\n    }\\n\\n    function closeAllActive() {\\n      const current_popups = document.querySelectorAll('.active')\\n      for (const popup of current_popups) {\\n        popup.classList.remove('active', 'popup-active')\\n      }\\n      return current_popups.length > 0\\n    }\\n\\n    function activeEnablePopup(elem) {\\n      const popup_elem = elem.querySelector('.popup')\\n      if (!popup_elem) {\\n        return\\n      }\\n\\n      elem.classList.add('popup-active')\\n\\n      function isTooHigh() {\\n        return popup_elem.getBoundingClientRect().top < 0\\n      }\\n\\n      function isTooLow() {\\n        return (\\n          popup_elem.getBoundingClientRect().bottom >=\\n          (window.innerHeight || document.documentElement.clientHeight)\\n        )\\n      }\\n\\n      function isTooRight() {\\n        return (\\n          popup_elem.getBoundingClientRect().right >=\\n          (window.innerWidth || document.documentElement.clientWidth)\\n        )\\n      }\\n\\n      function isTooLeft() {\\n        return popup_elem.getBoundingClientRect().left < 0\\n      }\\n\\n      elem.classList.remove(\\n        'popup-direction-u',\\n        'popup-direction-d',\\n        'popup-direction-l',\\n        'popup-direction-r'\\n      )\\n\\n      elem.classList.add('popup-direction-u')\\n      if (!isTooHigh()) {\\n        return\\n      }\\n      elem.classList.remove('popup-direction-u')\\n\\n      elem.classList.add('popup-direction-d')\\n      if (!isTooLow()) {\\n        return\\n      }\\n      elem.classList.remove('popup-direction-d')\\n\\n      elem.classList.add('popup-direction-l')\\n      if (!isTooLeft()) {\\n        return\\n      }\\n      elem.classList.remove('popup-direction-l')\\n\\n      elem.classList.add('popup-direction-r')\\n      if (!isTooRight()) {\\n        return\\n      }\\n      elem.classList.remove('popup-direction-r')\\n\\n      elem.classList.add('popup-direction-u')\\n    }\\n\\n    function on_activeEnter(event) {\\n      closeAllActive()\\n      this.classList.add('active')\\n      activeEnablePopup(this)\\n    }\\n\\n    function on_activeLeave() {\\n      this.classList.remove('active', 'popup-active')\\n    }\\n\\n    function on_activeToggle() {\\n      if (this.classList.contains('active')) {\\n        this.classList.remove('active', 'popup-active')\\n      } else {\\n        closeAllActive()\\n        this.classList.add('active')\\n        activeEnablePopup(this)\\n      }\\n    }\\n\\n    const word_elements = document.querySelectorAll('.word')\\n    const is_mobile = typeof (pycmd) === typeof (undefined)\\n    for (elem of word_elements) {\\n      if (is_mobile) {\\n        elem.addEventListener('click', on_activeToggle)\\n        elem.classList.add('tappable')\\n      } else {\\n        elem.addEventListener('mouseenter', on_activeEnter)\\n        elem.addEventListener('mouseleave', on_activeLeave)\\n      }\\n    }\\n  })();\\n</script>\\n<!--###MIGAKU JAPANESE SUPPORT JS ENDS###-->\",\"afmt\":\"<div class=\\\"migaku-header\\\">\\n    <svg class=\\\"migaku-logo\\\" width=\\\"30\\\" height=\\\"39\\\" viewBox=\\\"0 0 30 39\\\">\\n        <path fill-rule=\\\"evenodd\\\" clip-rule=\\\"evenodd\\\"\\n            d=\\\"M17.9 25.2947L18.1295 25.4774L18.6805 25.2947H18.956C19.0019 26.254 18.6346 27.2134 17.9918 27.8986C17.6981 28.2537 17.4067 28.6004 17.1201 28.9415C14.4933 32.0665 12.2661 34.7162 12.3903 39C12.3903 39 12.0689 37.2639 11.6557 35.1624C11.4433 34.5836 11.2718 33.9548 11.1 33.3253C10.4178 30.8245 9.73192 28.3106 6.46745 28.858C2.74843 29.3606 0.820054 28.4925 2.10563 25.249C0.661644 23.8747 1.51409 23.5681 2.03641 23.3803C2.27805 23.2934 2.44904 23.2319 2.28929 23.1018C0.178468 22.2675 0.981282 21.3969 1.54393 20.7868C1.87469 20.4281 2.12245 20.1594 1.6465 20.041C-0.235963 19.6298 -0.557358 18.7162 0.957793 17.2543C1.11403 17.0914 1.28714 16.9202 1.46697 16.7423C2.39695 15.8223 3.50664 14.7245 3.39122 13.6909C3.48305 12.3204 3.80444 10.9499 4.2636 9.62504C4.2636 9.53369 4.2636 9.4423 4.3095 9.35095C4.99822 7.66066 5.91649 6.10738 7.11022 4.69118C10.4619 0.396898 16.293 -1.15636 21.3894 0.89942H21.068V1.31058C21.068 1.76741 18.8182 2.90952 18.8182 2.90952L18.8641 2.95517H18.9559V3.00085H18.91L18.91 3.00088H18.8182L18.7723 3.04656L18.6805 3.00088H18.6346L18.5427 2.9552H18.6346L18.6805 2.90952L18.4968 2.86383L18.405 2.90952L18.4509 2.86383H18.3591H18.3132V2.81815L18.2673 2.86383H18.2673H18.1754L18.0836 2.9552H17.9459L17.9918 3.00088L17.9 2.9552L17.8081 3.00088V2.9552L17.7622 3.00088H17.6704L17.7163 3.04656L17.5786 3.00088L17.5327 3.09225H17.4408H17.3949H17.349H17.3031L17.3949 3.13794L17.2572 3.2293H17.2113L17.1194 3.27499H17.0735L17.1194 3.32067H17.0735L16.9817 3.41204H17.0735L16.8898 3.45772L16.9358 3.50341H16.844H16.8439V3.45772L16.6603 3.59477H16.5225V3.68614L16.3848 3.64046L16.4766 3.68614H16.3848H16.2471L16.2011 3.73183H16.1552H16.0634V3.82319H16.1093H16.1552L16.0634 3.86887H16.1552H16.2011L16.293 3.91458L16.3389 3.86887V3.96025L16.2471 4.00593L16.2011 3.96025H16.1093L16.0175 4.00593V4.05161L16.0634 4.00593V4.07118L15.9716 4.09728L16.006 4.13157L15.9716 4.14299H16.0175H16.1093L16.0634 4.18867L16.1552 4.23435H16.3389L16.5225 4.09728H16.6144L16.6603 3.91458L16.7062 4.14299H16.798L16.7521 4.23435L16.8898 4.41709L16.798 4.46276L16.8439 4.59983H17.0276L17.1194 4.50844H17.3031L17.4408 4.32573V4.18867H17.3949L17.5786 4.14299V4.09728L17.6245 4.14299L17.7163 4.09728H17.6245L17.7622 4.00593L17.6245 3.91458H17.5327L17.5786 3.64046L17.6245 3.68614L17.854 3.59477H17.9L18.1295 3.50341L18.0377 3.41204H18.1295V3.36635L18.2213 3.41204V3.36635H18.405L18.5427 3.41204L18.0836 3.68614L18.1754 3.82319L18.1295 3.96025L18.2673 4.00593H18.3591V4.05161L19.0019 4.00593V4.05161L19.2315 4.09728H18.956V4.18867L18.6346 4.14299L18.3591 4.18867L18.4509 4.32573H18.5427V4.50844L18.4509 4.55415L18.2673 4.41709H18.1754L18.0836 4.55415V4.78257H17.9918H17.9V4.82824L17.8081 4.87392L17.854 4.82824L17.7163 4.87392L17.5786 4.78257L17.0735 4.91959V4.96531L16.8439 4.82824L16.5225 4.87392L16.5684 4.82824H16.4307L16.3389 4.73689L16.3848 4.59983L16.6144 4.50844L16.5225 4.46276L16.6144 4.32573L16.293 4.41709L16.2011 4.78257H16.2471L16.293 4.82824H16.2011L16.3848 4.91959L16.2011 4.87392L16.1552 4.96531L16.1093 4.91959H15.9716L16.0175 4.96531H15.7879L15.6961 5.01098H15.6502L15.5584 5.05666L15.5124 4.96531L15.3747 5.10233L15.4665 5.14805H15.2829L15.4206 5.19372L14.9615 5.28507V5.37646L14.9156 5.42214L14.686 5.5592L14.3646 5.46781L14.4105 5.69623H14.1809L14.135 5.65055L13.8595 5.69623L13.9514 5.7419H13.8595V5.83329L14.135 5.87897L14.1809 6.06171H14.3187L14.2728 6.19877V6.24445L14.0432 6.60993H13.079L12.9872 6.56421L12.6658 6.70128L12.7117 6.83834L12.4821 7.29517L12.2526 7.56927L12.3903 7.52359L12.2985 7.66066H12.3444L12.2526 7.93475L12.6658 7.88907L12.8495 8.16316L13.1249 8.02614H13.5841L13.7677 7.8434H13.9973L14.0432 7.70633L14.135 7.66066L14.1809 7.61498L14.135 7.56927L14.0891 7.52359L14.135 7.43224L14.1809 7.38656L14.3646 7.20382L14.8237 7.02108V6.83834L14.9156 6.74696L15.0533 6.70128L15.4206 6.79267L15.9716 6.51854L16.2011 6.60993L16.3389 6.9297L17.2113 7.38656L17.3031 7.61498L17.2113 7.79772H17.3031L17.4408 7.61498L17.5327 7.56927L17.3949 7.43224L17.4867 7.29517H17.6704L17.854 7.43224L17.9 7.38656L17.3949 7.11243L17.4408 7.02108L17.1653 6.97541L16.9358 6.70128L16.7062 6.56421L16.6603 6.3358L16.9358 6.29012L16.9817 6.47286L17.1194 6.38151L17.349 6.74696H17.5327L17.6532 6.82692L17.854 6.88402L17.9918 7.02108L17.9459 7.29517L18.1295 7.38656L18.2673 7.52359H18.3591L18.2673 7.56927L18.3591 7.66066L18.607 7.68806L18.5427 7.66066L18.6346 7.61498V7.52359L18.7264 7.56927L18.5427 7.29517L18.6346 7.2495L18.8641 7.38656L18.8182 7.29517L18.956 7.34085L18.8182 7.20382L19.1855 7.15811L19.507 7.20382L19.4151 7.29517L19.3233 7.38656V7.47791H19.507L19.461 7.66066L19.5529 7.70633H19.461L19.4151 7.66066L19.3692 7.75201L19.5988 7.79772L19.5529 7.8434L19.6906 7.93475L19.6447 7.98042H19.8743L19.6906 8.07181L19.9202 8.02614L20.1956 8.16316H20.3334V8.02614H20.4252L20.7925 8.20888L21.0221 8.11749L21.1139 8.02614H21.3435L21.4812 7.98042V8.20888L21.5731 8.43729L21.2976 9.12254L20.9302 9.16821H20.8384L20.7925 9.07686H20.6089L20.1956 9.2596L19.7365 9.12254H19.3233L19.2315 9.03115L18.8641 8.98547L18.8182 8.89412L18.4968 8.84845L18.1295 9.03115V9.30528L17.9 9.44234L17.6704 9.30528L17.2113 9.16821L17.0735 8.9398L16.6603 8.84845H16.4307L15.9716 8.66571L15.9257 8.57432L16.2011 8.3459L16.0634 8.16316L16.2471 7.98042L16.1093 8.07181L15.9716 7.93475L15.6043 8.02614L15.2829 7.98042L15.0533 8.07181L14.7778 8.02614L14.1809 8.11749L13.9514 8.25455L13.7677 8.30023L13.5382 8.43729H13.3545V8.3459L12.9872 8.39158L12.8495 8.25455L12.7576 8.30023L12.4821 8.66571L11.8853 8.98547L11.7016 9.2596L11.6557 9.53369L11.518 9.71643L11.1966 9.94485L10.9211 9.99053L10.6915 10.2647L10.5078 10.356L10.3242 10.7215L10.0946 10.9042L9.72733 11.4067L9.65385 11.5895L9.72733 11.7722L9.63548 12.0006L9.68138 12.4118L9.45183 12.9143L9.22227 13.1427L9.40592 13.3712V13.5082L9.58958 13.9193L9.72733 13.9651L9.58958 14.0107L9.63548 14.1021L9.68138 14.0564L9.72733 14.2848L9.81914 14.3305L9.91098 14.3762L9.86504 14.4676L9.95688 14.5132V14.7417H10.0487L9.95688 14.7874L10.1405 14.9701V15.0615L10.4619 15.1985L11.0129 15.701L11.2884 15.8381L11.6098 15.6554L12.1148 15.564L12.574 15.7467L13.079 15.5183L13.4922 15.3812L14.0891 15.2442L13.9973 15.3356H14.2268L14.3187 15.3812L14.4105 15.3356L14.3187 15.4269L14.3646 15.4726L14.4564 15.4269L14.3646 15.5183L14.5023 15.7467H14.686V15.6554L14.7319 15.7467V15.6554L14.7778 15.7467L14.8237 15.6554L14.9156 15.7467H15.1451V15.6554L15.237 15.7924L15.3288 15.701L15.4206 15.8838L15.5584 15.8381L15.6043 15.9294H15.5584L15.6043 16.1122L15.4206 16.6147H15.5124V16.7974H15.4665H15.4206L15.463 16.8185L15.4206 17.0716H15.3288L15.5584 17.5284L16.1093 18.0309L16.2471 18.3507L16.3848 18.4421L16.2471 18.4878L16.5684 19.0816L16.4766 19.2644L16.5684 19.4928L16.6603 19.7669L16.6144 20.0867L16.3389 20.4065L16.1552 21.0004V21.5486L16.8439 22.645L16.9817 23.5587L17.5327 24.381L17.7622 24.7465V24.9292L17.6704 25.0205L17.8081 25.3404L17.9 25.2947ZM15.4818 16.8279L15.463 16.8185L15.4665 16.7974L15.4818 16.8279ZM15.4818 16.8279L15.6043 16.8888H15.5124L15.4818 16.8279ZM20.7073 6.19223L20.8384 6.29012H21.0221L20.6548 6.47286L20.517 6.42719L20.4252 6.29012H20.3334L20.517 6.24445L20.4711 6.19877H20.1497L20.1956 6.15306L20.1038 6.10738H20.2875L20.1956 6.06171L20.012 6.10738V6.19877L19.9202 6.29012L19.8743 6.24445L19.9202 6.42719L19.7365 6.47286L19.6906 6.38151V6.6556L19.507 6.83834H19.5988L19.9202 7.11243H19.6447L19.4151 7.29517H19.8743V7.2495H19.9202L19.8743 7.15811L20.2875 7.20382L20.6548 7.02108H20.9762L21.2976 7.20382L21.6649 7.2495H22.0322L22.2158 7.15811L22.2618 7.06676L22.0322 6.88402L21.7108 6.74696L21.068 6.38151L21.2057 6.3358L21.2496 6.16138L21.3435 6.19877L21.2517 6.15306L21.2496 6.16138L21.1139 6.10738H21.2517L21.3435 6.01603L20.7925 6.10738L20.7073 6.19223ZM20.7007 6.19873L20.7073 6.19223L20.7007 6.18732V6.10738L20.6793 6.17133L20.6548 6.15306L20.6777 6.1759L20.6548 6.24445L20.7466 6.3358H20.8384L20.7007 6.19877V6.19873ZM20.7007 6.19873V6.18732L20.6793 6.17133L20.6777 6.1759L20.7007 6.19873ZM16.0175 4.14299L16.1093 4.09728L16.006 4.13157L16.0175 4.14299ZM16.0634 4.07118L16.293 4.00593L16.0634 4.09728V4.07118ZM16.844 3.50341L16.7982 3.59476L16.6604 3.64044V3.59476H16.7522L16.844 3.50341ZM18.7356 7.74289L18.7264 7.75201L18.405 7.70633L18.3591 7.79772L18.4509 8.02614L18.5427 7.98042L18.6346 8.11749V8.02614L18.7723 8.11749L18.6346 7.88907H18.8182L18.7264 7.79772L18.79 7.76608L18.7356 7.74289ZM18.8285 7.7825L18.8641 7.88907V7.79772L18.8285 7.7825ZM19.2776 3.32066L19.2317 3.22929H19.0022L19.2317 3.27497H19.1858L19.2776 3.32066ZM29.1486 11.9092V11.6808L29.0568 11.5438V11.4524H29.0109L28.965 11.361L29.0109 11.3153H28.919L28.965 11.5894L28.8272 11.6808L28.414 11.2697L28.5977 11.224V11.1326L28.414 11.1783L28.2304 10.9956V10.9042L28.1844 10.9499V10.8585H28.1385L28.0926 10.8128V10.8585H28.0467L27.9549 10.6758H27.863L27.7712 10.493L27.0366 10.6301L26.7611 10.5387L26.2561 10.4474L26.0265 10.0819L25.7051 10.2646L25.4755 10.2189L25.2 10.0362L24.9705 9.99052L24.6031 9.53365L24.5572 9.48798L24.4654 9.53365L24.3277 9.39662V9.48798H24.144L24.2358 9.57936L24.144 9.62504H24.2358L24.5113 10.0362L24.8327 10.2646V10.4017L25.0623 10.6758L25.0164 10.4017H25.1541L25.2 10.7671L25.3837 10.8585L25.4755 10.8128H25.7051L26.0265 10.3103V10.493L26.1642 10.7671L26.302 10.9042L26.6234 10.9956L26.8988 11.3153L26.7611 11.7722L26.7152 11.7265L26.6234 11.7722L26.6693 12.092L26.4856 12.1376V12.3204L26.302 12.3661L26.2561 12.5488L25.7969 12.6859L25.751 12.9143L25.4296 13.0513H23.7308V13.0056L23.6849 12.6402L23.1798 11.8636L22.9962 11.6808L22.8125 11.4981L22.7207 11.1783L22.537 10.8585L22.3075 10.7214L22.2156 10.5387L21.6647 9.85346H21.527L21.5729 9.53365L21.481 9.94481L21.2515 9.76211L21.0219 9.4423L21.0678 9.62504L21.2974 9.89913L21.7565 10.6758L21.9402 10.8128H21.8943L21.9861 11.0412L22.3075 11.2697L22.4452 11.4981L22.3993 11.4524L22.4911 12.0463L22.8125 12.229L23.1798 12.96V12.8686L23.2257 12.9143L23.2716 13.0056L23.5012 13.097L24.0522 13.6452L24.0981 13.7366L23.9145 13.8737H24.0522L24.4195 14.1934L24.695 14.0564L24.8327 14.1021L25.0164 14.0107L25.4755 13.965L25.751 13.7823L25.8888 13.8279V14.1934H25.9806L25.7051 14.2848V14.3762V14.5132L25.3378 15.3355C25.5673 15.1985 25.7051 15.2442 25.7969 15.7467C25.9045 16.4156 25.7758 16.9905 25.6599 17.5081C25.5779 17.8742 25.5024 18.2117 25.5214 18.5334C25.5433 18.9028 25.347 19.2205 25.1796 19.4915C24.995 19.7902 24.8456 20.0321 25.0623 20.2237C25.2459 20.4064 25.5673 20.4978 25.8428 20.3608L25.9347 20.2694C25.8888 20.178 26.2101 19.7212 26.3938 19.7669C27.1743 18.7618 27.8171 17.6654 28.2763 16.4776V16.706C28.2763 16.9345 28.2304 17.1629 28.1844 17.3913C28.1385 17.5284 28.2304 17.7111 28.3681 17.7568C28.5058 17.8025 28.6895 17.7111 28.7354 17.5741C29.2404 16.2035 29.5159 14.7873 29.5159 13.3254V12.7772L29.1486 11.9092Z\\\"\\n            fill=\\\"white\\\" />\\n    </svg>\\n</div>\\n\\n<style>\\n    .migaku-card-back .migaku-card-translation:not([hidden]) {\\n        display: block !important;\\n        white-space: pre-wrap;\\n    }\\n    .migaku-card-back .migaku-card-translation .migaku-gloss-gap {\\n        display: block !important;\\n        margin: 0 !important;\\n        padding-top: 1.25em !important;\\n        white-space: pre-wrap;\\n    }\\n    /* Native disclosure is usable in the reviewer even without template JavaScript. */\\n    .migaku-card-back > .mgk-front-customizer {\\n        display: block !important;\\n        order: 14;\\n        flex: 0 0 100%;\\n        width: 100%;\\n        max-width: 100%;\\n        min-width: 0;\\n        margin: 8px 0 12px;\\n        text-align: center;\\n        color: inherit;\\n    }\\n    .mgk-front-customizer > summary {\\n        display: list-item !important;\\n        list-style-position: inside;\\n        cursor: pointer;\\n        padding: 12px 8px;\\n        min-height: 44px;\\n        font-size: 16px !important;\\n        font-weight: 600;\\n        line-height: 1.4;\\n        color: inherit !important;\\n        opacity: 1 !important;\\n        visibility: visible !important;\\n        touch-action: manipulation;\\n    }\\n    .mgk-front-customizer:not([open]) > .mgk-front-customizer-panel { display: none !important; }\\n    .mgk-front-customizer-panel { padding: 12px; text-align: center; overflow-wrap: anywhere; }\\n    .mgk-front-customizer-panel .mgk-desktop-mode-form[hidden],\\n    .mgk-front-customizer-panel .mgk-edit-mode-help[hidden] { display: none !important; }\\n    .mgk-current-mode { font-size: 14px; margin-bottom: 10px; }\\n    .mgk-edit-mode-help { font-size: 14px; line-height: 1.55; text-align: left; }\\n</style>\\n\\n<div class=\\\"migaku-card-shell\\\">\\n<div class=\\\"migaku-card migaku-card-back\\\">\\n\\n    <div class=\\\"migaku-card-screenshot\\\">\\n        {{editable:Screenshot}}\\n    </div>\\n\\n    <div class=\\\"migaku-card-content\\\">\\n        <div class=\\\"migaku-card-audio-row\\\">\\n            <div class=\\\"migaku-card-sentence-audio\\\">\\n                {{editable:Sentence Audio}}\\n            </div>\\n            <div class=\\\"migaku-card-unknown-audio\\\">\\n                {{editable:Word Audio}}\\n            </div>\\n        </div>\\n        <div class=\\\"migaku-card-sentence\\\">\\n            <div class=\\\"field\\\" data-popup=\\\"yes\\\" data-furigana=\\\"yes\\\" data-pitch-coloring=\\\"yes\\\" data-pitch-shapes=\\\"yes\\\">{{editable:Sentence}}</div>\\n        </div>\\n        {{#Translation}}\\n            <button class=\\\"UiButton migaku-translation-toggle\\\" type=\\\"button\\\" aria-expanded=\\\"false\\\" aria-controls=\\\"migaku-card-translation\\\">See Translation</button>\\n            <div id=\\\"migaku-card-translation\\\" class=\\\"migaku-card-translation\\\" style=\\\"white-space:pre-wrap;overflow-wrap:anywhere;\\\" hidden>{{Translation}}</div>\\n        {{/Translation}}\\n        <hr class=\\\"sentence-separator\\\">\\n        <div class=\\\"migaku-card-unknown migaku-indented\\\">\\n            <div class=\\\"field\\\" data-popup=\\\"yes\\\" data-furigana=\\\"yes\\\" data-pitch-coloring=\\\"yes\\\" data-pitch-shapes=\\\"yes\\\">{{editable:Target Word}}</div>\\n        </div>\\n\\n        <div class=\\\"migaku-card-examples migaku-indented\\\">\\n            <div class=\\\"field\\\" data-popup=\\\"yes\\\" data-furigana=\\\"yes\\\" data-pitch-coloring=\\\"yes\\\" data-pitch-shapes=\\\"yes\\\">{{editable:Example Sentences}}</div>\\n        </div>\\n        <div class=\\\"migaku-card-definitions migaku-indented\\\">\\n            <div class=\\\"field\\\" data-popup=\\\"yes\\\" data-furigana=\\\"yes\\\" data-pitch-coloring=\\\"no\\\" data-pitch-shapes=\\\"no\\\">{{editable:Definitions}}</div>\\n        </div>\\n        {{#Notes}}\\n        <div class=\\\"migaku-card-notes migaku-indented\\\">\\n            <div class=\\\"migaku-plain-notes\\\" style=\\\"white-space:pre-wrap; overflow-wrap:anywhere;\\\">{{Notes}}</div>\\n        </div>\\n        {{/Notes}}\\n        <div class=\\\"migaku-card-images\\\">\\n            {{editable:Images}}\\n        </div>\\n    </div>\\n<details class=\\\"mgk-front-customizer\\\">\\n    <summary>Customize front of card</summary>\\n    <div class=\\\"migaku-typeselect mgk-front-customizer-panel\\\">\\n        <p class=\\\"mgk-current-mode\\\">Current mode: <strong>{{#Is Vocabulary Card}}Vocabulary{{/Is Vocabulary Card}}{{^Is Vocabulary Card}}Sentence{{/Is Vocabulary Card}} · {{#Is Audio Card}}Listening{{/Is Audio Card}}{{^Is Audio Card}}Reading{{/Is Audio Card}}</strong></p>\\n        <form class=\\\"mgk-desktop-mode-form\\\" hidden>\\n            <label class=\\\"migaku-card-mode-control\\\">\\n                <span>Sentence</span>\\n                <input type=\\\"checkbox\\\" name=\\\"vocabulary\\\" role=\\\"switch\\\" aria-label=\\\"Use vocabulary card\\\" {{#Is Vocabulary Card}}checked{{/Is Vocabulary Card}} disabled>\\n                <span>Vocab</span>\\n            </label>\\n            <label class=\\\"migaku-audio-card-control\\\">\\n                <span>Audio card</span>\\n                <input type=\\\"checkbox\\\" name=\\\"audio\\\" role=\\\"switch\\\" aria-label=\\\"Use audio card\\\" {{#Is Audio Card}}checked{{/Is Audio Card}} disabled>\\n            </label>\\n        </form>\\n        <div class=\\\"mgk-edit-mode-help\\\">\\n            <strong>Change this card in Edit note</strong><br>\\n            Is Vocabulary Card: enter <b>1</b> for vocabulary, or clear for sentence.<br>\\n            Is Audio Card: enter <b>1</b> for listening, or clear for reading.<br>\\n            Save your changes. Make sure the corresponding audio field is populated before choosing listening.\\n        </div>\\n    </div>\\n</details>\\n</div>\\n\\n<script>\\n(() => {\\n    // Keep the native disclosure independent of this optional desktop-only bridge.\\n    const ua = navigator.userAgent || '';\\n    const android = /Android|iPhone|iPad|iPod/i.test(ua) ||\\n        typeof AnkiDroidJS !== 'undefined' || typeof AnkiDroid !== 'undefined' ||\\n        !!document.querySelector('.android, .ankidroid, .ankidroid_dark_mode, .mobile');\\n    if (android || typeof pycmd !== 'function') return;\\n    const control = document.querySelector('.migaku-card-back > .mgk-front-customizer');\\n    if (!control) return;\\n    const form = control.querySelector('.mgk-desktop-mode-form');\\n    const vocabulary = form.elements['vocabulary'];\\n    const audio = form.elements['audio'];\\n    const help = control.querySelector('.mgk-edit-mode-help');\\n    vocabulary.disabled = false;\\n    audio.disabled = false;\\n    form.hidden = false;\\n    form.onchange = () => {\\n        try { pycmd('update_card_type|' + (audio.checked ? 'a' : '') + (vocabulary.checked ? 'v' : 's')); }\\n        catch (_) { form.hidden = true; vocabulary.disabled = true; audio.disabled = true; help.hidden = false; }\\n    };\\n})();\\n</script>\\n<script>\\n    (() => {\\n    const translationToggle = document.querySelector('.migaku-translation-toggle');\\n    const translation = document.querySelector('.migaku-card-translation');\\n    if (translationToggle && translation) {\\n        translationToggle.addEventListener('click', () => {\\n            translation.removeAttribute('hidden');\\n            translationToggle.parentNode.removeChild(translationToggle);\\n        });\\n    }\\n\\n\\n    // Notes are human-readable prose, not Japanese sentence syntax.\\n    const notes = document.querySelector('.migaku-plain-notes');\\n    if (notes) {\\n        notes.querySelectorAll('.field, .wrapped-japanese').forEach(el => {\\n            el.classList.remove('field', 'wrapped-japanese');\\n        });\\n        const artifact = /(?:<br\\\\s*\\\\/?\\\\s*>\\\\s*)?<b>\\\\s*Additional field:\\\\s*<\\\\/b>\\\\s*(?:\\\"|&quot;)syntax(?:\\\"|&quot;)\\\\s*:\\\\s*\\\\{\\\\s*(?:\\\"|&quot;)targetWordEdited(?:\\\"|&quot;)\\\\s*:\\\\s*(?:true|false)\\\\s*,\\\\s*(?:\\\"|&quot;)sentenceEdited(?:\\\"|&quot;)\\\\s*:\\\\s*(?:true|false)\\\\s*\\\\}/gi;\\n        if (artifact.test(notes.innerHTML)) {\\n            artifact.lastIndex = 0;\\n            notes.innerHTML = notes.innerHTML.replace(artifact, '');\\n        }\\n        if (!notes.textContent.trim() && !notes.querySelector('img, audio, video, .replay-button')) {\\n            const notesBox = notes.closest('.migaku-card-notes');\\n            if (notesBox) notesBox.style.display = 'none';\\n        }\\n    }\\n    // Keep all translation text and add a blank line before the literal gloss.\\n    if (translation && !translation.querySelector('.migaku-gloss-gap')) {\\n        const walker = document.createTreeWalker(translation, NodeFilter.SHOW_TEXT);\\n        const pieces = [];\\n        let combined = '', node;\\n        while ((node = walker.nextNode())) {\\n            pieces.push({node, start: combined.length, end: combined.length + node.nodeValue.length});\\n            combined += node.nodeValue;\\n        }\\n        const match = /\\\\[[^\\\\[\\\\]\\\\r\\\\n]+\\\\][\\\\s.,;:!?]*\\\\[[^\\\\[\\\\]\\\\r\\\\n]+\\\\]/.exec(combined);\\n        if (match && combined.slice(0, match.index).trim()) {\\n            // If the field includes an explicit LINE 2: label, move it with the gloss.\\n            const label = /(?:LINE\\\\s*2\\\\s*:\\\\s*)$/i.exec(combined.slice(0, match.index));\\n            const start = label ? label.index : match.index;\\n            const part = pieces.find(p => p.start <= start && p.end > start);\\n            if (part) {\\n                // Extract the entire gloss as one block, even across bold/inline markup.\\n                const range = document.createRange();\\n                range.setStart(part.node, start - part.start);\\n                range.setEnd(translation, translation.childNodes.length);\\n                const fragment = range.extractContents();\\n                const gloss = document.createElement('div');\\n                gloss.className = 'migaku-gloss-gap';\\n                // Remove redundant trailing line breaks before inserting one controlled gap.\\n                const trimTrailing = parent => {\\n                    while (parent.lastChild) {\\n                        const last = parent.lastChild;\\n                        if (last.nodeType === 3) {\\n                            last.nodeValue = last.nodeValue.replace(/[\\\\s\\\\u00a0]+$/, '');\\n                            if (last.nodeValue) return;\\n                            last.remove();\\n                        } else if (last.nodeType === 1 && last.tagName === 'BR') {\\n                            last.remove();\\n                        } else if (last.nodeType === 1 && /^(DIV|P|SPAN|B|STRONG|I|EM|FONT)$/.test(last.tagName)) {\\n                            trimTrailing(last);\\n                            if (last.childNodes.length) return;\\n                            last.remove();\\n                        } else return;\\n                    }\\n                };\\n                trimTrailing(translation);\\n                gloss.appendChild(fragment);\\n                translation.appendChild(gloss);\\n            }\\n        }\\n    }\\n\\n    })();\\n</script>\\n</div>\\n\\n<!--###MIGAKU JAPANESE SUPPORT JS STARTS###--><script>\\n  (function () {\\n    const USE_WEBKIT_RUBY_LAYOUT =\\n      /AppleWebKit/i.test(navigator.userAgent) &&\\n      !/(Android|Chrome|Chromium|CriOS|Edg|OPR)/i.test(navigator.userAgent)\\n\\n    //// YOMICHAN START ////\\n\\n    const KATAKANA_SMALL_KA_CODE_POINT = 0x30f5\\n    const KATAKANA_SMALL_KE_CODE_POINT = 0x30f6\\n    const KANA_PROLONGED_SOUND_MARK_CODE_POINT = 0x30fc\\n\\n    const HIRAGANA_RANGE = [0x3040, 0x309f]\\n    const KATAKANA_RANGE = [0x30a0, 0x30ff]\\n\\n    const HIRAGANA_CONVERSION_RANGE = [0x3041, 0x3096]\\n    const KATAKANA_CONVERSION_RANGE = [0x30a1, 0x30f6]\\n\\n    const KANA_RANGES = [HIRAGANA_RANGE, KATAKANA_RANGE]\\n\\n    const VOWEL_TO_KANA_MAPPING = new Map([\\n      [\\n        'a',\\n        'ぁあかがさざただなはばぱまゃやらゎわヵァアカガサザタダナハバパマャヤラヮワヵヷ',\\n      ],\\n      ['i', 'ぃいきぎしじちぢにひびぴみりゐィイキギシジチヂニヒビピミリヰヸ'],\\n      [\\n        'u',\\n        'ぅうくぐすずっつづぬふぶぷむゅゆるゥウクグスズッツヅヌフブプムュユルヴ',\\n      ],\\n      [\\n        'e',\\n        'ぇえけげせぜてでねへべぺめれゑヶェエケゲセゼテデネヘベペメレヱヶヹ',\\n      ],\\n      [\\n        'o',\\n        'ぉおこごそぞとどのほぼぽもょよろをォオコゴソゾトドノホボポモョヨロヲヺ',\\n      ],\\n      ['', 'のノ'],\\n    ])\\n\\n    const KANA_TO_VOWEL_MAPPING = (() => {\\n      const map = new Map()\\n      for (const [vowel, characters] of VOWEL_TO_KANA_MAPPING) {\\n        for (const character of characters) {\\n          map.set(character, vowel)\\n        }\\n      }\\n      return map\\n    })()\\n\\n    function getProlongedHiragana(previousCharacter) {\\n      switch (KANA_TO_VOWEL_MAPPING.get(previousCharacter)) {\\n        case 'a':\\n          return 'あ'\\n        case 'i':\\n          return 'い'\\n        case 'u':\\n          return 'う'\\n        case 'e':\\n          return 'え'\\n        case 'o':\\n          return 'う'\\n        default:\\n          return null\\n      }\\n    }\\n\\n    function isCodePointInRange(codePoint, [min, max]) {\\n      return codePoint >= min && codePoint <= max\\n    }\\n\\n    function isCodePointInRanges(codePoint, ranges) {\\n      for (const [min, max] of ranges) {\\n        if (codePoint >= min && codePoint <= max) {\\n          return true\\n        }\\n      }\\n      return false\\n    }\\n\\n    function isCodePointKana(codePoint) {\\n      return isCodePointInRanges(codePoint, KANA_RANGES)\\n    }\\n\\n    function convertKatakanaToHiragana(text, keepProlongedSoundMarks = false) {\\n      let result = ''\\n      const offset =\\n        HIRAGANA_CONVERSION_RANGE[0] - KATAKANA_CONVERSION_RANGE[0]\\n      for (let char of text) {\\n        const codePoint = char.codePointAt(0)\\n        switch (codePoint) {\\n          case KATAKANA_SMALL_KA_CODE_POINT:\\n          case KATAKANA_SMALL_KE_CODE_POINT:\\n            // No change\\n            break\\n          case KANA_PROLONGED_SOUND_MARK_CODE_POINT:\\n            if (!keepProlongedSoundMarks && result.length > 0) {\\n              const char2 = getProlongedHiragana(result[result.length - 1])\\n              if (char2 !== null) {\\n                char = char2\\n              }\\n            }\\n            break\\n          default:\\n            if (isCodePointInRange(codePoint, KATAKANA_CONVERSION_RANGE)) {\\n              char = String.fromCodePoint(codePoint + offset)\\n            }\\n            break\\n        }\\n        result += char\\n      }\\n      return result\\n    }\\n\\n    function createFuriganaSegment(text, reading) {\\n      return { text, reading }\\n    }\\n\\n    function getFuriganaKanaSegments(text, reading) {\\n      const textLength = text.length\\n      const newSegments = []\\n      let start = 0\\n      let state = reading[0] === text[0]\\n      for (let i = 1; i < textLength; ++i) {\\n        const newState = reading[i] === text[i]\\n        if (state === newState) {\\n          continue\\n        }\\n        newSegments.push(\\n          createFuriganaSegment(\\n            text.substring(start, i),\\n            state ? '' : reading.substring(start, i)\\n          )\\n        )\\n        state = newState\\n        start = i\\n      }\\n      newSegments.push(\\n        createFuriganaSegment(\\n          text.substring(start, textLength),\\n          state ? '' : reading.substring(start, textLength)\\n        )\\n      )\\n      return newSegments\\n    }\\n\\n    function segmentizeFurigana(\\n      reading,\\n      readingNormalized,\\n      groups,\\n      groupsStart\\n    ) {\\n      const groupCount = groups.length - groupsStart\\n      if (groupCount <= 0) {\\n        return reading.length === 0 ? [] : null\\n      }\\n\\n      const group = groups[groupsStart]\\n      const { isKana, text } = group\\n      const textLength = text.length\\n      if (isKana) {\\n        const { textNormalized } = group\\n        if (readingNormalized.startsWith(textNormalized)) {\\n          const segments = segmentizeFurigana(\\n            reading.substring(textLength),\\n            readingNormalized.substring(textLength),\\n            groups,\\n            groupsStart + 1\\n          )\\n          if (segments !== null) {\\n            if (reading.startsWith(text)) {\\n              segments.unshift(createFuriganaSegment(text, ''))\\n            } else {\\n              segments.unshift(...getFuriganaKanaSegments(text, reading))\\n            }\\n            return segments\\n          }\\n        }\\n        return null\\n      } else {\\n        let result = null\\n        for (let i = reading.length; i >= textLength; --i) {\\n          const segments = segmentizeFurigana(\\n            reading.substring(i),\\n            readingNormalized.substring(i),\\n            groups,\\n            groupsStart + 1\\n          )\\n          if (segments !== null) {\\n            if (result !== null) {\\n              // More than one way to segmentize the tail; mark as ambiguous\\n              return null\\n            }\\n            const segmentReading = reading.substring(0, i)\\n            segments.unshift(createFuriganaSegment(text, segmentReading))\\n            result = segments\\n          }\\n          // There is only one way to segmentize the last non-kana group\\n          if (groupCount === 1) {\\n            break\\n          }\\n        }\\n        return result\\n      }\\n    }\\n\\n    function distributeFurigana(term, reading) {\\n      if (reading === term) {\\n        // Same\\n        return [createFuriganaSegment(term, '')]\\n      }\\n\\n      const groups = []\\n      let groupPre = null\\n      let isKanaPre = null\\n      for (const c of term) {\\n        const codePoint = c.codePointAt(0)\\n        const isKana = isCodePointKana(codePoint)\\n        if (isKana === isKanaPre) {\\n          groupPre.text += c\\n        } else {\\n          groupPre = { isKana, text: c, textNormalized: null }\\n          groups.push(groupPre)\\n          isKanaPre = isKana\\n        }\\n      }\\n      for (const group of groups) {\\n        if (group.isKana) {\\n          group.textNormalized = convertKatakanaToHiragana(group.text)\\n        }\\n      }\\n\\n      const readingNormalized = convertKatakanaToHiragana(reading)\\n      const segments = segmentizeFurigana(\\n        reading,\\n        readingNormalized,\\n        groups,\\n        0\\n      )\\n      if (segments !== null) {\\n        return segments\\n      }\\n\\n      // Fallback\\n      return [createFuriganaSegment(term, reading)]\\n    }\\n\\n    //// YOMICHAN END ////\\n\\n    function parseSyntax(text) {\\n      let ret = []\\n\\n      // without workarounds for missing spaces: /{([^]*?)}|((\\\\S*)\\\\[(.*?)\\\\](\\\\S*))|([^ {]+)/gm\\n      const syntax_re = /{([^]*?)}|(([^\\\\[\\\\]\\\\s\\\\{\\\\}　]*)\\\\[(.*?)\\\\]([^\\\\[\\\\]\\\\s\\\\{\\\\}　]*))|([^ \\\\u00A0{　]+)/gm\\n\\n      const ja_text_re = new RegExp(\\n        /[\\\\u3041-\\\\u3096\\\\u30A0-\\\\u30FF\\\\u3400-\\\\u4DB5\\\\u4E00-\\\\u9FCB\\\\uF900-\\\\uFA6A\\\\u2E80-\\\\u2FD5\\\\uFF65-\\\\uFF9F\\\\々]/m\\n      )\\n\\n      var match\\n      do {\\n        match = syntax_re.exec(text)\\n        if (match) {\\n          // raw segment in curly braces\\n          if (match[1]) {\\n            ret.push({\\n              type: 'raw',\\n              text: match[1],\\n            })\\n          }\\n          // syntax segment\\n          if (match[2]) {\\n            const braket_parts = match[4].split(';')\\n\\n            const first_parts = braket_parts[0].split(',')\\n\\n            const reading = first_parts[0] || ''\\n            const dict_form = first_parts[1] || ''\\n\\n            const pitch_accent_parts = braket_parts[1] || ''\\n            const pitch_accents = pitch_accent_parts.split(',')\\n\\n            const pre_text_match = match[3]\\n\\n            let i = pre_text_match.length\\n            while (i > 0) {\\n              if (!ja_text_re.test(pre_text_match[i - 1])) {\\n                break\\n              }\\n              i--\\n            }\\n\\n            if (i > 0) {\\n              ret.push({\\n                type: 'plain',\\n                text: pre_text_match.substring(0, i),\\n              })\\n            }\\n\\n            const pre_text = pre_text_match.substring(i)\\n\\n            ret.push({\\n              type: 'syntax',\\n              word_pre: pre_text,\\n              word_post: match[5],\\n              reading: reading,\\n              dict_form: dict_form,\\n              pitch_accents: pitch_accents,\\n            })\\n          }\\n          // plain segment\\n          else if (match[6]) {\\n            ret.push({\\n              type: 'plain',\\n              text: match[6],\\n            })\\n          }\\n        }\\n      } while (match)\\n\\n      return ret\\n    }\\n\\n    function pitchGraphElement(text, start, end, drop) {\\n      const ret = document.createElement('span')\\n      ret.classList.add('pitch-container')\\n\\n      ret.appendChild(document.createTextNode(text.substring(0, start)))\\n\\n      const pitch_box = document.createElement('span')\\n      pitch_box.classList.add('pitch-box')\\n      ret.appendChild(pitch_box)\\n\\n      const overbar = document.createElement('span')\\n      overbar.classList.add('pitch-overbar')\\n      pitch_box.appendChild(overbar)\\n\\n      pitch_box.appendChild(\\n        document.createTextNode(text.substring(start, end))\\n      )\\n\\n      if (drop) {\\n        const overbar = document.createElement('span')\\n        overbar.classList.add('pitch-drop')\\n        pitch_box.appendChild(overbar)\\n      }\\n\\n      ret.appendChild(document.createTextNode(text.substring(end)))\\n\\n      return ret\\n    }\\n\\n    function syllablePos(text, idx) {\\n      if (idx == 0) {\\n        return 0\\n      }\\n\\n      if (idx < 0) {\\n        return (\\n          text.length -\\n          syllablePos(text.split('').reverse().join(''), -idx, false)\\n        )\\n      }\\n\\n      let count = 0\\n\\n      for (let i = 0; i < text.length; i++) {\\n        if ('ゃょゅぁぃぇぉぅャョュァィェォゥ'.indexOf(text[i]) < 0) {\\n          count++\\n          if (idx == count) {\\n            return i + 1\\n          }\\n        }\\n      }\\n\\n      return null\\n    }\\n\\n    function parsePitches(pitch_text) {\\n      const pitches = []\\n\\n      for (c of pitch_text) {\\n        if (/[a-zA-Z]/.test(c)) {\\n          pitches.push(c)\\n        } else if (pitches.length) {\\n          pitches[pitches.length - 1] += c\\n        }\\n      }\\n\\n      return pitches\\n    }\\n\\n    function pitchClasses(pitch_text, hover) {\\n      const pitches = parsePitches(pitch_text)\\n      const pitch_classes = []\\n\\n      if (pitches.length >= 1) {\\n        const pre_class = hover ? 'pitch-hover-' : 'pitch-'\\n        pitch_classes.push(pre_class + pitches[0][0])\\n      }\\n      if (pitches.length >= 2) {\\n        const pre_class = hover ? 'pitch-bg-hover-' : 'pitch-bg-'\\n        pitch_classes.push(pre_class + pitches[1][0])\\n      }\\n\\n      return pitch_classes\\n    }\\n\\n    function syntaxElementToNode(syntax_element, field_settings) {\\n      if (syntax_element.type !== 'syntax') {\\n        return document.createTextNode(syntax_element.text)\\n      } else {\\n        const node = document.createElement('span')\\n        node.classList.add('word')\\n\\n        const audio_play_word =\\n          syntax_element.word_pre + syntax_element.word_post\\n        node.addEventListener('click', function () {\\n          if (typeof pycmd === 'function' && !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) pycmd('play_audio-' + audio_play_word)\\n        })\\n\\n        if (field_settings.furigana === 'hidden') {\\n          node.classList.add('furigana-invisible')\\n        } else if (field_settings.furigana === 'hover' && !field.popup) {\\n          node.classList.add('furigana-hover')\\n        }\\n\\n        const text_content = document.createElement('span')\\n        node.appendChild(text_content)\\n\\n        if (\\n          field_settings.pitch_coloring !== 'no' &&\\n          syntax_element.pitch_accents.length\\n        ) {\\n          const pitch_classes = pitchClasses(\\n            syntax_element.pitch_accents[0],\\n            field_settings.pitch_coloring === 'hover'\\n          )\\n          for (let c of pitch_classes) {\\n            text_content.classList.add(c)\\n          }\\n        }\\n\\n        const segments = distributeFurigana(\\n          syntax_element.word_pre,\\n          syntax_element.reading\\n        )\\n\\n        if (\\n          field_settings.furigana !== 'no' &&\\n          (segments.length > 1 || segments[0].reading)\\n        ) {\\n          const ruby_elem = document.createElement(\\n            USE_WEBKIT_RUBY_LAYOUT ? 'span' : 'ruby'\\n          )\\n          text_content.appendChild(ruby_elem)\\n\\n          if (\\n            USE_WEBKIT_RUBY_LAYOUT &&\\n            field_settings.furigana !== 'replace'\\n          ) {\\n            for (const segment of segments) {\\n              if (!segment.reading) {\\n                ruby_elem.appendChild(document.createTextNode(segment.text))\\n                continue\\n              }\\n\\n              const group_elem = document.createElement('span')\\n              group_elem.classList.add('migaku-webkit-ruby')\\n              group_elem.setAttribute(\\n                'aria-label',\\n                `${segment.text} (${segment.reading})`\\n              )\\n\\n              const reading_elem = document.createElement('span')\\n              reading_elem.classList.add('migaku-webkit-ruby-reading')\\n              reading_elem.textContent = segment.reading\\n              reading_elem.setAttribute('aria-hidden', 'true')\\n\\n              const surface_elem = document.createElement('span')\\n              surface_elem.classList.add('migaku-webkit-ruby-surface')\\n              surface_elem.textContent = segment.text\\n\\n              group_elem.appendChild(reading_elem)\\n              group_elem.appendChild(surface_elem)\\n              ruby_elem.appendChild(group_elem)\\n            }\\n\\n            if (syntax_element.word_post) {\\n              ruby_elem.appendChild(\\n                document.createTextNode(syntax_element.word_post)\\n              )\\n            }\\n          } else {\\n            for (const segment of segments) {\\n              if (field_settings.furigana === \\\"replace\\\") {\\n                ruby_elem.appendChild(document.createTextNode(segment.reading))\\n                continue\\n              }\\n\\n              ruby_elem.appendChild(document.createTextNode(segment.text))\\n\\n              const rt_elem = document.createElement('rt')\\n              rt_elem.textContent = segment.reading\\n              ruby_elem.appendChild(rt_elem)\\n            }\\n\\n            if (syntax_element.word_post) {\\n              ruby_elem.appendChild(\\n                document.createTextNode(syntax_element.word_post)\\n              )\\n            }\\n          }\\n        } else {\\n          text_content.textContent =\\n            syntax_element.word_pre + syntax_element.word_post\\n        }\\n\\n        if (field_settings.pitch_shapes !== 'no') {\\n          if (field_settings.pitch_shapes === 'hover') {\\n            node.classList.add('pitch-shape-hover')\\n          }\\n\\n          for (let i = 1; i < syntax_element.pitch_accents.length; i++) {\\n            const pitch_accents = parsePitches(syntax_element.pitch_accents[i])\\n\\n            if (pitch_accents.length == 1) {\\n              const diamond = document.createElement('span')\\n              diamond.classList.add('pitch-diamond')\\n              diamond.classList.add('pitch-bg-' + pitch_accents[0][0])\\n              node.appendChild(diamond)\\n            } else if (pitch_accents.length == 2) {\\n              const circle_l = document.createElement('span')\\n              circle_l.classList.add('pitch-circle-left')\\n              circle_l.classList.add('pitch-bg-' + pitch_accents[0][0])\\n              node.appendChild(circle_l)\\n\\n              const circle_r = document.createElement('span')\\n              circle_r.classList.add('pitch-circle-right')\\n              circle_r.classList.add('pitch-bg-' + pitch_accents[1][0])\\n              node.appendChild(circle_r)\\n            }\\n          }\\n        }\\n\\n        if (field_settings.popup === 'yes') {\\n          const popup_text =\\n            syntax_element.dict_form ||\\n            (syntax_element.reading || syntax_element.word_pre) +\\n            syntax_element.word_post\\n\\n          if (popup_text) {\\n            const popup_hover_box = document.createElement('div')\\n            popup_hover_box.classList.add('popup-hover-box')\\n            node.appendChild(popup_hover_box)\\n\\n            const popup_container = document.createElement('div')\\n            popup_container.classList.add('popup')\\n            node.appendChild(popup_container)\\n\\n            const popup_text_hiragana = convertKatakanaToHiragana(popup_text)\\n\\n            for (const pitch_accent of syntax_element.pitch_accents) {\\n              const pitch_classes = pitchClasses(pitch_accent)\\n\\n              const popup_content_part = document.createElement('div')\\n              popup_content_part.classList.add('pitch-graph')\\n              popup_container.appendChild(popup_content_part)\\n\\n              if (pitch_classes.length == 1) {\\n                let start, end, drop\\n\\n                if (pitch_accent[0] === 'h') {\\n                  start = 1\\n                  end = null\\n                  drop = false\\n                } else if (pitch_accent[0] === 'a') {\\n                  start = 0\\n                  end = 1\\n                  drop = true\\n                } else if (pitch_accent[0] === 'n') {\\n                  start = 1\\n                  end = parseInt(pitch_accent.substring(1))\\n                  drop = true\\n                } else if (pitch_accent[0] === 'o') {\\n                  start = -1\\n                  end = null\\n                  drop = true\\n                } else if (pitch_accent[0] === 'k') {\\n                  start = 1\\n                  end = parseInt(pitch_accent.substring(1))\\n                  drop = true\\n                }\\n\\n                let start_pos = syllablePos(popup_text_hiragana, start)\\n                let end_pos =\\n                  end === null\\n                    ? popup_text_hiragana.length\\n                    : syllablePos(popup_text_hiragana, end)\\n\\n                if (\\n                  start_pos !== null &&\\n                  end_pos !== null &&\\n                  start_pos < end_pos\\n                ) {\\n                  const pitch_graph = pitchGraphElement(\\n                    popup_text_hiragana,\\n                    start_pos,\\n                    end_pos,\\n                    drop\\n                  )\\n                  popup_content_part.appendChild(pitch_graph)\\n                } else {\\n                  popup_content_part.textContent = popup_text_hiragana\\n                }\\n              } else {\\n                popup_content_part.textContent = popup_text_hiragana\\n              }\\n\\n              for (c of pitch_classes) {\\n                popup_content_part.classList.add(c)\\n              }\\n            }\\n\\n            if (popup_container.childNodes.length == 0) {\\n              popup_container.textContent = popup_text_hiragana\\n            }\\n          }\\n        }\\n\\n        return node\\n      }\\n    }\\n\\n    function syntaxToNodes(syntax, field_settings) {\\n      return syntax.map(function (syntax_element) {\\n        return syntaxElementToNode(syntax_element, field_settings)\\n      })\\n    }\\n\\n    function handleFieldTextNodes(\\n      node,\\n      field_settings,\\n      in_curly = { value: false }\\n    ) {\\n      if (node.nodeType == Node.TEXT_NODE) {\\n        let text = node.textContent\\n\\n        // Handle curly braces spanning across tags (ugly, ugly, ugly)\\n        if (in_curly.value) {\\n          text = '{' + text\\n        }\\n        for (let i = text.length - 1; i >= 0; i--) {\\n          if (text[i] == '}') {\\n            in_curly.value = false\\n            break\\n          } else if (text[i] == '{') {\\n            in_curly.value = true\\n            break\\n          }\\n        }\\n        if (in_curly.value) {\\n          text = text + '}'\\n        }\\n\\n        const syntax = parseSyntax(text)\\n        const nodes = syntaxToNodes(syntax, field_settings)\\n\\n        const replacement_node = document.createElement('span')\\n        node.parentNode.insertBefore(replacement_node, node)\\n        for (const child of nodes) {\\n          replacement_node.appendChild(child)\\n        }\\n        node.parentNode.removeChild(node)\\n      } else {\\n        for (let i = 0; i < node.childNodes.length; i++) {\\n          handleFieldTextNodes(node.childNodes[i], field_settings, in_curly)\\n        }\\n      }\\n    }\\n\\n    function migakuJapaneseDisplayTypeToFieldSettings(displayType) {\\n      switch (displayType) {\\n        case \\\"hover\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'no',\\n            pitch_shapes: 'no',\\n            furigana: 'hover',\\n          }\\n        case \\\"reading\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'no',\\n            pitch_shapes: 'no',\\n            furigana: 'replace',\\n          }\\n        case \\\"kanji\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'no',\\n            pitch_shapes: 'no',\\n            furigana: 'no',\\n          }\\n        case \\\"coloredkanji\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'yes',\\n            pitch_shapes: 'no',\\n            furigana: 'no',\\n          }\\n        case \\\"kanjireading\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'no',\\n            pitch_shapes: 'no',\\n            furigana: 'yes',\\n          }\\n        case \\\"coloredkanjireading\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'yes',\\n            pitch_shapes: 'no',\\n            furigana: 'yes',\\n          }\\n        case \\\"coloredhover\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'hover',\\n            pitch_shapes: 'no',\\n            furigana: 'hover',\\n          }\\n        case \\\"coloredreading\\\":\\n          return {\\n            popup: 'yes',\\n            pitch_coloring: 'yes',\\n            pitch_shapes: 'no',\\n            furigana: 'replace',\\n          }\\n      }\\n    }\\n\\n    function handleField(field) {\\n      // Ignore field if it doesn't contain syntax\\n      const syntax_test_re = /[\\\\{\\\\}\\\\[\\\\]]/\\n      if (!syntax_test_re.test(field.textContent)) {\\n        return\\n      }\\n\\n      const field_settings =\\n        field.hasAttribute('display-type')\\n          ? migakuJapaneseDisplayTypeToFieldSettings(field.getAttribute('display-type'))\\n          : {\\n            popup: \\\"no\\\",\\n            pitch_coloring: \\\"no\\\",\\n            pitch_shapes: \\\"no\\\",\\n            furigana: \\\"no\\\",\\n          }\\n\\n      if (field.hasAttribute('data-popup')) field_settings.popup = field.getAttribute('data-popup')\\n      if (field.hasAttribute('data-pitch-coloring')) field_settings.pitch_coloring = field.getAttribute('data-pitch-coloring')\\n      if (field.hasAttribute('data-pitch-shapes')) field_settings.pitch_shapes = field.getAttribute('data-pitch-shapes')\\n      if (field.hasAttribute('data-furigana')) field_settings.furigana = field.getAttribute('data-furigana')\\n\\n      handleFieldTextNodes(field, field_settings)\\n    }\\n\\n    const fields = document.querySelectorAll('.field, .wrapped-japanese')\\n\\n    for (const field of fields) {\\n      if (field.closest('.migaku-plain-notes, .migaku-card-translation')) continue;\\n      handleField(field)\\n    }\\n\\n    function closeAllActive() {\\n      const current_popups = document.querySelectorAll('.active')\\n      for (const popup of current_popups) {\\n        popup.classList.remove('active', 'popup-active')\\n      }\\n      return current_popups.length > 0\\n    }\\n\\n    function activeEnablePopup(elem) {\\n      const popup_elem = elem.querySelector('.popup')\\n      if (!popup_elem) {\\n        return\\n      }\\n\\n      elem.classList.add('popup-active')\\n\\n      function isTooHigh() {\\n        return popup_elem.getBoundingClientRect().top < 0\\n      }\\n\\n      function isTooLow() {\\n        return (\\n          popup_elem.getBoundingClientRect().bottom >=\\n          (window.innerHeight || document.documentElement.clientHeight)\\n        )\\n      }\\n\\n      function isTooRight() {\\n        return (\\n          popup_elem.getBoundingClientRect().right >=\\n          (window.innerWidth || document.documentElement.clientWidth)\\n        )\\n      }\\n\\n      function isTooLeft() {\\n        return popup_elem.getBoundingClientRect().left < 0\\n      }\\n\\n      elem.classList.remove(\\n        'popup-direction-u',\\n        'popup-direction-d',\\n        'popup-direction-l',\\n        'popup-direction-r'\\n      )\\n\\n      elem.classList.add('popup-direction-u')\\n      if (!isTooHigh()) {\\n        return\\n      }\\n      elem.classList.remove('popup-direction-u')\\n\\n      elem.classList.add('popup-direction-d')\\n      if (!isTooLow()) {\\n        return\\n      }\\n      elem.classList.remove('popup-direction-d')\\n\\n      elem.classList.add('popup-direction-l')\\n      if (!isTooLeft()) {\\n        return\\n      }\\n      elem.classList.remove('popup-direction-l')\\n\\n      elem.classList.add('popup-direction-r')\\n      if (!isTooRight()) {\\n        return\\n      }\\n      elem.classList.remove('popup-direction-r')\\n\\n      elem.classList.add('popup-direction-u')\\n    }\\n\\n    function on_activeEnter(event) {\\n      closeAllActive()\\n      this.classList.add('active')\\n      activeEnablePopup(this)\\n    }\\n\\n    function on_activeLeave() {\\n      this.classList.remove('active', 'popup-active')\\n    }\\n\\n    function on_activeToggle() {\\n      if (this.classList.contains('active')) {\\n        this.classList.remove('active', 'popup-active')\\n      } else {\\n        closeAllActive()\\n        this.classList.add('active')\\n        activeEnablePopup(this)\\n      }\\n    }\\n\\n    const word_elements = document.querySelectorAll('.word')\\n    const is_mobile = typeof (pycmd) === typeof (undefined)\\n    for (elem of word_elements) {\\n      if (is_mobile) {\\n        elem.addEventListener('click', on_activeToggle)\\n        elem.classList.add('tappable')\\n      } else {\\n        elem.addEventListener('mouseenter', on_activeEnter)\\n        elem.addEventListener('mouseleave', on_activeLeave)\\n      }\\n    }\\n  })();\\n</script>\\n<!--###MIGAKU JAPANESE SUPPORT JS ENDS###-->\",\"bqfmt\":\"\",\"bafmt\":\"\",\"did\":null,\"bfont\":\"\",\"bsize\":0,\"id\":-1727861269338610528}],\"flds\":[{\"name\":\"Sentence\",\"ord\":0,\"sticky\":false,\"rtl\":false,\"font\":\"Arial\",\"size\":20,\"description\":\"\",\"plainText\":false,\"collapsed\":false,\"excludeFromSearch\":false,\"id\":-5630650878949629027,\"tag\":null,\"preventDeletion\":false},{\"name\":\"Translation\",\"ord\":1,\"sticky\":false,\"rtl\":false,\"font\":\"Arial\",\"size\":20,\"description\":\"\",\"plainText\":false,\"collapsed\":false,\"excludeFromSearch\":false,\"id\":-7571954672740497537,\"tag\":null,\"preventDeletion\":false},{\"name\":\"Target Word\",\"ord\":2,\"sticky\":false,\"rtl\":false,\"font\":\"Arial\",\"size\":20,\"description\":\"\",\"plainText\":false,\"collapsed\":false,\"excludeFromSearch\":false,\"id\":141217501205182357,\"tag\":null,\"preventDeletion\":false},{\"name\":\"Definitions\",\"ord\":3,\"sticky\":false,\"rtl\":false,\"font\":\"Arial\",\"size\":20,\"description\":\"\",\"plainText\":false,\"collapsed\":false,\"excludeFromSearch\":false,\"id\":-4651952308849382923,\"tag\":null,\"preventDeletion\":false},{\"name\":\"Screenshot\",\"ord\":4,\"sticky\":false,\"rtl\":false,\"font\":\"Arial\",\"size\":20,\"description\":\"\",\"plainText\":false,\"collapsed\":false,\"excludeFromSearch\":false,\"id\":6719270027451363582,\"tag\":null,\"preventDeletion\":false},{\"name\":\"Sentence Audio\",\"ord\":5,\"sticky\":false,\"rtl\":false,\"font\":\"Arial\",\"size\":20,\"description\":\"\",\"plainText\":false,\"collapsed\":false,\"excludeFromSearch\":false,\"id\":3137418224187575710,\"tag\":null,\"preventDeletion\":false},{\"name\":\"Word Audio\",\"ord\":6,\"sticky\":false,\"rtl\":false,\"font\":\"Arial\",\"size\":20,\"description\":\"\",\"plainText\":false,\"collapsed\":false,\"excludeFromSearch\":false,\"id\":3336076827590918454,\"tag\":null,\"preventDeletion\":false},{\"name\":\"Images\",\"ord\":7,\"sticky\":false,\"rtl\":false,\"font\":\"Arial\",\"size\":20,\"description\":\"\",\"plainText\":false,\"collapsed\":false,\"excludeFromSearch\":false,\"id\":2896210179986047906,\"tag\":null,\"preventDeletion\":false},{\"name\":\"Example Sentences\",\"ord\":8,\"sticky\":false,\"rtl\":false,\"font\":\"Arial\",\"size\":20,\"description\":\"\",\"plainText\":false,\"collapsed\":false,\"excludeFromSearch\":false,\"id\":-3897099919866397498,\"tag\":null,\"preventDeletion\":false},{\"name\":\"Notes\",\"ord\":9,\"sticky\":false,\"rtl\":false,\"font\":\"Arial\",\"size\":20,\"description\":\"\",\"plainText\":false,\"collapsed\":false,\"excludeFromSearch\":false,\"id\":-1940132843857221936,\"tag\":null,\"preventDeletion\":false},{\"name\":\"Reading\",\"ord\":10,\"sticky\":false,\"rtl\":false,\"font\":\"Arial\",\"size\":20,\"description\":\"\",\"plainText\":false,\"collapsed\":false,\"excludeFromSearch\":false,\"id\":-2422770653762654120,\"tag\":null,\"preventDeletion\":false},{\"name\":\"Is Vocabulary Card\",\"ord\":11,\"sticky\":false,\"rtl\":false,\"font\":\"Arial\",\"size\":20,\"description\":\"\",\"plainText\":false,\"collapsed\":false,\"excludeFromSearch\":false,\"id\":445864899964531795,\"tag\":null,\"preventDeletion\":false},{\"name\":\"Is Audio Card\",\"ord\":12,\"sticky\":false,\"rtl\":false,\"font\":\"Arial\",\"size\":20,\"description\":\"\",\"plainText\":false,\"collapsed\":false,\"excludeFromSearch\":false,\"id\":6594564517782359113,\"tag\":null,\"preventDeletion\":false}],\"css\":\"/* Managed Migaku Note Type */\\n\\n/* Migaku UI default: Noto Sans JP */\\n/* Canonical variable: $font-ja in packages/ui/src/styles/scss/_variables.scss. */\\n/* Imported from packages/ui/src/styles/scss/fonts/noto-sans-jp.scss. */\\n\\n@font-face {\\n  font-family: cardFont;\\n  font-style: normal;\\n  font-weight: 400;\\n  font-stretch: 100%;\\n  font-display: block;\\n  src: url('/_migaku-card-noto-sans-jp-noto-sans-jp-latin-400-normal.woff2') format('woff2');\\n}\\n\\n@font-face {\\n  font-family: cardFont;\\n  font-style: normal;\\n  font-weight: 400;\\n  font-stretch: 100%;\\n  font-display: block;\\n  src: url('/_migaku-card-noto-sans-jp-noto-sans-jp-japanese-400-normal.woff2') format('woff2');\\n}\\n\\n@font-face {\\n  font-family: cardFont;\\n  font-style: normal;\\n  font-weight: 400;\\n  font-stretch: 100%;\\n  font-display: block;\\n  src: url('/_migaku-card-noto-sans-jp-noto-sans-jp-latin-ext-400-normal.woff2') format('woff2');\\n}\\n\\n@font-face {\\n  font-family: cardFont;\\n  font-style: normal;\\n  font-weight: 500;\\n  font-stretch: 100%;\\n  font-display: block;\\n  src: url('/_migaku-card-noto-sans-jp-noto-sans-jp-latin-500-normal.woff2') format('woff2');\\n}\\n\\n@font-face {\\n  font-family: cardFont;\\n  font-style: normal;\\n  font-weight: 500;\\n  font-stretch: 100%;\\n  font-display: block;\\n  src: url('/_migaku-card-noto-sans-jp-noto-sans-jp-japanese-500-normal.woff2') format('woff2');\\n}\\n\\n@font-face {\\n  font-family: cardFont;\\n  font-style: normal;\\n  font-weight: 500;\\n  font-stretch: 100%;\\n  font-display: block;\\n  src: url('/_migaku-card-noto-sans-jp-noto-sans-jp-latin-ext-500-normal.woff2') format('woff2');\\n}\\n\\n@font-face {\\n  font-family: cardFont;\\n  font-style: normal;\\n  font-weight: 700;\\n  font-stretch: 100%;\\n  font-display: block;\\n  src: url('/_migaku-card-noto-sans-jp-noto-sans-jp-latin-700-normal.woff2') format('woff2');\\n}\\n\\n@font-face {\\n  font-family: cardFont;\\n  font-style: normal;\\n  font-weight: 700;\\n  font-stretch: 100%;\\n  font-display: block;\\n  src: url('/_migaku-card-noto-sans-jp-noto-sans-jp-japanese-700-normal.woff2') format('woff2');\\n}\\n\\n@font-face {\\n  font-family: cardFont;\\n  font-style: normal;\\n  font-weight: 700;\\n  font-stretch: 100%;\\n  font-display: block;\\n  src: url('/_migaku-card-noto-sans-jp-noto-sans-jp-latin-ext-700-normal.woff2') format('woff2');\\n}\\n\\n@font-face {\\n  font-family: cardFont;\\n  font-style: normal;\\n  font-weight: 900;\\n  font-stretch: 100%;\\n  font-display: block;\\n  src: url('/_migaku-card-noto-sans-jp-noto-sans-jp-latin-900-normal.woff2') format('woff2');\\n}\\n\\n@font-face {\\n  font-family: cardFont;\\n  font-style: normal;\\n  font-weight: 900;\\n  font-stretch: 100%;\\n  font-display: block;\\n  src: url('/_migaku-card-noto-sans-jp-noto-sans-jp-japanese-900-normal.woff2') format('woff2');\\n}\\n\\n@font-face {\\n  font-family: cardFont;\\n  font-style: normal;\\n  font-weight: 900;\\n  font-stretch: 100%;\\n  font-display: block;\\n  src: url('/_migaku-card-noto-sans-jp-noto-sans-jp-latin-ext-900-normal.woff2') format('woff2');\\n}\\n\\nbody {\\n  margin: 0px;\\n  padding: 0px;\\n}\\n\\nmain.container {\\n  margin: 0px;\\n  padding: 80px 16px 120px;\\n  width: 100%;\\n  height: 100vh;\\n  background: #ede3ff;\\n}\\n\\nmain.container #qa {\\n  margin-top: 0px;\\n  height: 100%;\\n}\\n\\n.card > #qa {\\n  --migaku-card-viewport-gutter: clamp(16px, calc((100vw - 760px) / 2), 80px);\\n  display: flex;\\n  flex-direction: column;\\n  align-items: center;\\n  width: 100%;\\n  padding: var(--migaku-card-viewport-gutter) 16px;\\n  min-height: 100vh;\\n}\\n\\nmain.container .migaku-card,\\n.card > #qa > .migaku-card,\\n.card > #qa > .migaku-card-shell > .migaku-card {\\n  flex: 1;\\n}\\n\\n.migaku-card-shell {\\n  position: relative;\\n  display: flex;\\n  flex: 1;\\n  flex-direction: column;\\n  width: 100%;\\n  max-width: 760px;\\n  margin: 0 auto 16px;\\n  padding-bottom: 64px;\\n}\\n\\nmain.container .migaku-card audio {\\n  width: 150px;\\n}\\n\\n#content {\\n  margin: 0px;\\n  display: flex;\\n  flex-direction: column;\\n  height: 100%;\\n  position: relative;\\n}\\n\\n.card,\\n.card * {\\n  box-sizing: border-box;\\n  padding: 0px;\\n  margin: 0px;\\n  font-family: cardFont, sans-serif;\\n}\\n\\n.card {\\n  background: #ede3ff;\\n  font-size: 18px;\\n  font-smooth: always;\\n  color: rgb(0, 0, 90);\\n  height: 100%;\\n  width: 100%;\\n}\\n\\n.migaku-header {\\n  display: none;\\n}\\n\\n.migaku-card,\\n.migaku-typeselect {\\n  position: relative;\\n  width: 100%;\\n  max-width: 760px;\\n  margin: 0 auto;\\n  text-align: left;\\n  background: #fff;\\n  border-radius: 24px;\\n}\\n\\n.migaku-card,\\n.migaku-typeselect,\\n.UiButton {\\n  box-shadow: 0 9px 20px rgba(0 0 90 / 14%), 0 3.76px 8.3555px rgba(0 0 90 / 8.3%), 0 2.0103px 4.4673px rgba(0 0 90 / 5%), 0 1.1269px 2.5043px rgba(0 0 90 / 2.6%), 0 .5985px 1.33px rgba(0 0 90 / .8%);\\n}\\n\\n.migaku-card {\\n  padding: 24px 16px 8px;\\n}\\n\\n.migaku-card-back {\\n  display: flex;\\n  flex-flow: row wrap;\\n  align-content: flex-start;\\n  align-items: center;\\n  justify-content: center;\\n  column-gap: 16px;\\n}\\n\\n.migaku-card-front .migaku-card-content {\\n  display: flex;\\n  flex-direction: column;\\n  gap: 8px;\\n  align-items: center;\\n  padding: 20px;\\n  text-align: center;\\n  font-size: 32px;\\n}\\n\\n.migaku-card-back .migaku-card-content {\\n  display: contents;\\n}\\n\\n.migaku-card-back .migaku-card-content > :not(.migaku-card-images) {\\n  max-width: calc(100% - 30px);\\n}\\n\\n.migaku-card-back .migaku-card-content::before,\\n.migaku-card-back .migaku-card-content::after {\\n  content: \\\"\\\";\\n  flex: 0 0 100%;\\n  height: 15px;\\n}\\n\\n.migaku-card-back .migaku-card-content::before {\\n  order: 0;\\n}\\n\\n.migaku-card-back .migaku-card-content::after {\\n  order: 13;\\n}\\n\\n.migaku-indented {\\n  margin-left: 5%;\\n}\\n\\n.sentence-separator {\\n  order: 7;\\n  width: 100%;\\n  margin: 8px 0;\\n  border: 0;\\n  border-top: 1px solid;\\n  border-color: rgba(0 0 90 / 15%);\\n}\\n\\n.migaku-card-front .migaku-card-sentence {\\n  font-size: 32px;\\n  text-align: center;\\n  width: 100%;\\n  margin: 0;\\n}\\n\\n.migaku-card-front .migaku-card-unknown {\\n  margin: 0;\\n  font-size: 46px;\\n}\\n\\n.migaku-card-back .migaku-card-unknown {\\n  order: 1;\\n  font-size: 46px;\\n  text-align: center;\\n  width: 100%;\\n  margin: 0 0 8px;\\n}\\n\\n.migaku-card-back .migaku-card-sentence {\\n  order: 2;\\n  font-size: 32px;\\n  text-align: center;\\n  width: 100%;\\n}\\n\\n.migaku-card-back .migaku-card-sentence-alternate {\\n  order: 3;\\n  text-align: center;\\n  width: 100%;\\n}\\n\\n.migaku-card-examples {\\n  color: inherit;\\n}\\n\\n.migaku-translation-toggle {\\n  order: 5;\\n  height: 34px;\\n  min-height: 34px;\\n  margin: 16px auto;\\n  padding: 8px 16px;\\n  font-size: .875rem;\\n  line-height: 1.25;\\n}\\n\\n.migaku-card-back .migaku-card-translation {\\n  order: 5;\\n  min-height: 34px;\\n  margin: 16px auto;\\n  padding: 8px 16px;\\n  font-size: .875rem;\\n  line-height: 1.25;\\n  display: flex;\\n  align-items: center;\\n  justify-content: center;\\n  color: rgba(0 0 90 / 60%);\\n  text-align: center;\\n  width: 100%;\\n}\\n\\n.migaku-card-back .migaku-card-translation[hidden] {\\n  display: none;\\n}\\n\\n.migaku-card-back .migaku-card-audio-row {\\n  order: 4;\\n  display: flex;\\n  flex-wrap: wrap;\\n  justify-content: center;\\n  gap: 8px;\\n  width: 100%;\\n  margin: 8px 0;\\n}\\n\\n.migaku-card-back .migaku-card-sentence-audio,\\n.migaku-card-back .migaku-card-unknown-audio {\\n  display: contents;\\n}\\n\\n.migaku-card-back .migaku-card-audio-row br {\\n  display: none;\\n}\\n\\n.migaku-card-back .migaku-translation-toggle {\\n  align-self: center;\\n}\\n\\n.migaku-card-back .migaku-card-screenshot,\\n.migaku-card-back .migaku-card-images {\\n  display: flex;\\n  flex: 0 0 100%;\\n  flex-wrap: wrap;\\n  justify-content: center;\\n  gap: 16px;\\n  width: 100%;\\n  order: 11;\\n}\\n\\n.migaku-card-screenshot br,\\n.migaku-card-images br {\\n  display: none;\\n}\\n\\n.migaku-card-back .migaku-card-screenshot {\\n  order: 11;\\n}\\n\\n.migaku-card-back .migaku-card-images {\\n  order: 12;\\n}\\n\\n.migaku-card-back .migaku-card-screenshot img,\\n.migaku-card-back .migaku-card-images img {\\n  flex: 1 1 300px;\\n  width: 100%;\\n  max-width: 450px;\\n  height: auto;\\n  margin-top: 16px;\\n  border-radius: 16px;\\n}\\n\\n.migaku-card-examples,\\n.migaku-card-definitions {\\n  margin-bottom: 15px;\\n}\\n\\n.migaku-card-back .migaku-card-definitions {\\n  order: 8;\\n  width: 100%;\\n  margin-top: 15px;\\n}\\n\\n.migaku-card-back .migaku-card-examples {\\n  order: 9;\\n  width: 100%;\\n}\\n\\n.migaku-card-back .migaku-card-notes {\\n  order: 10;\\n  width: 100%;\\n  padding: 24px 16px;\\n  border-radius: 16px;\\n  background: #ede3ff;\\n  display: flex;\\n  flex-direction: column;\\n  gap: 8px;\\n  user-select: inherit;\\n  margin: 20px auto;\\n  text-align: center;\\n  font-size: .9375rem;\\n}\\n\\n.migaku-card-back .migaku-card-notes::before {\\n  content: \\\"NOTES\\\";\\n  align-self: center;\\n  color: #5b43a0;\\n  font-size: .75rem;\\n  font-weight: 700;\\n  letter-spacing: .08em;\\n  line-height: 1.25;\\n  transform: translateY(-4px);\\n}\\n\\n.migaku-card-sentence,\\n.migaku-card-unknown,\\n.migaku-card-translation,\\n.migaku-card-examples,\\n.migaku-card-definitions,\\n.migaku-card-notes {\\n  word-break: break-word;\\n}\\n\\n.migaku-card-notes p {\\n  min-height: 20px;\\n  hyphens: auto;\\n}\\n\\n.dict-form {\\n  white-space: nowrap;\\n  word-break: normal;\\n}\\n\\nruby {\\n  ruby-align: center;\\n}\\n\\n.UiButton {\\n  appearance: none;\\n  cursor: pointer;\\n  user-select: none;\\n  color: inherit;\\n  align-items: center;\\n  justify-content: center;\\n  flex-direction: row;\\n  position: relative;\\n  display: inline-flex;\\n  min-height: 34px;\\n  background: none;\\n  border-width: 0px;\\n  border-style: none;\\n  border-color: currentcolor;\\n  border-image: none;\\n  gap: 4px;\\n  padding: 8px 16px;\\n  text-decoration: none;\\n  border-radius: 20px;\\n}\\n\\n.migaku-translation-toggle {\\n  background: #fff;\\n  font-weight: 700;\\n}\\n\\n.migaku-card-shell > .migaku-type-toggle {\\n  position: static;\\n  align-self: center;\\n  min-height: auto;\\n  margin: 4px auto 0;\\n  padding: 4px;\\n  transform: none;\\n  color: rgba(0 0 90 / 30%);\\n  background: transparent;\\n  box-shadow: none;\\n  font-size: 0;\\n  font-weight: 400;\\n  white-space: nowrap;\\n  transition: color 120ms ease;\\n}\\n\\n.migaku-card-shell > .migaku-type-toggle::after {\\n  content: \\\"Customize front of card\\\";\\n  font-size: 1rem;\\n}\\n\\n.migaku-card-shell > .migaku-type-toggle[aria-expanded=\\\"true\\\"]::after {\\n  content: \\\"Dismiss\\\";\\n}\\n\\n.migaku-card-shell > .migaku-type-toggle:hover {\\n  border: 0;\\n  color: rgba(0 0 90 / 60%);\\n}\\n\\n.migaku-card-shell > .migaku-type-toggle[hidden],\\n.migaku-card-shell > .migaku-typeselect[hidden] {\\n  display: none;\\n}\\n\\n.migaku-card-shell > .migaku-typeselect {\\n  position: static;\\n  margin: 8px auto 0;\\n  padding: 16px;\\n  transform: none;\\n  text-align: center;\\n}\\n\\n.migaku-typeselect {\\n  --migaku-selected-tick: url(\\\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%238c7bd6' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m20 6-11 11-5-5'/%3E%3C/svg%3E\\\");\\n  --migaku-unselected-tick: url(\\\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14' viewBox='0 0 24 24' fill='none' stroke='%238c7bd6' stroke-opacity='0' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m20 6-11 11-5-5'/%3E%3C/svg%3E\\\");\\n}\\n\\n.migaku-typeselect form {\\n  display: grid;\\n  grid-template-areas:\\n    \\\"section-title section-title\\\"\\n    \\\"card-mode audio\\\"\\n    \\\"section-disclaimer section-disclaimer\\\";\\n  grid-template-columns: auto auto;\\n  align-items: flex-start;\\n  justify-content: center;\\n  column-gap: 40px;\\n  row-gap: 12px;\\n}\\n\\n.migaku-typeselect form::before {\\n  grid-area: section-title;\\n  content: \\\"Customize front of card\\\";\\n  font-size: 1.25rem;\\n  font-weight: 700;\\n  text-align: center;\\n}\\n\\n.migaku-typeselect form::after {\\n  grid-area: section-disclaimer;\\n  content: 'These toggles control the \\\"Is Vocab Card\\\" and \\\"Is Audio Card\\\" fields.\\\\A These values determine what is shown on the front of the card when you are reviewing.';\\n  max-width: 640px;\\n  justify-self: center;\\n  color: rgba(0 0 90 / 60%);\\n  font-size: .75rem;\\n  line-height: 1.4;\\n  white-space: pre-line;\\n  text-align: center;\\n}\\n\\n.migaku-card-mode-control {\\n  grid-area: card-mode;\\n  display: flex;\\n  flex-wrap: wrap;\\n  align-items: center;\\n  justify-content: center;\\n  column-gap: 8px;\\n  row-gap: 4px;\\n  white-space: nowrap;\\n  cursor: pointer;\\n}\\n\\n.migaku-card-mode-control::before {\\n  flex: 0 0 100%;\\n  content: \\\"Which field is on the front:\\\";\\n  font-size: 1rem;\\n  text-align: center;\\n}\\n\\n.migaku-card-mode-control span {\\n  display: flex;\\n  align-items: center;\\n  width: auto;\\n  min-height: 24px;\\n  white-space: nowrap;\\n  color: rgba(0 0 90 / 60%);\\n  font-size: .875rem;\\n  font-weight: 400;\\n  text-decoration: none;\\n}\\n\\n.migaku-card-mode-control span::before {\\n  content: \\\"\\\";\\n  flex: 0 0 16px;\\n  width: 16px;\\n  height: 14px;\\n  background-image: var(--migaku-unselected-tick);\\n  background-position: left center;\\n  background-repeat: no-repeat;\\n  background-size: 14px;\\n}\\n\\n.migaku-audio-card-control {\\n  grid-area: audio;\\n  display: flex;\\n  flex-wrap: wrap;\\n  align-items: center;\\n  justify-content: center;\\n  column-gap: 8px;\\n  row-gap: 4px;\\n  white-space: nowrap;\\n  cursor: pointer;\\n}\\n\\n.migaku-audio-card-control > span {\\n  order: 0;\\n  flex: 0 0 100%;\\n  font-size: 0;\\n  text-align: center;\\n}\\n\\n.migaku-audio-card-control > span::after {\\n  content: \\\"Text or audio on the front:\\\";\\n  font-size: 1rem;\\n}\\n\\n.migaku-audio-card-control::before,\\n.migaku-audio-card-control::after {\\n  display: flex;\\n  align-items: center;\\n  padding-left: 16px;\\n  min-height: 24px;\\n  background-position: left center;\\n  background-repeat: no-repeat;\\n  background-size: 14px;\\n  color: rgba(0 0 90 / 60%);\\n  font-size: .875rem;\\n  font-weight: 400;\\n  text-decoration: none;\\n}\\n\\n.migaku-audio-card-control::before {\\n  order: 1;\\n  content: \\\"Text\\\";\\n  background-image: var(--migaku-unselected-tick);\\n}\\n\\n.migaku-audio-card-control input {\\n  order: 2;\\n}\\n\\n.migaku-audio-card-control::after {\\n  order: 3;\\n  content: \\\"Audio\\\";\\n  background-image: var(--migaku-unselected-tick);\\n}\\n\\n/* Older supported Anki WebEngines omit decorative ticks and rely on the switch.\\n * Newer Chromium versions enhance the selected label without changing layout. */\\n@supports selector(.migaku-card-mode-control:has(input:checked)) {\\n  .migaku-card-mode-control:not(:has(input:checked)) span:first-child::before,\\n  .migaku-card-mode-control:has(input:checked) span:last-child::before,\\n  .migaku-audio-card-control:not(:has(input:checked))::before,\\n  .migaku-audio-card-control:has(input:checked)::after {\\n    background-image: var(--migaku-selected-tick);\\n  }\\n}\\n\\n.migaku-typeselect input[type=\\\"checkbox\\\"] {\\n  appearance: none;\\n  position: relative;\\n  width: 44px;\\n  height: 24px;\\n  margin: 0;\\n  border: 0;\\n  border-radius: 999px;\\n  background: rgba(0 0 90 / 18%);\\n  cursor: pointer;\\n  transition: background 120ms ease;\\n}\\n\\n.migaku-typeselect input[type=\\\"checkbox\\\"]::before {\\n  position: absolute;\\n  top: 3px;\\n  left: 3px;\\n  width: 18px;\\n  height: 18px;\\n  border-radius: 50%;\\n  background: #fff;\\n  box-shadow: 0 1px 3px rgba(0 0 90 / 20%);\\n  content: \\\"\\\";\\n  transition: transform 120ms ease;\\n}\\n\\n.migaku-typeselect input[type=\\\"checkbox\\\"]:checked {\\n  background: #6750a4;\\n}\\n\\n.migaku-typeselect input[type=\\\"checkbox\\\"]:checked::before {\\n  transform: translateX(20px);\\n}\\n\\n@media only screen and (max-width: 520px) {\\n  .migaku-card-front .migaku-card-unknown,\\n  .migaku-card-back .migaku-card-unknown {\\n    font-size: 40px;\\n  }\\n\\n  .migaku-card-front .migaku-card-sentence,\\n  .migaku-card-back .migaku-card-sentence {\\n    font-size: 28px;\\n  }\\n\\n  .migaku-typeselect form {\\n    grid-template-areas:\\n      \\\"section-title\\\"\\n      \\\"card-mode\\\"\\n      \\\"audio\\\"\\n      \\\"section-disclaimer\\\";\\n    grid-template-columns: 1fr;\\n  }\\n\\n  .migaku-audio-card-control {\\n    margin-top: 12px;\\n  }\\n}\\n\\n.ankidroid_dark_mode.card,\\n.nightMode.card {\\n  color: #fff;\\n  background: #0a002a;\\n}\\n\\n.ankidroid_dark_mode main.container,\\n.nightMode main.container {\\n  background: #0a002a;\\n}\\n\\n.ankidroid_dark_mode .migaku-card-examples,\\n.nightMode.card .migaku-card-examples {\\n  color: inherit;\\n}\\n\\n.ankidroid_dark_mode .migaku-card,\\n.nightMode .migaku-card,\\n.ankidroid_dark_mode .migaku-typeselect,\\n.nightMode .migaku-typeselect {\\n  background: #202047;\\n}\\n\\n.ankidroid_dark_mode .migaku-card,\\n.nightMode .migaku-card,\\n.ankidroid_dark_mode .migaku-typeselect,\\n.nightMode .migaku-typeselect,\\n.ankidroid_dark_mode .UiButton,\\n.nightMode .UiButton {\\n  box-shadow: 0 9px 20px rgb(0 0 0 / 18%), 0 3.76px 8.3556px rgb(0 0 0 / 14.4%), 0 2.0103px 4.4673px rgb(0 0 0 / 8.11%), 0 1.127px 2.5043px rgb(0 0 0 / 3.63%), 0 .5985px 1.33px rgb(0 0 0 / 2.8%);\\n}\\n\\n.ankidroid_dark_mode .sentence-separator,\\n.nightMode .sentence-separator {\\n  border-color: rgba(255 255 255 / 19%);\\n}\\n\\n.ankidroid_dark_mode .migaku-translation-toggle,\\n.nightMode .migaku-translation-toggle {\\n  background: #2b2b60;\\n}\\n\\n.ankidroid_dark_mode .migaku-card-notes,\\n.nightMode .migaku-card-notes {\\n  background: #36206d;\\n}\\n\\n.ankidroid_dark_mode .migaku-card-notes::before,\\n.nightMode .migaku-card-notes::before {\\n  color: #b8a3f0;\\n}\\n\\n.ankidroid_dark_mode .migaku-card-shell > .migaku-type-toggle,\\n.nightMode .migaku-card-shell > .migaku-type-toggle {\\n  box-shadow: none;\\n  color: rgba(255 255 255 / 30%);\\n}\\n\\n.ankidroid_dark_mode .migaku-card-shell > .migaku-type-toggle:hover,\\n.nightMode .migaku-card-shell > .migaku-type-toggle:hover {\\n  color: rgba(255 255 255 / 60%);\\n}\\n\\n.ankidroid_dark_mode .migaku-card-translation,\\n.nightMode .migaku-card-translation,\\n.ankidroid_dark_mode .migaku-typeselect form::after,\\n.nightMode .migaku-typeselect form::after,\\n.ankidroid_dark_mode .migaku-type-toggle,\\n.nightMode .migaku-type-toggle,\\n.ankidroid_dark_mode .migaku-card-mode-control span,\\n.nightMode .migaku-card-mode-control span,\\n.ankidroid_dark_mode .migaku-audio-card-control::before,\\n.nightMode .migaku-audio-card-control::before,\\n.ankidroid_dark_mode .migaku-audio-card-control::after,\\n.nightMode .migaku-audio-card-control::after {\\n  color: rgba(255 255 255 / 60%);\\n}\\n\\n.ankidroid_dark_mode .migaku-typeselect input[type=\\\"checkbox\\\"],\\n.nightMode .migaku-typeselect input[type=\\\"checkbox\\\"] {\\n  background: rgba(255 255 255 / 19%);\\n}\\n\\n.ankidroid_dark_mode .migaku-typeselect input[type=\\\"checkbox\\\"]:checked,\\n.nightMode .migaku-typeselect input[type=\\\"checkbox\\\"]:checked {\\n  background: #8c7bd6;\\n}\\n\\n.migaku-card-sentence-audio .replay-button,\\n.migaku-card-unknown-audio .replay-button {\\n  appearance: none;\\n  box-sizing: border-box;\\n  position: relative;\\n  display: inline-flex;\\n  align-items: center;\\n  justify-content: center;\\n  gap: 3px;\\n  height: 40px;\\n  padding: 8px;\\n  border: 0;\\n  border-radius: 20px;\\n  background: #ede3ff;\\n  color: #672fc3;\\n  font-size: 0;\\n  line-height: 0;\\n  text-decoration: none;\\n  cursor: pointer;\\n  transform: scale(1);\\n  transition: transform 125ms ease;\\n}\\n\\n.migaku-card-sentence-audio .replay-button {\\n  width: 65px;\\n}\\n\\n.migaku-card-unknown-audio .replay-button {\\n  width: 40px;\\n}\\n\\n.migaku-card-sentence-audio .replay-button svg,\\n.migaku-card-unknown-audio .replay-button svg,\\n.migaku-card-sentence-audio .playImage,\\n.migaku-card-unknown-audio .playImage {\\n  display: none !important;\\n}\\n\\n.migaku-card-sentence-audio .replay-button::before,\\n.migaku-card-unknown-audio .replay-button::before {\\n  position: absolute;\\n  top: 50%;\\n  left: 8px;\\n  width: 24px;\\n  height: 24px;\\n  flex: 0 0 24px;\\n  transform: translateY(-50%);\\n  background: currentcolor;\\n  content: \\\"\\\";\\n  -webkit-mask: url(\\\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6.5 16H6a4 4 0 0 1 0-8h.5l1.573-3.146A1.545 1.545 0 0 1 11 5.545v12.91a1.545 1.545 0 0 1-2.927.69zM13 5a1 1 0 0 1 1-1 8 8 0 1 1 0 16 1 1 0 1 1 0-2 6 6 0 0 0 0-12 1 1 0 0 1-1-1M14 8a1 1 0 1 0 0 2 2 2 0 1 1 0 4 1 1 0 1 0 0 2 4 4 0 0 0 0-8'/%3E%3C/svg%3E\\\") center / contain no-repeat;\\n  mask: url(\\\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6.5 16H6a4 4 0 0 1 0-8h.5l1.573-3.146A1.545 1.545 0 0 1 11 5.545v12.91a1.545 1.545 0 0 1-2.927.69zM13 5a1 1 0 0 1 1-1 8 8 0 1 1 0 16 1 1 0 1 1 0-2 6 6 0 0 0 0-12 1 1 0 0 1-1-1M14 8a1 1 0 1 0 0 2 2 2 0 1 1 0 4 1 1 0 1 0 0 2 4 4 0 0 0 0-8'/%3E%3C/svg%3E\\\") center / contain no-repeat;\\n}\\n\\n.migaku-card-sentence-audio .replay-button::after {\\n  position: absolute;\\n  top: 50%;\\n  right: 8px;\\n  width: 22px;\\n  height: 13px;\\n  flex: 0 0 22px;\\n  border-radius: 3px;\\n  background:\\n    linear-gradient(currentcolor, currentcolor) 0 0 / 80% 3px no-repeat,\\n    linear-gradient(currentcolor, currentcolor) 0 5px / 100% 3px no-repeat,\\n    linear-gradient(currentcolor, currentcolor) 0 10px / 70% 3px no-repeat;\\n  content: \\\"\\\";\\n  transform: translateY(-50%);\\n}\\n\\n.migaku-card-sentence-audio .replay-button:focus:not(:focus-visible)::after {\\n  animation: migaku-audio-sentence-lines ease-in-out 3s;\\n}\\n\\n.migaku-card-unknown-audio .replay-button::after {\\n  position: absolute;\\n  inset: 0;\\n  border: 2px solid currentcolor;\\n  border-radius: 50%;\\n  content: \\\"\\\";\\n  opacity: 0;\\n  pointer-events: none;\\n}\\n\\n.migaku-card-unknown-audio .replay-button:focus:not(:focus-visible)::after {\\n  animation: migaku-audio-progress-circle linear 3s;\\n}\\n\\n.migaku-card-sentence-audio .replay-button:active::after,\\n.migaku-card-unknown-audio .replay-button:active::after {\\n  animation: none;\\n}\\n\\n.ankidroid_dark_mode .migaku-card-sentence-audio .replay-button,\\n.nightMode .migaku-card-sentence-audio .replay-button,\\n.ankidroid_dark_mode .migaku-card-unknown-audio .replay-button,\\n.nightMode .migaku-card-unknown-audio .replay-button {\\n  background: #493085;\\n  color: #b272ff;\\n}\\n\\n@media (hover: hover) {\\n  .migaku-card-sentence-audio .replay-button:hover,\\n  .migaku-card-unknown-audio .replay-button:hover {\\n    transform: scale(1.075);\\n  }\\n\\n  .migaku-card-sentence-audio .replay-button:active,\\n  .migaku-card-unknown-audio .replay-button:active {\\n    transform: scale(1);\\n  }\\n}\\n\\n@media (hover: none) {\\n  .migaku-card-sentence-audio .replay-button:active,\\n  .migaku-card-unknown-audio .replay-button:active {\\n    transform: scale(.925);\\n  }\\n}\\n\\n@keyframes migaku-audio-sentence-lines {\\n  0% {\\n    opacity: 0;\\n    background-size: 0 3px, 0 3px, 0 3px;\\n  }\\n\\n  33% {\\n    opacity: 1;\\n    background-size: 80% 3px, 0 3px, 0 3px;\\n  }\\n\\n  66% {\\n    background-size: 80% 3px, 100% 3px, 0 3px;\\n  }\\n\\n  100% {\\n    background-size: 80% 3px, 100% 3px, 70% 3px;\\n  }\\n}\\n\\n@keyframes migaku-audio-progress-circle {\\n  0% {\\n    opacity: 1;\\n    clip-path: polygon(50% 0%, 50% 50%, 50% 0%, 50% 0%, 50% 0%, 50% 0%, 50% 0%);\\n  }\\n\\n  12.5% {\\n    opacity: 1;\\n    clip-path: polygon(50% 0%, 50% 50%, 100% 0%, 100% 0%, 100% 0%, 100% 0%, 100% 0%);\\n  }\\n\\n  37.5% {\\n    opacity: 1;\\n    clip-path: polygon(50% 0%, 50% 50%, 100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 0%);\\n  }\\n\\n  62.5% {\\n    opacity: 1;\\n    clip-path: polygon(50% 0%, 50% 50%, 0% 100%, 0% 100%, 0% 100%, 100% 100%, 100% 0%);\\n  }\\n\\n  87.5% {\\n    opacity: 1;\\n    clip-path: polygon(50% 0%, 50% 50%, 0% 0%, 0% 0%, 0% 100%, 100% 100%, 100% 0%);\\n  }\\n\\n  100% {\\n    opacity: 0;\\n    clip-path: polygon(50% 0%, 50% 50%, 50% 0%, 0% 0%, 0% 100%, 100% 100%, 100% 0%);\\n  }\\n}\\n\\nt {\\n  font-weight: bold;\\n}\\n\\n@media only screen and (max-width: 768px) {\\n  main.container {\\n    padding-top: 16px;\\n  }\\n\\n  .migaku-card,\\n  .migaku-typeselect {\\n    width: 100%;\\n  }\\n}\\n\\n/*###MIGAKU JAPANESE SUPPORT CSS STARTS###*/.word {\\n    position: relative;\\n}\\n\\n.popup {\\n    visibility: hidden;\\n    position: absolute;\\n\\n    z-index: 100;\\n\\n    padding: 7px;\\n    border-radius: 5px;\\n\\n    text-align: left;\\n\\n    background-color: #e5f9ff;\\n    box-shadow: rgba(0, 0, 0, .35) 0 5px 15px;\\n}\\n\\n.nightMode .popup,\\n.ankidroid_dark_mode .popup {\\n    color: #ffffff;\\n    background-color: #2b303b;\\n}\\n\\n.popup-active .popup {\\n    visibility: visible;\\n}\\n\\n.popup-direction-u .popup {\\n    left: 0;\\n    bottom: calc(100% + 14px);\\n}\\n\\n.popup-direction-d .popup {\\n    left: 0;\\n    top: calc(100% + 14px);\\n}\\n\\n.popup-direction-l .popup {\\n    right: calc(100% + 14px);\\n    top: 0;\\n}\\n\\n.popup-direction-r .popup {\\n    left: calc(100% + 14px);\\n    top: 0;\\n}\\n\\n.popup-direction-u .popup:after {\\n    content: \\\" \\\";\\n    position: absolute;\\n    left: 5px;\\n    bottom: -10px;\\n    border-top: 10px solid #e5f9ff;\\n    border-right: 10px solid transparent;\\n    border-left: 10px solid transparent;\\n    border-bottom: none;\\n}\\n\\n.nightMode .popup-direction-u .popup:after,\\n.ankidroid_dark_mode .popup-direction-u .popup:after {\\n    border-top: 10px solid #2b303b;\\n}\\n\\n.popup-direction-d .popup:after {\\n    content: \\\" \\\";\\n    position: absolute;\\n    left: 5px;\\n    top: -10px;\\n    border-top: none;\\n    border-right: 10px solid transparent;\\n    border-left: 10px solid transparent;\\n    border-bottom: 10px solid #e5f9ff;\\n}\\n\\n.nightMode .popup-direction-d .popup:after,\\n.ankidroid_dark_mode .popup-direction-d .popup:after {\\n    border-bottom: 10px solid #2b303b;\\n}\\n\\n.popup-direction-l .popup:after {\\n    content: \\\" \\\";\\n    position: absolute;\\n    right: -10px;\\n    top: 5px;\\n    border-top: 10px solid transparent;\\n    border-right: none;\\n    border-left: 10px solid #e5f9ff;\\n    border-bottom: 10px solid transparent;\\n}\\n\\n.nightMode .popup-direction-l .popup:after,\\n.ankidroid_dark_mode .popup-direction-l .popup:after {\\n    border-left: 10px solid #2b303b;\\n}\\n\\n.popup-direction-r .popup:after {\\n    content: \\\" \\\";\\n    position: absolute;\\n    left: -10px;\\n    top: 5px;\\n    border-top: 10px solid transparent;\\n    border-right: 10px solid #e5f9ff;\\n    border-left: none;\\n    border-bottom: 10px solid transparent;\\n}\\n\\n.nightMode .popup-direction-r .popup:after,\\n.ankidroid_dark_mode .popup-direction-r .popup:after {\\n    border-right: 10px solid #2b303b;\\n}\\n\\n\\n.popup-hover-box {\\n    visibility: hidden;\\n    position: absolute;\\n    z-index: 50;\\n}\\n\\n.popup-active .popup-hover-box {\\n    visibility: visible;\\n}\\n\\n.popup-direction-u .popup-hover-box {\\n    left: 0;\\n    bottom: 100%;\\n    width: 100%;\\n    height: calc(14px + 5px);\\n}\\n\\n.popup-direction-d .popup-hover-box {\\n    left: 0;\\n    top: 100%;\\n    width: 100%;\\n    height: calc(14px + 5px);\\n}\\n\\n.popup-direction-l .popup-hover-box {\\n    top: 0;\\n    right: 100%;\\n    width: calc(14px + 5px);\\n    height: 100%;\\n}\\n\\n.popup-direction-r .popup-hover-box {\\n    top: 0;\\n    left: 100%;\\n    width: calc(14px + 5px);\\n    height: 100%;\\n}\\n\\n\\n.popup .pitch-graph {\\n    font-size: 30px;\\n    line-height: 30px;\\n    white-space: nowrap;\\n}\\n\\n\\n.pitch-h,\\n.word.active .pitch-hover-h {\\n    color: #005CE6;\\n}\\n\\n.pitch-a,\\n.word.active .pitch-hover-a {\\n    color: #E60000;\\n}\\n\\n.pitch-n,\\n.word.active .pitch-hover-n {\\n    color: #E68A00;\\n}\\n\\n.pitch-o,\\n.word.active .pitch-hover-o {\\n    color: #00802B;\\n}\\n\\n.pitch-k,\\n.word.active .pitch-hover-k {\\n    color: #AC00E6;\\n}\\n\\n.pitch-bg-h,\\n.word.active .pitch-bg-hover-h {\\n    background-color: #005CE6;\\n}\\n\\n.pitch-bg-a,\\n.word.active .pitch-bg-hover-a {\\n    background-color: #E60000;\\n}\\n\\n.pitch-bg-n,\\n.word.active .pitch-bg-hover-n {\\n    background-color: #E68A00;\\n}\\n\\n.pitch-bg-o,\\n.word.active .pitch-bg-hover-o {\\n    background-color: #00802B;\\n}\\n\\n.pitch-bg-k,\\n.word.active .pitch-bg-hover-k {\\n    background-color: #AC00E6;\\n}\\n\\n.pitch-h.pitch-bg-h,\\n.word.active .pitch-hover-h.pitch-bg-hover-h {\\n    background-color: #002762;\\n}\\n\\n.pitch-a.pitch-bg-a,\\n.word.active .pitch-hover-a.pitch-bg-hover-a {\\n    background-color: #6b0000;\\n}\\n\\n.pitch-n.pitch-bg-n,\\n.word.active .pitch-hover-n.pitch-bg-hover-n {\\n    background-color: #6e4100;\\n}\\n\\n.pitch-o.pitch-bg-o,\\n.word.active .pitch-hover-o.pitch-bg-hover-o {\\n    background-color: #003b14;\\n}\\n\\n.pitch-k.pitch-bg-k,\\n.word.active .pitch-hover-k.pitch-bg-hover-k {\\n    background-color: #3e0053;\\n}\\n\\n.pitch-graph {\\n    display: inline-block;\\n    position: relative;\\n}\\n\\n.pitch-box {\\n    display: inline-block;\\n    position: relative;\\n    margin-top: 0.6em;\\n    margin-bottom: 0.1em;\\n    margin-left: 0.2em;\\n    margin-right: 0.2em;\\n}\\n\\n.pitch-overbar {\\n    display: inline-block;\\n    position: absolute;\\n    height: 0.1em;\\n    width: 100%;\\n    top: -0.275em;\\n    left: 0;\\n    background-color: currentColor;\\n}\\n\\n.pitch-drop {\\n    height: 0.4em;\\n    width: 0.1em;\\n    position: absolute;\\n    top: -0.275em;\\n    right: -0.075em;\\n    background-color: currentColor;\\n}\\n\\n.pitch-diamond {\\n    display: inline-block;\\n    width: 0.55em;\\n    height: 0.55em;\\n    transform: rotate(45deg) scale(0.71, 0.71);\\n    margin-left: 0.05em;\\n    margin-right: 0.05em;\\n}\\n\\n.pitch-circle-left {\\n    display: inline-block;\\n    width: 0.25em;\\n    height: 0.5em;\\n    border-top-left-radius: 200% 100%;\\n    border-bottom-left-radius: 200% 100%;\\n    margin-left: 0.05em;\\n}\\n\\n.pitch-circle-right {\\n    display: inline-block;\\n    width: 0.25em;\\n    height: 0.5em;\\n    border-top-right-radius: 200% 100%;\\n    border-bottom-right-radius: 200% 100%;\\n    margin-right: 0.05em;\\n}\\n\\n.pitch-shape-hover .pitch-diamond,\\n.pitch-shape-hover .pitch-circle-left,\\n.pitch-shape-hover .pitch-circle-right {\\n    display: none;\\n}\\n\\n.pitch-shape-hover.active .pitch-diamond,\\n.pitch-shape-hover.active .pitch-circle-left,\\n.pitch-shape-hover.active .pitch-circle-right {\\n    display: inline-block;\\n}\\n\\n\\n.furigana-invisible rt {\\n    display: none;\\n}\\n\\n.furigana-invisible .migaku-webkit-ruby-reading {\\n    display: none;\\n}\\n\\n.furigana-hover:not(.active) rt {\\n    display: none;\\n}\\n\\n.furigana-hover:not(.active) .migaku-webkit-ruby-reading {\\n    display: none;\\n}\\n\\n\\nruby > rt {\\n    user-select: none;\\n}\\n\\n.migaku-webkit-ruby {\\n    position: relative;\\n    display: inline-block;\\n    padding-top: .58em;\\n    vertical-align: baseline;\\n    line-height: 1;\\n}\\n\\n.migaku-webkit-ruby-reading {\\n    position: absolute;\\n    top: 0;\\n    left: 50%;\\n    transform: translateX(-50%);\\n    font-size: .5em;\\n    line-height: 1;\\n    user-select: none;\\n    white-space: nowrap;\\n}\\n\\n.migaku-webkit-ruby-surface {\\n    display: block;\\n    line-height: 1;\\n}\\n\\n@media only screen and (max-width: 520px) {\\n    .migaku-card-sentence {\\n        line-height: 1.7;\\n    }\\n\\n    .migaku-card-unknown {\\n        line-height: 1;\\n    }\\n}\\n/*###MIGAKU JAPANESE SUPPORT CSS ENDS###*/\",\"latexPre\":\"\\\\documentclass[12pt]{article}\\n\\\\special{papersize=3in,5in}\\n\\\\usepackage[utf8]{inputenc}\\n\\\\usepackage{amssymb,amsmath}\\n\\\\pagestyle{empty}\\n\\\\setlength{\\\\parindent}{0in}\\n\\\\begin{document}\\n\",\"latexPost\":\"\\\\end{document}\",\"latexsvg\":false,\"req\":[[0,\"any\",[0]]],\"originalStockKind\":1}}";
const OFFICIAL_MIGAKU_FIELDS = ["Sentence", "Translation", "Target Word", "Definitions", "Screenshot", "Sentence Audio", "Word Audio", "Images", "Example Sentences", "Notes", "Reading", "Is Vocabulary Card", "Is Audio Card"];

// field name mapping
const FieldMapper = {
  getFieldNames: () => OFFICIAL_MIGAKU_FIELDS.slice(),
  // Match Migaku's actual field definitions by name, not the output field order.
  normalizeName: (name) => String(name || '').toLowerCase().replace(/[^a-z0-9]/g, ''),
  aliases: {
    word: 'Target Word', targetword: 'Target Word', expression: 'Target Word', vocabulary: 'Target Word',
    sentence: 'Sentence', examplesentence: 'Sentence',
    translatedsentence: 'Translation', sentencetranslation: 'Translation', translation: 'Translation',
    definitions: 'Definitions', definition: 'Definitions', meaning: 'Definitions',
    screenshot: 'Screenshot', screenshots: 'Screenshot', sentenceimage: 'Screenshot',
    images: 'Images', image: 'Images', pictures: 'Images',
    sentenceaudio: 'Sentence Audio', wordaudio: 'Word Audio', targetwordaudio: 'Word Audio',
    examplesentences: 'Example Sentences', examples: 'Example Sentences',
    notes: 'Notes', note: 'Notes', reading: 'Reading', pronunciation: 'Reading',
    isvocabularycard: 'Is Vocabulary Card', isvocabcard: 'Is Vocabulary Card', isvocab: 'Is Vocabulary Card',
    isaudiocard: 'Is Audio Card', isaudio: 'Is Audio Card',
  },
  sourceFields(card, cardType) {
    const values = [card.primaryField || '', card.secondaryField || '', ...(card.fields ? card.fields.split('\u001f') : [])];
    const defs = Array.isArray(cardType?.config?.fields) ? cardType.config.fields : [];
    return values.map((value, i) => {
      const def = defs[i] || {};
      const sourceName = String(def.name || '');
      const name = FieldMapper.aliases[FieldMapper.normalizeName(sourceName)] ||
        (sourceName && !/^field\s*\d+$/i.test(sourceName) ? null : FieldMapper.aliases[FieldMapper.normalizeName(CONFIG.MIGAKU_FIELDS[i])]);
      const type = String(def.type || '').toUpperCase();
      return { value: String(value || ''), name, sourceName, type,
        image: type === 'IMAGE' || name === 'Images' || name === 'Screenshot',
        audio: type === 'AUDIO' || type === 'AUDIO_LONG' || name === 'Word Audio' || name === 'Sentence Audio' };
    });
  },
  async buildFieldValues(card, cardType, settings, ensureMediaInZip) {
    const out = Object.fromEntries(OFFICIAL_MIGAKU_FIELDS.map(name => [name, '']));
    const seen = new Set();
    for (const f of FieldMapper.sourceFields(card, cardType)) {
      if (!f.name) {
        // Migaku stores syntax-edit bookkeeping after the visible card fields.
        // Do not mistake it for a learner's notes. Preserve other unknown fields.
        if (FieldMapper.normalizeName(f.sourceName) === 'syntax' ||
            /^(?:\{\s*)?"syntax"\s*:\s*\{\s*"targetWordEdited"\s*:\s*(?:true|false)\s*,\s*"sentenceEdited"\s*:\s*(?:true|false)\s*\}\s*\}?$/i.test(f.value.trim())) continue;
        // Preserve unrecognized textual data instead of silently shifting columns.
        if (f.value && !f.image && !f.audio) {
          const label = String(f.sourceName || 'Additional field').replace(/[<>&]/g, '');
          out.Notes += (out.Notes ? '<br>' : '') + '<b>' + label + ':</b> ' + f.value;
        }
        continue;
      }
      if (f.name.startsWith('Is ')) seen.add(f.name);
      if (!f.value) continue;
      let value = f.value;
      if (f.image || f.audio) {
        if (f.image ? !settings.includeImages : !settings.includeAudio) continue;
        const refs = MediaHandler.extractMediaPaths(value);
        if (!refs.length) refs.push(value);
        const tags = [];
        for (const ref of refs) {
          const mediaName = await ensureMediaInZip(ref);
          if (mediaName) tags.push(f.image ? `<img src="${mediaName}">` : `[sound:${mediaName}]`);
        }
        value = tags.join(f.image ? '<br>' : ' ');
      }
      // Migaku's Japanese syntax must remain untouched for the embedded renderer.
      if (value) out[f.name] += (out[f.name] ? '<br>' : '') + value;
    }
    const truth = v => !/^(?:|0|false|no)$/i.test(String(v).replace(/<[^>]*>/g, '').trim());
    const typeName = String(cardType?.name || '').toLowerCase();
    const mode = settings.cardMode || 'auto';
    let vocab = seen.has('Is Vocabulary Card') ? truth(out['Is Vocabulary Card']) : /\b(vocab(?:ulary)?|word)\b/.test(typeName) && !/\bsentence\b/.test(typeName);
    let audio = seen.has('Is Audio Card') ? truth(out['Is Audio Card']) : /\b(audio|listening)\b/.test(typeName);
    if (mode !== 'auto') { vocab = mode.startsWith('vocab'); audio = mode.endsWith('audio'); }
    // Do not generate a blank front when the requested prompt is missing.
    if (!out.Sentence && out['Target Word']) vocab = true;
    if (!out['Target Word'] && out.Sentence) vocab = false;
    if (audio && !out[vocab ? 'Word Audio' : 'Sentence Audio']) audio = false;
    if (!out.Sentence && !out['Target Word'] && !audio) throw new Error('Card ' + card.id + ' has no recognized Japanese sentence or target word. Export stopped to avoid blank cards.');
    out['Is Vocabulary Card'] = vocab ? '1' : '';
    out['Is Audio Card'] = audio ? '1' : '';
    // Preserve provided reading; derive a simple one-word reading only when unambiguous.
    if (!out.Reading) {
      const word = out['Target Word'].replace(/<[^>]*>/g, '').trim();
      const match = word.match(/^[^\[\]]+\[([ぁ-ゖァ-ヺー]+)(?:;[^\]]*)?\]$/u);
      if (match) out.Reading = match[1];
      else if (/^[ぁ-ゖァ-ヺー]+$/u.test(word)) out.Reading = word;
    }
    return OFFICIAL_MIGAKU_FIELDS.map(name => out[name]);
  },
};

// protect against exporting academy courses (migaku doesn't want these redistributed)
const DeckProtection = {
  checkForbiddenContent: (cardTypes) => {
    return cardTypes.some((ct) => {
      var name = ct && ct.name ? String(ct.name) : "";
      return CONFIG.FORBIDDEN_PATTERNS.test(name);
    });
  },

  getForbiddenMessage: () => {
    return (
      "Migaku Academy/Fundamentals Course Content is not allowed to be exported! " +
      "If you are not exporting a Migaku course and see this error message, " +
      "check the selected deck and contact the exporter maintainer if the problem persists."
    );
  },
};

// anki db creation
// SRS migration: preserve source chronology and calendar due dates; do not
// attempt to translate proprietary FSRS/RWKV memory-state parameters.
const SrsMigration = {
  DAY: 86400000,
  EPOCH: Date.UTC(2020, 0, 1),
  localDay(ms) {
    const d = new Date(ms);
    return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - this.EPOCH) / this.DAY);
  },
  utcDay(ms) { return Math.floor((ms - this.EPOCH) / this.DAY); },
  anchor(now = Date.now()) {
    const date = new Date(now); date.setHours(0,0,0,0);
    return {now, crt: Math.floor(date.getTime()/1000), day: this.localDay(now), offset: date.getTimezoneOffset()};
  },
  number(value, name) {
    if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) throw new Error('Invalid Migaku scheduling value: ' + name);
    return Number(value);
  },
  count(value, name) {
    const n = this.number(value, name);
    if (!Number.isSafeInteger(n) || n < 0 || n > 2147483647) throw new Error('Invalid Migaku counter: ' + name);
    return n;
  },
  day(value, name) {
    const n = this.number(value, name);
    if (!Number.isSafeInteger(n) || n < 0 || n > 36525) throw new Error('Unsupported Migaku day format: ' + name + ' (' + n + '). Export stopped to protect scheduling.');
    return n;
  },
  timestamp(value, anchor) {
    if (value == null || value === '' || !/^\d+$/.test(String(value))) return null;
    const n = Number(value), ms = n < 1e11 ? n * 1000 : n;
    return Number.isSafeInteger(ms) && ms >= this.EPOCH && ms <= anchor.now + this.DAY ? ms : null;
  },
  // Source id is the event timestamp in the original exporter; mod is a
  // sync modification time, not necessarily when the review took place.
  eventTime(r, anchor, audit) {
    const day = this.day(r.day, 'review.day');
    const valid = ms => ms !== null && Math.min(Math.abs(this.utcDay(ms)-day), Math.abs(this.localDay(ms)-day)) <= 1;
    const id = this.timestamp(r.id, anchor);
    if (valid(id)) return id;
    const mod = this.timestamp(r.mod, anchor);
    if (valid(mod)) { audit.timestampFallbacks++; return mod; }
    throw new Error('Cannot verify timestamp for Migaku review ' + r.id + '. Export stopped rather than writing a false date.');
  },
  easeFactor(value, audit) {
    // Migaku FSRS/legacy factor 1.0 is not a valid Anki SM-2 ease.
    const f = Number(value);
    if (Number.isFinite(f) && f >= 1.3 && f <= 5) return Math.round(f*1000);
    audit.neutralFactors++;
    return 2500; // compatibility placeholder, not a reconstructed memory state
  },
  // Original data shows review.interval is elapsed days, not the next
  // assigned interval. Where the old scheduled interval was not saved,
  // use the actual gap to the next event as a documented approximation.
  gap(a, b) {
    const days = Number(b.day) - Number(a.day);
    if (days < 0) throw new Error('Migaku review day runs backwards for card ' + a.cardId);
    return days > 0 ? days : -Math.max(1, Math.round((b._time-a._time)/1000));
  },
  prepare(cards, sourceReviews, anchor = this.anchor()) {
    const audit = {version:'2.8.1', sourceEpoch:'2020-01-01', sourceDayReference:'calendar dates; UTC/local review date validation ±1 day',
      ratingMap:{0:2,1:1,2:3}, timestampFallbacks:0, timestampCollisions:0,
      estimatedHistoricalIntervals:0, neutralFactors:0, incompleteHistoryCards:0, latestDayMismatchCards:0,
      nonpositiveCurrentIntervals:0, elapsedIntervalMismatches:0, dueOrOverdue:0, reviewed:0, newCards:0, suspended:0,
      sourceReviews:0, convertedReviews:0, warnings:[]};
    const ids = new Set(cards.map(c => String(c.id)));
    if (ids.size !== cards.length) throw new Error('Duplicate Migaku card ID in export.');
    const reviews = sourceReviews.filter(r => !r.del && ids.has(String(r.cardId)));
    const byCard = new Map(), rawIds = new Set();
    for (const raw of reviews) {
      if (raw.id == null || rawIds.has(String(raw.id))) throw new Error('Missing or duplicate source review ID; export stopped.');
      rawIds.add(String(raw.id));
      const type = this.count(raw.type, 'review.type');
      if (type > 2) throw new Error('Unsupported Migaku review rating '+type+'; export stopped rather than guessing.');
      const r = {...raw, type, _time:this.eventTime(raw,anchor,audit)};
      if (!byCard.has(String(r.cardId))) byCard.set(String(r.cardId),[]);
      byCard.get(String(r.cardId)).push(r);
    }
    // Stable ordering, including equal timestamps; don't silently drop events.
    const sorted = [...byCard.values()].flat().sort((a,b)=>a._time-b._time || String(a.id).localeCompare(String(b.id)));
    const reserved = new Set(sorted.map(r=>r._time));
    const used = new Set();
    for (const r of sorted) {
      let id = r._time;
      if (used.has(id)) { audit.timestampCollisions++; do { id++; } while (reserved.has(id)||used.has(id)); }
      if (id-r._time>=1000) throw new Error('Too many reviews share a timestamp; export stopped.');
      used.add(id); r._ankiId=id;
    }
    const states = new Map(), logs = [];
    let newPosition=0;
    for (const c of [...cards].sort((a,b)=>Number(a.id)-Number(b.id))) {
      const cid=String(c.id), events=(byCard.get(cid)||[]).sort((a,b)=>a._ankiId-b._ankiId);
      const reps = this.count(c.reviewCount??0,'card.reviewCount'), passes=this.count(c.passCount??0,'card.passCount'), fails=this.count(c.failCount??0,'card.failCount');
      const reviewed = events.length>0 || reps>0 || passes>0 || fails>0 || Number(c.interval)>0 || Number(c.lastReview)>0;
      const suspended=Number(c.suspended)===1 || c.suspended===true;
      if (suspended) audit.suspended++;
      let due=++newPosition, ivl=0, type=0, queue=0, latest=null;
      if (reviewed) {
        --newPosition; type=queue=2; audit.reviewed++;
        const sourceDue=this.day(c.due,'card.due');
        const sourceLast=Number(c.lastReview)>0?this.day(c.lastReview,'card.lastReview'):null;
        due=sourceDue-anchor.day;
        latest=events.at(-1)||null;
        if (latest && sourceLast!==null && Number(latest.day)!==sourceLast) audit.latestDayMismatchCards++;
        const last=sourceLast??(latest?Number(latest.day):null);
        if(last!==null && sourceDue-last>0) ivl=sourceDue-last;
        else {
          const raw=Number(c.interval);
          ivl=Number.isFinite(raw)&&raw>0&&raw<=36500?Math.max(1,Math.round(raw)):1;
          audit.nonpositiveCurrentIntervals++;
        }
        if(!suspended && due<=0) audit.dueOrOverdue++;
        if (!events.length || events[0].type!==0 || events.length<Math.max(reps,passes+fails) || (latest&&sourceLast!==null&&Number(latest.day)!==sourceLast)) audit.incompleteHistoryCards++;
      } else audit.newCards++;
      let previous=0, previousKind=0, lapseCount=0;
      for (let i=0;i<events.length;i++) {
        const r=events[i], next=events[i+1];
        if (i && Number(r.interval)!==Number(r.day)-Number(events[i-1].day)) audit.elapsedIntervalMismatches++;
        const rating=[2,1,3][r.type]; // inherited initial-learning mapping; binary fail/pass preserved
        const kind = i===0 ? (r.type===0?0:1) : previous<0 ? (previousKind===0?0:2) : 1;
        if (kind===1 && rating===1) lapseCount++;
        const current=next?this.gap(r,next):ivl;
        if(next) audit.estimatedHistoricalIntervals++;
        const duration=Number(r.duration);
        if (!Number.isFinite(duration)||duration<0) throw new Error('Invalid review duration for '+r.id);
        logs.push([r._ankiId, c.id, -1, rating, current, previous, this.easeFactor(r.factor,audit), Math.min(2147483647,Math.round(duration*1000)), kind]);
        previous=current; previousKind=kind;
      }
      const data=latest && (!Number(c.lastReview)||Number(latest.day)===Number(c.lastReview)) ? JSON.stringify({lrt:Math.floor(latest._time/1000)}):'';
      states.set(cid,{type,queue:suspended?-1:queue,due,ivl,factor:this.easeFactor(c.factor,audit),
        reps:Math.max(reps,passes+fails,events.length),lapses:lapseCount,data});
    }
    audit.sourceReviews=reviews.length; audit.convertedReviews=logs.length;
    if (audit.sourceReviews!==audit.convertedReviews) throw new Error('SRS migration lost a review record.');
    if(audit.incompleteHistoryCards) audit.warnings.push(audit.incompleteHistoryCards+' card(s) have potentially incomplete or inconsistent source history');
    if(audit.timestampFallbacks) audit.warnings.push(audit.timestampFallbacks+' review timestamp(s) used modification-time fallback');
    if(audit.nonpositiveCurrentIntervals) audit.warnings.push(audit.nonpositiveCurrentIntervals+' card(s) required a minimum/fallback interval');
    if(audit.timestampCollisions) audit.warnings.push(audit.timestampCollisions+' timestamp collision(s) separated by milliseconds');
    if(audit.elapsedIntervalMismatches) audit.warnings.push(audit.elapsedIntervalMismatches+' review interval(s) differ from observed day gaps');
    // Preserve all source scheduling columns, including unrecognized FSRS data,
    // in the original APKG for future diagnosis. No credentials or media blobs.
    const rawCards=cards.map(c=>Object.fromEntries(Object.entries(c).filter(([k])=>!k.startsWith('_')&&!['primaryField','secondaryField','fields','words'].includes(k))));
    return {anchor,states,logs:logs.sort((a,b)=>a[0]-b[0]),audit,rawCards,rawReviews:reviews};
  },
  attachReport(zip, plan) {
    zip.file('migaku-srs.json', JSON.stringify({format:'migaku-srs-audit-v1', anchor:plan.anchor, audit:plan.audit,
      sourceCards:plan.rawCards, sourceReviews:plan.rawReviews, sourceSchema:plan.sourceSchema||[],
      limitations:['Historical scheduled intervals approximated from observed review gaps; initial rating uses legacy mapping.', 'No attempt to manufacture FSRS or RWKV memory states.']}));
  },
  verify(db, plan) {
    const query=sql=>db.exec(sql)[0]?.values?.[0]?.[0];
    if(query('SELECT count(*) FROM cards')!==plan.states.size || query('SELECT count(*) FROM revlog')!==plan.logs.length || query('SELECT count(*) FROM notes')!==plan.states.size || query('SELECT count(*) FROM revlog r LEFT JOIN cards c ON r.cid=c.id WHERE c.id IS NULL')!==0 || query('SELECT count(*) FROM cards WHERE (type=2 AND ivl<1) OR (type=0 AND ivl<>0)')!==0 || query('PRAGMA quick_check')!=='ok') throw new Error('Exported SRS database did not pass integrity checks.');
  },
};

const AnkiBuilder = {
  createEmptyAnkiDb(SQL) {
    var db = new SQL.Database();
    db.run(`
      CREATE TABLE cards (id integer primary key, nid integer not null, did integer not null, ord integer not null, mod integer not null, usn integer not null, type integer not null, queue integer not null, due integer not null, ivl integer not null, factor integer not null, reps integer not null, lapses integer not null, left integer not null, odue integer not null, odid integer not null, flags integer not null, data text not null) STRICT;
      CREATE TABLE col (id integer primary key, crt integer not null, mod integer not null, scm integer not null, ver integer not null, dty integer not null, usn integer not null, ls integer not null, conf text not null, models text not null, decks text not null, dconf text not null, tags text not null) STRICT;
      CREATE TABLE graves (usn integer not null, oid integer not null, type integer not null) STRICT;
      CREATE TABLE notes (id integer primary key, guid text not null, mid integer not null, mod integer not null, usn integer not null, tags text not null, flds text not null, sfld integer not null, csum integer not null, flags integer not null, data text not null);
      CREATE TABLE revlog (id integer primary key, cid integer not null, usn integer not null, ease integer not null, ivl integer not null, lastIvl integer not null, factor integer not null, time integer not null, type integer not null) STRICT;
      CREATE INDEX ix_cards_nid on cards (nid);
      CREATE INDEX ix_cards_sched on cards (did, queue, due);
      CREATE INDEX ix_cards_usn on cards (usn);
      CREATE INDEX ix_notes_csum on notes (csum);
      CREATE INDEX ix_notes_usn on notes (usn);
      CREATE INDEX ix_revlog_cid on revlog (cid);
      CREATE INDEX ix_revlog_usn on revlog (usn);
    `);
    return db;
  },

  normalizeDeckName(name) {
    const value = String(name ?? "").trim();
    if (!value) return "Default";
    const parts = value.split("::").map(part => part.trim());
    if (parts.some(part => !part || /[\x00-\x1f\x7f]/.test(part))) {
      throw new Error("Enter a valid Anki deck name (use Parent::Child for subdecks).");
    }
    if (parts[0].toLowerCase() === "default") parts[0] = "Default";
    return parts.join("::");
  },

  insertCollectionMetadata(db, usedCardTypes, mappings, useTemplates, destinationName = "Default", anchor = SrsMigration.anchor()) {
    if (!usedCardTypes.length) throw new Error('No cards selected.');
    const mapping = new Map(usedCardTypes.map(ct => [ct.id, OFFICIAL_MIGAKU_MODEL_ID]));
    const targetName = AnkiBuilder.normalizeDeckName(destinationName);

    const decks = {
      1: {
        name: "Default",
        extendRev: 10,
        usn: -1,
        collapsed: false,
        browserCollapsed: false,
        newToday: [0, 0],
        revToday: [0, 0],
        lrnToday: [0, 0],
        timeToday: [0, 0],
        dyn: 0,
        extendNew: 10,
        conf: 1,
        id: 1,
        mod: Date.now(),
        desc: "",
      },
    };

    // Keep Anki's required Default deck, and create the selected deck and
    // its parents. Anki merges normal decks by name when importing APKGs.
    let targetDeckId = 1;
    const parts = targetName.split("::");
    for (let i = 0; i < parts.length; i++) {
      const name = parts.slice(0, i + 1).join("::");
      if (name === "Default") continue;
      // Deterministic positive, JS-safe ID, distinct from the Default ID.
      let hash = 2166136261;
      for (const ch of name.toLowerCase()) {
        hash = Math.imul(hash ^ ch.codePointAt(0), 16777619) >>> 0;
      }
      let id = 1700000000000 + hash;
      while (decks[id] && decks[id].name !== name) id++;
      decks[id] = { ...decks[1], name, id };
      targetDeckId = id;
    }
    const conf = { curDeck: targetDeckId, curModel: String(OFFICIAL_MIGAKU_MODEL_ID), schedVer: 2, rollover: 0, creationOffset: anchor.offset };

    const dconf = {
      1: {
        autoplay: false,
        id: 1,
        lapse: {
          delays: [10],
          leechAction: 0,
          leechFails: 8,
          minInt: 1,
          mult: 0,
        },
        maxTaken: 60,
        mod: 0,
        name: "Default",
        new: {
          bury: true,
          delays: [1, 10],
          initialFactor: 2500,
          ints: [1, 4, 7],
          order: 1,
          perDay: 20,
          separate: true,
        },
        replayq: true,
        rev: {
          bury: true,
          ease4: 1.3,
          fuzz: 0.05,
          ivlFct: 1,
          maxIvl: 36500,
          minSpace: 1,
          perDay: 100,
        },
        timer: 0,
        usn: -1,
      },
    };

    db.run("INSERT INTO col VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)", [
      1,
      anchor.crt,
      Date.now(),
      Date.now(),
      11,
      0,
      0,
      Date.now(),
      JSON.stringify(conf),
      OFFICIAL_MIGAKU_MODELS_JSON,
      JSON.stringify(decks),
      JSON.stringify(dconf),
      "{}",
    ]);

    return { modelMap: mapping, targetDeckId };
  },

  fillRevlogTable(db, plan) {
    db.run('BEGIN TRANSACTION;');
    let stmt;
    try {
      stmt=db.prepare('INSERT INTO revlog VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
      for (const row of plan.logs) stmt.run(row);
      db.run('COMMIT;');
    } catch (e) { db.run('ROLLBACK;'); throw e; }
    finally { stmt?.free(); }
  },
};

// field mapping config UI
// media download and caching
// Bounded concurrency: no unbounded Promise.all on mobile.
const ExportPerformance = {
  profile(opts) { return Object.hasOwn(CONFIG.PERFORMANCE, opts.performanceMode) ? CONFIG.PERFORMANCE[opts.performanceMode] : CONFIG.PERFORMANCE.turbo; },
  async batches(items, size, fn) {
    for (let i = 0; i < items.length; i += size) {
      await fn(items.slice(i, i + size));
    }
  },
  limiter(max) {
    let active = 0;
    const waiting = [];
    return async (fn) => {
      if (active >= max) await new Promise(resolve => waiting.push(resolve));
      else active++;
      try { return await fn(); }
      finally {
        if (waiting.length) waiting.shift()(); // transfer slot
        else active--;
      }
    };
  },
  controller(profile) {
    return {
      limit: profile.start, max: profile.max, good: 0, cooldown: 0, stopped: false, latency: 0, baseline: 0,
      success(ms) {
        this.latency = this.latency ? this.latency * .85 + ms * .15 : ms;
        this.baseline = this.baseline ? Math.min(this.baseline * 1.01, this.latency) : this.latency;
        if (Date.now() < this.cooldown) return;
        if (++this.good >= Math.max(4, this.limit * 2)) {
          this.good = 0;
          // Back off if individual request latency has risen sharply under load.
          if (this.latency > Math.max(350, this.baseline * 2.5)) this.limit = Math.max(1, Math.floor(this.limit * .8));
          else this.limit = Math.min(this.max, this.limit + 2);
        }
      },
      backoff(ms, severe = false) {
        this.good = 0;
        this.limit = Math.max(1, severe ? Math.floor(this.limit / 2) : this.limit - 1);
        this.cooldown = Math.max(this.cooldown, Date.now() + ms);
        if (ms > 30000) this.stopped = true; // respect long Retry-After; retry next export
      },
      async ready() {
        while (!this.stopped && Date.now() < this.cooldown) await Utils.sleep(this.cooldown - Date.now());
        return !this.stopped;
      },
      async run(items, fn) {
        let next = 0;
        const running = new Set();
        let failure;
        while (next < items.length || running.size) {
          while (!failure && next < items.length && running.size < this.limit) {
            const item = items[next++];
            const p = Promise.resolve().then(() => fn(item)).catch(e => { failure = e; }).finally(() => running.delete(p));
            running.add(p);
          }
          if (running.size) await Promise.race(running);
          else break;
        }
        if (failure) throw failure;
      }
    };
  },
  retryDelay(value, attempt) {
    if (value) {
      const n = Number(value);
      const ms = Number.isFinite(n) ? n * 1000 : Date.parse(value) - Date.now();
      if (Number.isFinite(ms) && ms > 0) return ms;
    }
    return 750 * 2 ** attempt + Math.floor(Math.random() * 250);
  },
};

const MediaHandler = {
  normalizeMediaPath(raw) {
    if (typeof raw !== 'string') return null;
    let path = raw.trim();
    if (path.startsWith('[sound:') && path.endsWith(']')) path = path.slice(7,-1).trim();
    if (path.startsWith('src=')) path = path.slice(4).replace(/^['"]|['"]$/g,'');
    // These are Migaku's media-reference wrappers, not downloadable URLs.
    for (const prefix of ['data:','r2://']) if (path.startsWith(prefix)) path = path.slice(prefix.length);
    path = path.replace(/^['"]|['"]$/g,'').trim().split('?')[0];
    return path || null;
  },

  extractMediaPaths(value) {
    if (typeof value !== 'string' || !value) return [];
    const paths = new Set();
    function collect(reference) {
      const normalized = MediaHandler.normalizeMediaPath(reference);
      if (normalized) paths.add(normalized);
    }
    const explicit = [
      {pattern:/\[sound:([^\]]+)\]/gi, index:1},
      {pattern:/src\s*=\s*["']([^"']+)["']/gi, index:1},
      {pattern:/\bdata:[^\s<>'"\]\)]+/gi, index:0}
    ];
    for (const {pattern,index} of explicit) {
      for (const match of value.matchAll(pattern)) collect(match[index]);
    }
    if (paths.size) return Array.from(paths);
    const looksLikeMedia = token => /^(?:data:|r2:\/\/|\/)/.test(token) || /\.(?:jpe?g|png|gif|webp|svg|mp3|m4a|ogg|wav|aac|opus)(?:\?|$)/i.test(token);
    for (const part of value.split('|')) {
      const candidate = part.trim();
      if (looksLikeMedia(candidate)) { collect(candidate); continue; }
      for (const item of candidate.split(/[\n\r\t,;]+/).map(x=>x.trim()).filter(Boolean)) {
        if (looksLikeMedia(item)) collect(item);
      }
    }
    return Array.from(paths);
  },

  async fetchRemoteMediaBlob(path, session, controller) {
    const base = "https://file-sync-worker-api.migaku.com/data/";
    const encodedPath = path.split('/').map(seg => {
      try { return encodeURIComponent(decodeURIComponent(seg)); }
      catch (_) { return encodeURIComponent(seg); }
    }).join('/');
    const url = base + encodedPath;
    let refreshed = false;
    for (let attempt = 0; attempt < 3; attempt++) {
      if (!(await controller.ready())) return null;
      const auth = await session.get();
      // A token refresh may have overlapped with another worker's rate limit.
      if (!(await controller.ready())) return null;
      const abort = new AbortController();
      const timer = setTimeout(() => abort.abort(), 25000);
      const start = performance.now();
      try {
        const resp = await fetch(url, {headers: {Authorization: 'Bearer ' + (auth?.token || '')}, cache: attempt ? 'no-store' : 'force-cache', signal: abort.signal});
        if (resp.status === 200) {
          const blob = await resp.blob();
          controller.success(performance.now() - start);
          return blob.size ? blob : null;
        }
        // Release response body, especially when rate limited.
        try { await resp.body?.cancel(); } catch (_) {}
        if (resp.status === 401 && !refreshed) {
          refreshed = true;
          await session.refresh(auth);
          continue;
        }
        if (resp.status === 429 || resp.status === 408 || resp.status >= 500) {
          controller.backoff(ExportPerformance.retryDelay(resp.headers.get('Retry-After'), attempt), resp.status === 429 || resp.status === 503);
          continue;
        }
        return null; // Permanent errors such as 404: don't hammer the server.
      } catch (_) {
        controller.backoff(ExportPerformance.retryDelay(null, attempt));
      } finally { clearTimeout(timer); }
    }
    return null;
  },

  authSession() {
    let value = null, pending = null, attempted = false;
    const load = () => {
      if (!pending) pending = FirebaseAuth.getAccessToken().catch(() => null).then(v => { value = v; attempted = true; return v; }).finally(() => { pending = null; });
      return pending;
    };
    return {
      get() { if (pending) return pending; return !attempted || (value && value.expiresAt <= Date.now()) ? load() : Promise.resolve(value); },
      refresh(previous) { if (pending) return pending; return value !== previous ? Promise.resolve(value) : load(); }
    };
  },

  openLocalMediaCacheDb() {
    return new Promise(resolve => {
      let request;
      let settled = false;
      function finish(db) {
        if (settled) { db?.close(); return; }
        settled = true;
        resolve(db);
      }
      try { request = indexedDB.open('umetMediaDb',1); }
      catch { finish(null); return; }
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(CONFIG.MEDIA_STORE_NAME))
          request.result.createObjectStore(CONFIG.MEDIA_STORE_NAME,{keyPath:'key'});
      };
      request.onsuccess = () => finish(request.result);
      request.onerror = request.onblocked = () => finish(null);
    });
  },

  // One transaction per batch, not one per lookup or per media file.
  readCacheBatch(db, entries) {
    if (!db || !entries.length) return Promise.resolve(new Map());
    return new Promise(resolve => {
      const found = new Map();
      try {
        const tx = db.transaction(CONFIG.MEDIA_STORE_NAME, 'readonly');
        const store = tx.objectStore(CONFIG.MEDIA_STORE_NAME);
        tx.oncomplete = () => resolve(found);
        tx.onabort = tx.onerror = () => resolve(found);
        for (const e of entries) {
          const req = store.get(e.cacheKey);
          req.onsuccess = () => { if (req.result?.blob?.size) found.set(e.cacheKey, req.result.blob); };
        }
      } catch (_) { resolve(found); }
    });
  },
  writeCacheBatch(db, entries) {
    if (!db || !entries.length) return Promise.resolve();
    return new Promise(resolve => {
      try {
        const tx = db.transaction(CONFIG.MEDIA_STORE_NAME, 'readwrite');
        tx.oncomplete = tx.onabort = tx.onerror = () => resolve();
        const store = tx.objectStore(CONFIG.MEDIA_STORE_NAME);
        for (const entry of entries) store.put(entry);
      } catch (_) { resolve(); }
    });
  },
  async describePath(path, settings) {
    const extension = '.' + path.split('.').pop();
    const digest = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(path));
    const name = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('') + (extension.length >= 7 ? '' : extension);
    const convert = !!(settings.convertMedia && settings.enableImageConversion && /\.(jpg|jpeg|png|webp|gif)$/i.test(path));
    // Old cache entries did not record quality or source size; don't reuse blindly.
    const cacheKey = JSON.stringify(['v2', name, settings.maxMediaSizeBytes || 0, convert ? [settings.imageMaxDimension || 1024, settings.imageQuality ?? .85] : 'raw']);
    return {path, name, cacheKey, convert};
  },

  async gatherMediaFiles(mediaDb, cardsByType, cardTypes, settings) {
    Utils.setStatus("Preparing media list...");
    const pathSet = new Set();

    for (const [typeKey, list] of cardsByType) {
      const ct = cardTypes.get(typeKey);
      for (const card of list) {
        for (const f of FieldMapper.sourceFields(card, ct)) {
          if (!f.name || !f.value.trim() || !((f.image && settings.includeImages) || (f.audio && settings.includeAudio))) continue;
          const paths = MediaHandler.extractMediaPaths(f.value);
          if (!paths.length) {
            const normalized = MediaHandler.normalizeMediaPath(f.value);
            if (normalized) pathSet.add(normalized);
          } else for (const path of paths) pathSet.add(path);
        }
      }
    }

    const queue = [...pathSet];
    const total = queue.length;
    if (!total) return new Map();
    const profile = ExportPerformance.profile(settings);
    // Share server backoff and token across every package in the same export.
    const control = settings._mediaControl ||= ExportPerformance.controller(profile);
    const imageSlot = ExportPerformance.limiter(profile.images);
    const session = settings._mediaSession ||= MediaHandler.authSession();
    const mediaMap = new Map();
    let done = 0, cacheHits = 0, failures = 0;
    Progress.show('Preparing media...', 0);
    const completed = () => {
      done++;
      Progress.tick(done / total * 100, `Media – ${done}/${total} · ${cacheHits} cached · ${control.limit} workers${failures ? ' · ' + failures + ' missing' : ''}`);
    };
    await ExportPerformance.batches(queue, 64, async paths => {
      const entries = await Promise.all(paths.map(path => MediaHandler.describePath(path, settings)));
      const cached = await MediaHandler.readCacheBatch(mediaDb, entries);
      const pending = [], writes = [];
      for (const entry of entries) {
        const blob = cached.get(entry.cacheKey);
        if (blob) {
          mediaMap.set(entry.path, {name: entry.name, blob});
          cacheHits++; completed();
        } else pending.push(entry);
      }
      await control.run(pending, async entry => {
        try {
          const blob = await MediaHandler.fetchRemoteMediaBlob(entry.path, session, control);
          if (!blob || (settings.maxMediaSizeBytes && blob.size > settings.maxMediaSizeBytes)) { failures++; return; }
          let outBlob = blob, cacheable = true;
          if (entry.convert) {
            try {
              const resized = await imageSlot(() => MediaProcessor.imageResizeToBlob(blob, settings.imageMaxDimension || 1024, settings.imageQuality ?? .85));
              if (resized) outBlob = resized;
              else cacheable = false;
            } catch (_) { cacheable = false; }
          }
          // Pass the same Blob reference directly to the ZIP stage. Cache failure is non-fatal.
          mediaMap.set(entry.path, {name: entry.name, blob: outBlob});
          if (cacheable) writes.push({key: entry.cacheKey, blob: outBlob});
        } finally { completed(); }
      });
      await MediaHandler.writeCacheBatch(mediaDb, writes);
    });
    Progress.set(100, `Media ready – ${done}/${total} · ${cacheHits} cached${failures ? ' · ' + failures + ' missing' : ''}`);
    return mediaMap;
  },
};

// Local incremental export bookkeeping. This is a delivery log, not an Anki sync database.
const ExportLedger = {
  key: 'umet_export_ledger_v1',
  read() {
    try { return JSON.parse(localStorage.getItem(this.key) || '{}') || {}; }
    catch (_) { return {}; }
  },
  tags(card, options) {
    const tags = String(options.customTags || '').split(/[\s,]+/u).filter(Boolean);
    if (options.autoTags) {
      const safe = value => String(value || '').trim().replace(/[\s,]+/gu, '_').replace(/:+/g, '_');
      tags.push('Migaku');
      if (card._sourceDeckName) tags.push('Migaku::Deck::' + safe(card._sourceDeckName));
      if (card._sourceDeckLang) tags.push('Migaku::Language::' + safe(card._sourceDeckLang));
      if (card._sourceCardType) tags.push('Migaku::Type::' + safe(card._sourceCardType));
      const created = Number(card.created);
      if (created > 1e9) {
        const date = new Date(created < 1e11 ? created * 1000 : created);
        if (!isNaN(date.getTime())) tags.push('Migaku::Mined::' + date.toISOString().slice(0,10));
      }
    }
    return [...new Set(tags.filter(t => t && !/[\x00-\x1f\x7f]/.test(t)))].sort();
  },
  async fingerprint(card, ct, opts) {
    const content = JSON.stringify([card.cardTypeId, ct?.name, ct?.config?.fields,
      card.primaryField, card.secondaryField, card.fields, card.words,
      opts.cardMode, opts.includeImages, opts.includeAudio, opts.convertMedia,
      opts.imageMaxDimension, opts.imageQuality, opts.audioSampleRate,
      opts.maxMediaSizeBytes, opts.enableImageConversion, opts.enableAudioConversion,
      this.tags(card, opts)]);
    const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content));
    return Array.from(new Uint8Array(hash), x => x.toString(16).padStart(2,'0')).join('');
  },
  entryKey(card, opts) {
    return JSON.stringify([AnkiBuilder.normalizeDeckName(opts.destinationDeckName), String(card.id)]);
  },
  async select(cards, types, opts) {
    const ledger = this.read(), selected = [];
    Progress.show('Checking export history...', 0);
    let checked = 0;
    await ExportPerformance.batches(cards, ExportPerformance.profile(opts).cards, async batch => {
      await Promise.all(batch.map(async card => {
        card._exportKey = this.entryKey(card, opts);
        card._exportFingerprint = await this.fingerprint(card, types.get(card.cardTypeId), opts);
      }));
      for (const card of batch) if (opts.incrementalMode !== 'changes' || ledger[card._exportKey] !== card._exportFingerprint) selected.push(card);
      checked += batch.length;
      Progress.tick(checked / Math.max(1, cards.length) * 100, `Checking export history – ${checked}/${cards.length}`);
    });
    return selected;
  },
  record(cards, missing) {
    try {
      const ledger = this.read();
      for (const card of cards) {
        if (missing.has(card.id)) delete ledger[card._exportKey];
        else ledger[card._exportKey] = card._exportFingerprint;
      }
      localStorage.setItem(this.key, JSON.stringify(ledger));
      return true;
    } catch (e) { console.warn('[MGK] Export ledger could not be saved', e); return false; }
  }
};

// Post-import migration receipts: never write to Migaku's live or synced database.
// A delivered file is not proof of an Anki import. Explicit user confirmation is required.
const MigrationCleanup = {
  key: 'umet_migration_receipts_v1',
  read() {
    try { const data = JSON.parse(localStorage.getItem(this.key) || '[]'); return Array.isArray(data) ? data : []; }
    catch (_) { return []; }
  },
  write(data) { localStorage.setItem(this.key, JSON.stringify(data)); },
  target(card, ct) {
    const f = FieldMapper.sourceFields(card, ct).filter(x => x.name === 'Target Word' && x.value.trim());
    const raw = f.map(x => x.value).join(' / ');
    // Only propose clearly identifiable single Japanese target words, not sentence tokens.
    // Keep original target/reading in the receipt for ambiguous homographs and manual cleanup.
    let word = raw.trim();
    if (f.length !== 1 || /[<>&{}\r\n]/u.test(word)) return {raw, word:''};
    const annotated = word.match(/^([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々〆ヶー]+)\[([ぁ-ゖァ-ヺー]+)(?:;[^\[\]]*)?\]$/u);
    if (annotated) word = annotated[1];
    if (!/^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々〆ヶー]+$/u.test(word)) word = '';
    return {raw, word};
  },
  record(name, cards, missing, types, options) {
    if (!options.migrationCleanup) return true;
    try {
      const rows = cards.map(c => ({id:String(c.id), deck:c._sourceDeckName || '',
        language:c._sourceDeckLang || '', ...this.target(c, types.get(c.cardTypeId)),
        missingMedia:missing.has(c.id)}));
      const all = this.read();
      all.push({id:Utils.createUUID(), name, date:new Date().toISOString(),
        destination:AnkiBuilder.normalizeDeckName(options.destinationDeckName), confirmed:false, rows});
      this.write(all); this.render(); return true;
    } catch (e) { console.warn('[MGK] Migration receipt could not be saved',e); return false; }
  },
  eligible(receipt) { return receipt.rows.filter(r => !r.missingMedia); },
  words(receipt) { return [...new Set(this.eligible(receipt).map(r=>r.word).filter(Boolean))].join('\n'); },
  csv(receipt) {
    const q = value => '"' + String(value ?? '').replace(/"/g,'""') + '"';
    return ['card_id,source_deck,language,original_target,suggested_word,missing_media',
      ...receipt.rows.map(r => [r.id,r.deck,r.language,r.raw,r.word,r.missingMedia].map(q).join(','))].join('\r\n');
  },
  render() {
    const panel = document.getElementById('mgkMigrationPanel');
    if (!panel) return;
    panel.replaceChildren();
    const all = this.read(); panel.hidden = !all.length;
    if (!all.length) return;
    const title = document.createElement('div'); title.textContent = 'Migration cleanup — saved export receipts'; title.style.fontWeight = 'bold'; panel.appendChild(title);
    const make = (parent, tag, text) => {const e=document.createElement(tag); e.textContent=text; parent.appendChild(e); return e;};
    const button = (parent,text,action) => {const b=make(parent,'button',text); b.type='button'; b.className='mgk-button mgk-secondary'; b.style.margin='6px 6px 0 0'; b.onclick=action; return b;};
    make(panel,'p','Import and verify the APKG in Anki first. The exporter cannot confirm import or change Migaku word statuses itself.');
    for (const receipt of all.slice().reverse()) {
      const item = document.createElement('details'); item.style.margin='10px 0'; panel.appendChild(item);
      const good=this.eligible(receipt), missing=receipt.rows.length-good.length, words=this.words(receipt);
      make(item,'summary',`${receipt.confirmed ? 'Confirmed' : 'Awaiting import'} · ${receipt.rows.length} cards · ${receipt.name} · ${receipt.date.slice(0,10)}`);
      make(item,'p',`Destination: ${receipt.destination}. ${missing} cards with missing media excluded from cleanup. ${good.filter(r=>!r.word).length} targets need manual review.`);
      button(item,'Save cleanup CSV',()=>ExportProcessor.downloadBlob(new Blob(['\ufeff',this.csv(receipt)],{type:'text/csv;charset=utf-8'}),'Migaku-cleanup-'+receipt.id+'.csv'));
      if (!receipt.confirmed) {
        button(item,'I verified the Anki import',()=>{
          if (!window.confirm('Confirm that you opened Anki and verified this package was successfully imported, including its media. This does not delete anything in Migaku.')) return;
          try {this.write(this.read().map(r=>r.id===receipt.id?{...r,confirmed:true}:r)); this.render();} catch(e) {alert('Could not save confirmation: '+e.message);}
        });
      } else {
        make(item,'p','Use Migaku’s native Delete and Mark As… on the matching source cards, or add reviewed words in bulk via Word Browser. Check readings/homographs before marking known. Never delete cards with missing media.');
        if (words) {
          const box=document.createElement('textarea'); box.value=words; box.readOnly=true; box.rows=4; box.className='mgk-input'; box.style.width='100%'; item.appendChild(box);
          button(item,'Copy suggested known words',async()=>{try {await navigator.clipboard.writeText(words); Utils.setStatus('Known-word suggestions copied. Check them before importing into Migaku.');} catch (_) {box.focus(); box.select(); Utils.setStatus('Select and copy the word list manually.');}});
        }
        make(item,'p','Cleanup is manual. Keep the original cards until you are satisfied with the Anki import.');
      }
      button(item,'Remove receipt',()=>{if(window.confirm('Remove this local cleanup receipt? No cards will be deleted.')) {try {this.write(this.read().filter(r=>r.id!==receipt.id)); this.render();}catch(e){alert(e.message);}}});
    }
  }
};

// A fresh tap is necessary for Web Share after asynchronous package creation.
const PackageDelivery = {
  async deliver(blob, name, options) {
    if (options.deliveryMode !== 'share') {
      ExportProcessor.downloadBlob(blob, name);
      return true;
    }
    const panel = document.getElementById('mgkDeliveryPanel');
    if (!panel) { ExportProcessor.downloadBlob(blob, name); return true; }
    const file = new File([blob], name, {type:'application/octet-stream'});
    let supported = false;
    try { supported = typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && navigator.canShare({files:[file]}); } catch (_) {}
    panel.hidden = false;
    panel.replaceChildren();
    const info = document.createElement('div');
    info.textContent = supported ? 'Package ready: ' + name + '. Choose Anki if available in Android sharing.' : 'File sharing is not supported here. Download the APKG and open it in Anki.';
    panel.appendChild(info);
    return new Promise(resolve => {
      const makeButton = (text, action) => {
        const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'mgk-button mgk-secondary'; btn.textContent = text;
        btn.style.margin = '6px 6px 0 0'; btn.addEventListener('click', action); panel.appendChild(btn); return btn;
      };
      let sharing = false;
      const finish = ok => { panel.hidden = true; panel.replaceChildren(); resolve(ok); };
      if (supported) makeButton('Share / Open in Anki', async () => {
        if (sharing) return;
        sharing = true;
        try { await navigator.share({files:[file]}); finish(true); }
        catch (e) { info.textContent = e.name === 'AbortError' ? 'Sharing cancelled. Try again, download, or cancel export.' : 'Sharing failed. Download the APKG instead.'; }
        finally { sharing = false; }
      });
      makeButton('Download APKG', () => { if (!sharing) { ExportProcessor.downloadBlob(blob, name); finish(true); } });
      makeButton('Cancel package', () => { if (!sharing) finish(false); });
      panel.scrollIntoView({block:'nearest'});
    });
  }
};

// export logic
// Optional, entirely local frequency ordering. No network or changes to Migaku.
const FrequencyOrder = {
  key:'umet_frequency_list_v1', maxBytes:8*1024*1024, maxEntries:1000000,
  maxZipBytes:32*1024*1024, maxExpandedBytes:128*1024*1024,
  list:null, enabled:false, loadPromise:null, saveQueue:Promise.resolve(), busy:false,
  normalize(value) {
    return String(value??'').normalize('NFKC').trim().toLowerCase();
  },
  parse(text) {
    if(typeof text!=='string'||new TextEncoder().encode(text).length>this.maxBytes)throw Error('Use a UTF-8 frequency list up to 8 MB.');
    const lines=text.replace(/^\uFEFF/,'').split(/\r\n|\n|\r/).map(x=>x.trim()).filter(Boolean);
    if(!lines.length)throw Error('The frequency list is empty.');
    const header=lines[0].match(/^word([,\t])(rank|count|frequency)$/i);
    const ranks=new Map(), descending=header&&header[2].toLowerCase()!=='rank';
    for(let i=header?1:0;i<lines.length;i++){
      let word=lines[i], rank=i+1;
      if(header){
        const split=word.lastIndexOf(header[1]);
        if(split<1)throw Error('Invalid word/rank or word/count on line '+(i+1)+'.');
        const value=word.slice(split+1).trim();
        word=word.slice(0,split).trim();
        if(word.startsWith('"')&&word.endsWith('"'))word=word.slice(1,-1).replace(/""/g,'"');
        if(!/^\d+(?:\.\d+)?$/.test(value)||!Number.isFinite(Number(value))||Number(value)<=0||(!descending&&!Number.isSafeInteger(Number(value))))throw Error('Invalid positive rank/count on line '+(i+1)+'.');
        rank=descending?-Number(value):Number(value);
      }else if(/[,\t]/.test(word))throw Error('For CSV/TSV, add a word,rank or word,count header (or use one word per line).');
      word=this.normalize(word);
      if(!word||word.length>200||/[\x00-\x1f]/.test(word))throw Error('Invalid word on line '+(i+1)+'.');
      if(!ranks.has(word)||rank<ranks.get(word))ranks.set(word,rank);
      if(ranks.size>this.maxEntries)throw Error('Use a list of at most 1,000,000 distinct words.');
    }
    if(!ranks.size)throw Error('No words found in the frequency list.');
    return ranks;
  },
  // JSZip 3.10.1 is already bundled with UME. Only read JSON metadata
  // banks, never extract files, execute scripts, or fetch dictionary URLs.
  async readZipJSON(entry, budget, limit) {
    if(!entry||entry.dir)throw Error('Missing frequency dictionary metadata.');
    const declared=entry._data?.uncompressedSize;
    if(!Number.isSafeInteger(declared)||declared<0||declared>limit||declared>budget.left)throw Error('ZIP metadata exceeds the safe expanded-size limit.');
    const decoder=new TextDecoder('utf-8',{fatal:true});
    const chunks=[];let size=0;
    await new Promise((resolve,reject)=>{
      const stream=entry.internalStream('uint8array');
      let failed=false;
      const fail=error=>{if(failed)return;failed=true;stream.pause();reject(error);};
      stream.on('data',data=>{
        if(failed)return;
        size+=data.byteLength;budget.left-=data.byteLength;
        if(size>limit||budget.left<0||size>declared){fail(Error('ZIP metadata exceeds the safe expanded-size limit.'));return;}
        try{chunks.push(decoder.decode(data,{stream:true}));}catch(e){fail(e);}
      }).on('error',fail).on('end',()=>{
        if(failed)return;
        try{if(size!==declared)throw Error('Invalid ZIP entry length.');chunks.push(decoder.decode());resolve();}catch(e){fail(e);}
      });
      stream.resume();
    });
    return JSON.parse(chunks.join(''));
  },
  async parseZip(bytes, onProgress=()=>{}){
    if(bytes.byteLength>this.maxZipBytes)throw Error('Use a Yomitan ZIP up to 32 MB.');
    const zip=await JSZip.loadAsync(bytes);
    const files=Object.values(zip.files);
    if(files.length>2048)throw Error('Too many files in this ZIP.');
    const budget={left:this.maxExpandedBytes};
    const index=await this.readZipJSON(zip.file('index.json'),budget,256*1024);
    if(!index||typeof index.title!=='string'||![1,2,3].includes(index.format??index.version))throw Error('Unsupported Yomitan dictionary index.');
    const mode=index.frequencyMode??'rank-based';
    if(!['rank-based','occurrence-based','frequency-based'].includes(mode))throw Error('Unsupported frequency mode: '+String(mode).slice(0,80));
    const descending=mode!=='rank-based';
    const banks=files.filter(x=>!x.dir&&/^term_meta_bank_\d+\.json$/.test(x.name)).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
    if(!banks.length)throw Error('This ZIP has no Yomitan term frequency banks. Choose a frequency dictionary, not a definition dictionary or dictionary collection.');
    if(banks.length>128)throw Error('Too many frequency banks.');
    const ranks=new Map();let records=0,skipped=0;
    for(let i=0;i<banks.length;i++){
      onProgress('Reading frequency bank '+(i+1)+' of '+banks.length+'…');
      const rows=await this.readZipJSON(banks[i],budget,this.maxExpandedBytes);
      if(!Array.isArray(rows))throw Error('Invalid Yomitan frequency bank.');
      records+=rows.length;if(records>2000000)throw Error('Use a dictionary with at most 2,000,000 metadata records.');
      for(const row of rows){
        if(!Array.isArray(row)||row[1]!=='freq')continue;
        if(typeof row[0]!=='string'){skipped++;continue;}
        const word=this.normalize(row[0]);
        let value=row[2];
        if(value&&typeof value==='object'&&Object.hasOwn(value,'frequency'))value=value.frequency;
        if(value&&typeof value==='object')value=value.value;
        // Never sort by displayValue (it may contain kana flags, counts or labels).
        if(typeof value==='string'&&/^\d+(?:\.\d+)?$/.test(value.trim()))value=Number(value);
        if(!word||word.length>200||/[\x00-\x1f]/.test(word)||typeof value!=='number'||!Number.isFinite(value)||value<0||(!descending&&!Number.isSafeInteger(value))){skipped++;continue;}
        const rank=descending?-value:value;
        if(!ranks.has(word)||rank<ranks.get(word))ranks.set(word,rank);
        if(ranks.size>this.maxEntries)throw Error('Use a dictionary with at most 1,000,000 distinct words.');
      }
      // Give slower mobile browsers a chance to paint between banks.
      await new Promise(resolve=>setTimeout(resolve,0));
    }
    if(!ranks.size)throw Error('No usable numeric term frequencies found in this ZIP.');
    return {name:index.title.slice(0,160),ranks,records,skipped};
  },
  async openStore(){
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('umet-frequency-v2',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('lists');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(Error('Frequency storage is blocked.'));
    });
  },
  async store(write=false, value){
    const db=await this.openStore();
    try{return await new Promise((resolve,reject)=>{
      const tx=db.transaction('lists',write?'readwrite':'readonly');
      const store=tx.objectStore('lists');
      const request=write?store.put(value,'active'):store.get('active');
      tx.oncomplete=()=>resolve(request.result);
      tx.onerror=tx.onabort=()=>reject(tx.error||request.error||Error('Frequency storage failed.'));
    });}finally{db.close();}
  },
  load(){
    if(!this.loadPromise)this.loadPromise=(async()=>{
      let saved;
      try{saved=await this.store();}catch{}
      if(saved!==undefined){
        if(saved?.list?.ranks instanceof Map&&saved.list.ranks.size<=this.maxEntries){this.list=saved.list;this.enabled=Boolean(saved.enabled);}
        return;
      }
      // Restore existing Beta 5 plain-text lists, without changing their order.
      try{
        const legacy=JSON.parse(localStorage.getItem(this.key)||'null');
        if(legacy){this.list={name:String(legacy.name||'Frequency list'),ranks:this.parse(legacy.text)};this.enabled=Boolean(legacy.enabled);}
      }catch{}
    })();
    return this.loadPromise;
  },
  save(){
    const snapshot={list:this.list,enabled:this.enabled};
    const task=this.saveQueue.then(async()=>{
      try{await this.store(true,snapshot);try{localStorage.removeItem(this.key);}catch{}return true;}
      catch{return false;}
    });
    this.saveQueue=task;return task;
  },
  async current(){
    await this.load();
    if(this.busy)throw Error('Wait for the frequency dictionary import to finish.');
    return this.enabled&&this.list?this.list.ranks:null;
  },
  rank(ranks,word){return ranks.get(this.normalize(word))??Infinity;},
  target(card,ct){
    const fields=FieldMapper.sourceFields(card,ct).filter(f=>f.name==='Target Word'&&f.value.trim());
    if(fields.length!==1)return '';
    let word=fields[0].value.trim();
    const annotated=word.match(/^([\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々〆ヶー]+)\[([ぁ-ゖァ-ヺー]+)(?:;[^\[\]]*)?\]$/u);
    if(annotated)word=annotated[1];
    if(/[<>&{}\r\n]/u.test(word))return '';
    return word;
  },
  apply(plan,cards,types,ranks){
    if(!ranks)return;
    const entries=cards.filter(c=>plan.states.get(String(c.id))?.type===0).map(c=>({
      state:plan.states.get(String(c.id)),rank:this.rank(ranks,this.target(c,types.get(c.cardTypeId)))
    }));
    entries.sort((a,b)=>(a.rank<b.rank?-1:a.rank>b.rank?1:0)||a.state.due-b.state.due);
    entries.forEach((entry,i)=>{entry.state.due=i+1;});
    plan.audit.frequencyOrder={newCards:entries.length,matched:entries.filter(e=>Number.isFinite(e.rank)).length,unmatched:entries.filter(e=>!Number.isFinite(e.rank)).length};
  },
  markup(prefix){
    return '<section class="mgk-section mgk-frequency"><h4><span class="mgk-section-icon" aria-hidden="true">⇅</span> Frequency order</h4>'+
      '<label class="mgk-checkrow"><input type="checkbox" id="'+prefix+'Enabled"><span>Most common words first</span></label>'+
      '<label class="mgk-small" for="'+prefix+'File">Upload frequency dictionary (ZIP, TXT, CSV or TSV)</label>'+
      '<input class="mgk-input" id="'+prefix+'File" type="file" accept=".zip,.txt,.csv,.tsv,application/zip,application/x-zip-compressed,text/plain,text/csv,text/tab-separated-values">'+
      '<div class="mgk-help" id="'+prefix+'Status" role="status"></div><button class="mgk-text-button" type="button" id="'+prefix+'Remove">Remove list</button>'+
      '<div class="mgk-help">Upload a Yomitan frequency ZIP directly (up to 32 MB), or TXT (most common first) / CSV / TSV with word,rank or word,count. Choose a dictionary for your export language; unmatched words go last. One shared local list for Decks and Wordlists.</div>'+
      '<div class="mgk-help mgk-frequency-links">Find frequency dictionaries: <a href="https://github.com/Kuuuube/yomitan-dictionaries" target="_blank" rel="noopener noreferrer">JPDB / Japanese ↗</a> · <a href="https://jiten.moe/frequency-dictionaries" target="_blank" rel="noopener noreferrer">Jiten ↗</a> · <a href="https://github.com/MarvNC/yomitan-dictionaries" target="_blank" rel="noopener noreferrer">Mandarin / other languages ↗</a> · <a href="https://github.com/StefanVukovic99/leipzig-to-yomitan" target="_blank" rel="noopener noreferrer">Spanish &amp; multilingual ↗</a></div>'+
      (prefix==='mgkDeckFreq'?'<div class="mgk-help">New cards only; review schedules stay unchanged. In Anki, keep Sequential insertion and set New card gather order to Ascending position, and New card sort order to Order gathered. Existing Anki cards are not globally reordered.</div>':'')+'</section>';
  },
  refresh(message=''){
    for(const prefix of ['mgkDeckFreq','mgkWordFreq']){
      const box=document.getElementById(prefix+'Enabled');
      if(!box)continue;
      box.checked=this.enabled;box.disabled=this.busy||!this.list;
      document.getElementById(prefix+'File').disabled=this.busy;
      document.getElementById(prefix+'Remove').hidden=!this.list;
      document.getElementById(prefix+'Remove').disabled=this.busy;
      document.getElementById(prefix+'Status').textContent=message||(this.list?this.list.name+' · '+this.list.ranks.size.toLocaleString()+' ranked words'+(this.list.skipped?' · '+this.list.skipped.toLocaleString()+' invalid entries skipped':''):'No frequency list selected.');
    }
  },
  bind(){
    for(const prefix of ['mgkDeckFreq','mgkWordFreq']){
      const box=document.getElementById(prefix+'Enabled'), file=document.getElementById(prefix+'File');
      if(!box||box.dataset.bound)continue;
      box.dataset.bound='true';file.disabled=true;box.disabled=true;
      box.addEventListener('change',async()=>{this.enabled=box.checked&&!!this.list;this.refresh();if(!await this.save())this.refresh('Settings could not be saved; this session only.');});
      file.addEventListener('change',async()=>{
        const chosen=file.files?.[0];file.value='';if(!chosen||this.busy)return;
        this.busy=true;this.refresh('Reading dictionary…');
        try{
          const isZip=/\.zip$/i.test(chosen.name);
          if(chosen.size>(isZip?this.maxZipBytes:this.maxBytes))throw Error(isZip?'Use a Yomitan ZIP up to 32 MB.':'Use a UTF-8 frequency list up to 8 MB.');
          const bytes=await chosen.arrayBuffer();
          const list=isZip?await this.parseZip(bytes,message=>this.refresh(message)):{name:chosen.name,ranks:this.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))};
          this.list=list;this.enabled=true;
          this.refresh('Saving '+list.ranks.size.toLocaleString()+' ranked words locally…');
          const saved=await this.save();this.busy=false;
          this.refresh(saved?'':list.name+' · '+list.ranks.size.toLocaleString()+' ranked words · Session only: browser storage unavailable.');
        }catch(e){this.busy=false;this.refresh((e.message||'Invalid frequency dictionary')+' Previous list unchanged.');}
      });
      document.getElementById(prefix+'Remove').addEventListener('click',async()=>{if(this.busy)return;this.list=null;this.enabled=false;this.refresh();if(!await this.save())this.refresh('Could not clear saved list; removed for this session.');});
    }
    void this.load().then(()=>this.refresh());
  }
};

const ExportProcessor = {
  async prepareMedia(cardsByType, cardTypes, options) {
    if (!options.includeMedia) return new Map();
    const db = await MediaHandler.openLocalMediaCacheDb().catch(() => null);
    try { return await MediaHandler.gatherMediaFiles(db, cardsByType, cardTypes, options); }
    finally { db?.close(); }
  },
  async fillNotesAndCards(
    ankiDb, mediaFiles, zip, cardsByType, cardTypes, modelMapping, settings, targetDeckId = 1, schedulePlan
  ) {
    const mediaReverseMap = new Map();
    let nextMediaIndex = 0;
    const missing = settings._missingMedia;
    function ensureMediaInZip(dirtyPath, cardId) {
      const path = MediaHandler.normalizeMediaPath(dirtyPath);
      const entry = path && mediaFiles?.get(path);
      if (!entry) { missing?.add(cardId); return null; }
      if (!mediaReverseMap.has(entry.name)) {
        const index = String(nextMediaIndex++);
        zip.file(index, entry.blob);
        mediaReverseMap.set(entry.name, index);
      }
      return entry.name;
    }
    const prepareCard = async (card, ct) => {
      const finalFieldValues = await FieldMapper.buildFieldValues(card, ct, settings, path => ensureMediaInZip(path, card.id));
      const html = document.createElement('div');
      html.innerHTML = finalFieldValues[0].replace(/<img\b[^>]*src=["']([^"']+)["'][^>]*>/gi, '$1');
      const sortField = (html.textContent || '').replace(/[\r\n]/g, '');
      const [shaBuf, guidHash] = await Promise.all([
        crypto.subtle.digest('SHA-1', new TextEncoder().encode(sortField)),
        crypto.subtle.digest('SHA-256', new TextEncoder().encode('migaku-memory-card-v1:' + String(card.id)))
      ]);
      const fieldsChecksum = parseInt(Array.from(new Uint8Array(shaBuf).slice(0, 4), b => b.toString(16).padStart(2, '0')).join(''), 16);
      const guid = 'mgk' + Array.from(new Uint8Array(guidHash).slice(0, 12), b => b.toString(16).padStart(2, '0')).join('');
      return {card, fieldsStr: finalFieldValues.join('\x1F'), sortField, fieldsChecksum, guid};
    };
    var totalCards = 0;
    for (const l of cardsByType.values()) totalCards += l.length;
    var processed = 0;

    if (totalCards > 0) Progress.show("Converting cards...", 0);
    else Progress.show("No cards to convert", 100);

    ankiDb.run("BEGIN TRANSACTION;");
    const noteSql = 'INSERT INTO notes VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
    const cardSql = 'INSERT INTO cards VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)';
    let noteStmt, cardStmt;
    try {
    noteStmt = ankiDb.prepare(noteSql);
    cardStmt = ankiDb.prepare(cardSql);
    for (const typeKey of cardsByType.keys()) {
      var modelId = modelMapping.get(typeKey);
      var list = cardsByType.get(typeKey);
      var ct = cardTypes.get(typeKey);

      await ExportPerformance.batches(list, ExportPerformance.profile(settings).cards, async batch => {
      const prepared = await Promise.all(batch.map(card => prepareCard(card, ct)));
      for (const {card, fieldsStr, sortField, fieldsChecksum, guid} of prepared) {
        const noteMod = Math.floor(Number(card.mod || 0) > 1e11 ? Number(card.mod) / 1000 : Number(card.mod || 0));
        noteStmt.run([
          card.id, guid, modelId, noteMod, -1, ' ' + ExportLedger.tags(card, settings).join(' ') + ' ', fieldsStr, sortField, fieldsChecksum, 0, ''
        ]);

        const state = schedulePlan.states.get(String(card.id));
        if (!state) throw new Error('Missing verified SRS state for card ' + card.id);

        cardStmt.run([
            card.id,
            card.id,
            targetDeckId,
            0,
            noteMod,
            -1,
            state.type,
            state.queue,
            state.due,
            state.ivl,
            state.factor,
            state.reps,
            state.lapses,
            0,
            0,
            0,
            0,
            state.data,
          ]
        );

        processed++;
        Progress.tick(
          (processed / Math.max(1, totalCards)) * 100,
          `Converting cards – ${processed}/${totalCards}`
        );
      }
      });
    }

    } finally { noteStmt?.free(); cardStmt?.free(); }
    ankiDb.run("COMMIT");

    var inverted = Array.from(mediaReverseMap.entries()).map(([sha, idx]) => [
      idx,
      sha,
    ]);
    zip.file("media", JSON.stringify(Object.fromEntries(inverted)));

    Progress.set(100, "Cards converted");
    mediaFiles?.clear();
  },

  async buildApkgsForSelection(SQL, db, selectedIds, decks, options, mappings) {
    if (!SQL || !SQL.Database) {
      throw new Error("SQL.js runtime not provided");
    }

    options = {...options, _missingMedia: new Set()};
    const byDeck = new Map();
    const cardTypes = DatabaseOps.readCardTypes(db);
    for (const id of selectedIds) {
      const deck = decks.find(d => !d.del && String(d.id) === String(id));
      if (!deck) throw new Error('A selected deck no longer exists. Refresh and select again.');
      const cards = DatabaseOps.listCardsForDeck(db, id).filter(x => !x.del).map(c => ({...c,
        _sourceDeckName: deck.name, _sourceDeckLang: deck.lang, _sourceCardType: cardTypes.get(c.cardTypeId)?.name}));
      byDeck.set(String(id), cards);
    }
    const originalCards = Array.from(byDeck.values()).flat();
    const originalTypes = [...new Set(originalCards.map(c => cardTypes.get(c.cardTypeId)))];
    if (originalTypes.some(ct => !ct)) throw new Error('Missing Migaku card type definition.');
    if (DeckProtection.checkForbiddenContent(originalTypes)) throw new Error(DeckProtection.getForbiddenMessage());
    for (const [id, cards] of byDeck) byDeck.set(id, await ExportLedger.select(cards, cardTypes, options));
    var allCards = Array.from(byDeck.values()).flat();
    const total = allCards.length;
    const skipped = originalCards.length - total;
    if (!total) return {count:0, skipped, missing:0, ledgerOK:true};
    const anchor = SrsMigration.anchor();
    const selectedCardIds = new Set(allCards.map(c => String(c.id)));
    // Do not filter by the aggregate reviewHistory table; it is not the event log.
    const reviewCache = DatabaseOps.listReviewHistory(db).filter(x=>!x.del&&selectedCardIds.has(String(x.cardId)));
    const mergedPlan = options.mergeSelected ? SrsMigration.prepare(allCards, reviewCache, anchor) : null;
    const individualPlans = new Map();
    if (!options.mergeSelected) {
      const byId = new Map();
      for (const r of reviewCache) { const k=String(r.cardId); if(!byId.has(k)) byId.set(k,[]); byId.get(k).push(r); }
      for (const [id,cards] of byDeck) if(cards.length) individualPlans.set(id,SrsMigration.prepare(cards,cards.flatMap(c=>byId.get(String(c.id))||[]),anchor));
    }
    const plans = mergedPlan?[mergedPlan]:[...individualPlans.values()];
    // Record schema names/definitions (not other decks' data) for new Migaku
    // scheduler revisions. Never guess what a proprietary FSRS state means.
    const sourceSchema = typeof db.exec==='function' ? DatabaseOps.readRequiredRows(db,
      "SELECT name, sql FROM sqlite_master WHERE type='table' AND (lower(name) IN ('card','review','reviewhistory') OR lower(name) LIKE '%fsrs%' OR lower(name) LIKE '%schedul%')") : [];
    for (const plan of plans) {
      plan.sourceSchema=sourceSchema;
      if(sourceSchema.some(t=>/fsrs|schedul/i.test(t.name)) || [plan.rawCards,plan.rawReviews].some(rows=>rows.some(row=>Object.keys(row).some(k=>/fsrs|stability|difficulty|memoryState|dueAt|nextReview/i.test(k))))) {
        plan.audit.warnings.push('Additional scheduler fields detected; proprietary memory state is not translated. Verify due dates against Migaku before deletion');
      }
    }
    const srsWarnings = plans.flatMap(p=>p.audit.warnings);
    let ledgerOK = true, migrationOK = true;
    const deliver = async (blob, name, cards) => {
      if (!(await PackageDelivery.deliver(blob, name, options))) throw new Error('Package cancelled; undelivered cards were not marked exported.');
      ledgerOK = ExportLedger.record(cards, options._missingMedia) && ledgerOK;
      migrationOK = MigrationCleanup.record(name, cards, options._missingMedia, cardTypes, options) && migrationOK;
    };
    // Plan the requested packages once. Both modes use the same validated
    // package writer, avoiding separate code paths for DB and ZIP creation.
    const deckLabel = id => decks.find(deck=>String(deck.id)===String(id))?.name || id;
    const jobs = options.mergeSelected
      ? [{name:'Merged - '+selectedIds.map(deckLabel).join(' + '),cards:allCards,plan:mergedPlan,index:1}]
      : selectedIds.map((id,index)=>({
        name:deckLabel(id),
        cards:byDeck.get(String(id)) || [],
        plan:individualPlans.get(String(id)),
        index:index+1
      }));
    try {
      for (const job of jobs) {
        if (!job.cards.length) continue;
        if (options.mergeSelected) Utils.setStatus('Building merged APKG: '+job.name);
        else Utils.setStatus('Exporting ('+job.index+'/'+selectedIds.length+') – '+job.name+' ...','#f59e0b');
        Progress.show(options.mergeSelected?'Preparing merged package...':'Preparing '+job.name,0);
        const blob = await this.createPackage(SQL,job.cards,cardTypes,options,mappings,anchor,job.plan);
        await deliver(blob,'Migaku - '+job.name+'.apkg',job.cards);
        if (options.mergeSelected) Utils.setStatus('Merged export complete','#10b981');
        else {
          Utils.setStatus('Exported ('+job.index+'/'+selectedIds.length+') – '+job.name,'#10b981');
          Progress.set(job.index/selectedIds.length*100,'Overall progress – '+job.index+'/'+selectedIds.length+' exported');
        }
      }
    } finally { Progress.hide(); }
    return {count:total, skipped, missing:options._missingMedia.size, ledgerOK, migrationOK, srsWarnings};
  },

  async createPackage(SQL,cards,cardTypes,options,mappings,anchor,plan) {
    const groups = new Map();
    for (const card of cards) {
      const list = groups.get(card.cardTypeId) ?? [];
      list.push(card);
      groups.set(card.cardTypeId,list);
    }
    const types = [...groups.keys()].map(id=>cardTypes.get(id));
    if (types.some(type=>!type)) throw new Error('Missing Migaku card type definition.');
    if (DeckProtection.checkForbiddenContent(types)) throw new Error(DeckProtection.getForbiddenMessage());
    if (!plan) throw new Error('Missing verified SRS migration plan.');
    FrequencyOrder.apply(plan,cards,cardTypes,options.frequencyRanks);
    const media = await this.prepareMedia(groups,cardTypes,options);
    const zip = new JSZip();
    const db = AnkiBuilder.createEmptyAnkiDb(SQL);
    try {
      AnkiBuilder.fillRevlogTable(db,plan);
      const {modelMap,targetDeckId} = AnkiBuilder.insertCollectionMetadata(db,types,mappings,options.useTemplates,options.destinationDeckName,anchor);
      await this.fillNotesAndCards(db,media,zip,groups,cardTypes,modelMap,options,targetDeckId,plan);
      SrsMigration.verify(db,plan);
      SrsMigration.attachReport(zip,plan);
      zip.file('collection.anki2',db.export());
    } finally {
      db.close();
      media.clear();
    }
    Progress.show('Zipping .apkg...',0);
    return zip.generateAsync({type:'blob'},metadata=>{
      if (Number.isFinite(metadata?.percent)) Progress.tick(metadata.percent,'Zipping – '+Math.round(metadata.percent)+'%');
    });
  },

  downloadBlob: (blob, filename) => {
    // JSZip defaults to application/zip, which Android Firefox may rename .apkg.zip.
    const isApkg = /\.apkg$/i.test(filename);
    if (isApkg) blob = blob.slice(0, blob.size, 'application/octet-stream');
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.style.display = "none";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  },


};

// Independent, scalable wordlist delivery ledger. Never writes to Migaku's SRS DB.
const WordlistLedger = {
  dbName:'umetWordHistory', store:'delivered',
  open() {
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open(this.dbName,1);
      req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(this.store)) req.result.createObjectStore(this.store);};
      req.onsuccess=()=>{const db=req.result;db.onversionchange=()=>db.close();resolve(db);};
      req.onerror=()=>reject(req.error||new Error('Wordlist history unavailable.'));
      req.onblocked=()=>reject(new Error('Wordlist history is blocked by another tab.'));
    });
  },
  async read() {
    const db=await this.open();
    try {return await new Promise((resolve,reject)=>{
      const tx=db.transaction(this.store,'readonly');
      const req=tx.objectStore(this.store).getAllKeys();
      req.onsuccess=()=>resolve(new Set(req.result));
      req.onerror=()=>reject(req.error);tx.onabort=()=>reject(tx.error);
    });} finally {db.close();}
  },
  async record(keys) {
    if(!keys.size) return;
    const db=await this.open();
    try {await new Promise((resolve,reject)=>{
      const tx=db.transaction(this.store,'readwrite');
      tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||new Error('Wordlist history write aborted.'));tx.onerror=()=>reject(tx.error);
      const store=tx.objectStore(this.store);
      try {for(const key of keys) store.put(1,key);} catch(e){tx.abort();reject(e);}
    });} finally {db.close();}
  },
  key(row,category,format) {
    // TXT identity is exactly the emitted word. CSV identity includes its exported metadata.
    return JSON.stringify([row.language,category,format,format==='txt'?row.word:[row.dictForm,row.secondary,row.partOfSpeech,row.knownStatus,String(row.hasCard??''),String(row.tracked??'')]]);
  }
};

// Read-only vocabulary export. Independent of deck selections and deck export history.
const WordlistExporter = {
  categories: [
    ['KNOWN','Known','Words marked as known'],
    ['LEARNING','Learning','Words marked as learning'],
    ['TRACKED','Tracked','Words flagged for tracking'],
    ['IGNORED','Ignored','Words marked as ignored'],
    ['OTHER','Other','Entries with an unrecognized or missing status']
  ],
  rows: [], generation: 0, loading: false, exporting: false, loaded: false, needsRefresh: true, warmTimer: null, history: new Set(), historyOK: true,
  byId(id) { return document.getElementById(id); },
  normalize(row) {
    if (this.isUnknown(row)) return null;
    const word = String(row.dictForm ?? '').replace(/[\r\n\u2028\u2029]+/g,' ').trim();
    if (!word) return null;
    return {word, dictForm:String(row.dictForm ?? ''), secondary:String(row.secondary ?? ''), partOfSpeech:String(row.partOfSpeech ?? ''), language:String(row.language ?? ''), knownStatus:String(row.knownStatus ?? ''), hasCard:row.hasCard ?? '', tracked:row.tracked ?? ''};
  },
  truth(v) { return v === true || v === 1 || v === '1' || String(v).toLowerCase() === 'true'; },
  isUnknown(row) { return String(row.knownStatus ?? '').trim().toUpperCase() === 'UNKNOWN'; },
  keys(row) {
    if (this.isUnknown(row)) return [];
    const rawStatus = String(row.knownStatus ?? '').trim().toUpperCase();
    const status = ['KNOWN','LEARNING','IGNORED'].includes(rawStatus) ? rawStatus : 'OTHER';
    return this.truth(row.tracked) ? [status,'TRACKED'] : [status];
  },
  async read(db, isCurrent = () => true) {
    const stmt = db.prepare("SELECT dictForm, secondary, partOfSpeech, language, knownStatus, hasCard, tracked FROM WordList WHERE COALESCE(del,0)=0 AND UPPER(TRIM(COALESCE(knownStatus,''))) <> 'UNKNOWN'");
    const rows = [];
    try {
      let i=0;
      while (stmt.step()) {
        const row = this.normalize(stmt.getAsObject());
        if (row) rows.push(row);
        if (++i % 8192 === 0) {
          await new Promise(resolve=>setTimeout(resolve,0));
          if (!isCurrent()) return null;
        }
      }
      return rows;
    } finally { stmt.free(); }
  },
  collect(rows, lang, selected, separate) {
    const allowed = new Set(this.categories.map(([id])=>id));
    selected = selected.filter(key=>allowed.has(key));
    const groups = new Map((separate ? selected : ['combined']).map(key=>[key,{words:new Set(),rows:[]}])) ;
    const unique = new Set(); let entries=0;
    const counts = Object.fromEntries(this.categories.map(([id])=>[id,0]));
    const selectedSet = new Set(selected);
    for (const row of rows) {
      if (lang !== '' && row.language !== lang) continue;
      const keys = this.keys(row);
      for (const key of keys) counts[key]++;
      const matches = keys.filter(key=>selectedSet.has(key));
      if (!matches.length) continue;
      unique.add(row.word); entries++;
      for (const key of separate ? matches : ['combined']) {
        const group=groups.get(key); group.words.add(row.word); group.rows.push(row);
      }
    }
    return {groups, unique:unique.size, entries, counts};
  },
  plan(rows,opts,history=this.history) {
    const allowed=new Set(this.categories.map(([id])=>id));
    const selected=[...new Set(opts.selected.filter(k=>allowed.has(k)))];
    const selectedSet=new Set(selected), separate=opts.layout==='separate';
    const formats=opts.format==='both'?['txt','csv']:[opts.format];
    const counts=Object.fromEntries(this.categories.map(([id])=>[id,0]));
    const byFormat=new Map(formats.map(format=>[format,{groups:new Map((separate?selected:['combined']).map(k=>[k,{words:new Set(),rows:[]}])) ,counts}]));
    const pending=new Set(), unique=new Set();let entries=0, matched=0;
    for(const row of rows) {
      if(opts.lang!==''&&row.language!==opts.lang) continue;
      const keys=this.keys(row);
      for(const k of keys) counts[k]++;
      const matches=keys.filter(k=>selectedSet.has(k));
      if(!matches.length) continue;
      matched++;let included=false;
      for(const [format,result] of byFormat) {
        const unseen=[];
        for(const category of matches) {
          const key=WordlistLedger.key(row,category,format);
          if(opts.mode==='all'||!history.has(key)) {unseen.push(category);pending.add(key);}
        }
        if(!unseen.length) continue;
        included=true;
        for(const category of separate?unseen:['combined']) {
          const g=result.groups.get(category);g.words.add(row.word);g.rows.push(row);
        }
      }
      if(included){unique.add(row.word);entries++;}
    }
    let fileCount=0;
    for(const result of byFormat.values()) for(const group of result.groups.values()) if(group.rows.length) fileCount++;
    return {byFormat,pending,unique:unique.size,entries,matched,counts,fileCount};
  },
  plannedFiles(plan,opts) {
    const output=[];
    for(const [format,result] of plan.byFormat) output.push(...this.files(result,format,opts.layout,opts.lang,opts.selected,opts.frequencyRanks));
    return output;
  },
  txt(group,ranks) { const words=Array.from(group.words).sort();if(ranks)words.sort((a,b)=>{const x=FrequencyOrder.rank(ranks,a),y=FrequencyOrder.rank(ranks,b);return x<y?-1:x>y?1:0;});return words.join('\n') + (words.length?'\n':''); },
  csv(group,ranks) {
    const q=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
    // CSV keeps the original dictionary form and all status fields; import as text in spreadsheets.
    const rows=ranks?[...group.rows].sort((a,b)=>{const x=FrequencyOrder.rank(ranks,a.word),y=FrequencyOrder.rank(ranks,b.word);return x<y?-1:x>y?1:0;}):group.rows;
    return '\ufeffdictForm,secondary,partOfSpeech,language,knownStatus,hasCard,tracked\r\n'+rows.map(r=>[r.dictForm,r.secondary,r.partOfSpeech,r.language,r.knownStatus,r.hasCard,r.tracked].map(q).join(',')).join('\r\n')+(group.rows.length?'\r\n':'');
  },
  files(result,format,layout,lang,selected,ranks) {
    const safe=s=>String(s).replace(/[^a-zA-Z0-9_-]+/g,'_').replace(/^_+|_+$/g,'')||'all';
    const prefix='Migaku-'+(lang?safe(lang):'all-languages');
    const output=[];
    for(const [key,group] of result.groups) {
      if(!group.rows.length) continue;
      const label=key==='combined'?selected.filter(x=>result.counts[x]>0).map(x=>x.toLowerCase()).join('-'):key.toLowerCase();
      const base=prefix+'-'+label;
      if(format==='txt'||format==='both') output.push({name:base+'.txt',text:this.txt(group,ranks),type:'text/plain;charset=utf-8'});
      if(format==='csv'||format==='both') output.push({name:base+'.csv',text:this.csv(group,ranks),type:'text/csv;charset=utf-8'});
    }
    return output;
  },
  mount(modal) {
    const panel=document.createElement('div'); panel.id='mgkWordlistPanel'; panel.hidden=true;
    panel.className='mgk-tab-panel'; panel.setAttribute('role','tabpanel'); panel.setAttribute('aria-labelledby','mgkExportWordlistBtn');
    panel.innerHTML=`
      <div class="mgk-controls">
        <section class="mgk-section mgk-word-intro">
          <h4><span class="mgk-section-icon" aria-hidden="true">▤</span> Wordlist exporter</h4>
          <div class="mgk-help">Export your vocabulary and word statuses directly from Migaku Memory.</div>
          <label class="mgk-small" for="mgkWordLanguage">Language</label>
          <select class="mgk-input" id="mgkWordLanguage"><option value="">All languages</option></select>
          <button type="button" class="mgk-text-button mgk-word-refresh" id="mgkWordRefresh">↻ Refresh wordlists</button>
        </section>
        <section class="mgk-section">
          <h4><span class="mgk-section-icon" aria-hidden="true">☷</span> Select word categories</h4>
          <div class="mgk-deck-toolbar"><button type="button" id="mgkWordAll" class="mgk-text-button">Select all</button><button type="button" id="mgkWordNone" class="mgk-text-button">Clear all</button></div>
          <div id="mgkWordCategories" role="group" aria-label="Word categories"></div>
          <div class="mgk-help">Tracked can overlap the listed categories. Combined TXT exports remove duplicate words.</div>
        </section>
        <section class="mgk-section">
          <h4><span class="mgk-section-icon" aria-hidden="true">↓</span> File format</h4>
          <label class="mgk-small" for="mgkWordMode">Export selection</label>
          <select id="mgkWordMode" class="mgk-input"><option value="changes">New or edited words only</option><option value="all">All words (force full export)</option></select>
          <div class="mgk-small mgk-help">Use All words if a previous transfer fails. Export history is local to this browser.</div>
          <label class="mgk-small" for="mgkWordFormat">Format</label>
          <select class="mgk-input" id="mgkWordFormat"><option value="txt">TXT · plain words only</option><option value="csv">CSV · vocabulary and status details</option><option value="both">TXT + CSV</option></select>
          <div id="mgkWordFormatHint" class="mgk-help"></div>
          <label class="mgk-small" for="mgkWordLayout">File organization</label>
          <select class="mgk-input" id="mgkWordLayout"><option value="combined">Combine selected categories</option><option value="separate">Separate file for each category</option></select>
        </section>
        ${FrequencyOrder.markup('mgkWordFreq')}
        <section class="mgk-section mgk-word-summary" aria-live="polite">
          <div class="mgk-small">Ready to export</div>
          <div class="mgk-word-total" id="mgkWordTotal">—</div>
          <div class="mgk-help" id="mgkWordDetails">Loading vocabulary…</div>
        </section>
        <div id="mgkWordStatus" class="mgk-status" role="status" aria-live="polite">Ready</div>
      </div>
      <footer class="mgk-ship-footer"><div class="mgk-version" aria-label="Version 1.0.0">v1.0.0</div><div class="mgk-footer-buttons"><button id="mgkWordDownload" class="mgk-button" type="button" disabled>Export wordlists</button></div></footer>`;
    modal.appendChild(panel);
    let saved={}; try{saved=Storage.loadSettings().wordlistPreferences||{};}catch(_){}
    const selected=new Set(Array.isArray(saved.categories)?saved.categories:['KNOWN']);
    for(const [id,label,desc] of this.categories) {
      const item=document.createElement('label'); item.className='mgk-list-inner-item mgk-word-category'; item.dataset.category=id;
      const input=document.createElement('input'); input.type='checkbox'; input.value=id; input.checked=selected.has(id); input.setAttribute('aria-label',label);
      const words=document.createElement('span'); words.className='mgk-word-label';
      const strong=document.createElement('strong'); strong.textContent=label; const hint=document.createElement('small'); hint.textContent=desc; words.append(strong,hint);
      const count=document.createElement('span'); count.className='mgk-word-count'; count.textContent='—'; item.append(input,words,count);
      this.byId('mgkWordCategories').appendChild(item);
      input.addEventListener('change',()=>this.update());
    }
    this.byId('mgkWordMode').value=saved.mode==='all'?'all':'changes';
    this.byId('mgkWordFormat').value=['txt','csv','both'].includes(saved.format)?saved.format:'txt';
    this.byId('mgkWordLayout').value=saved.layout==='separate'?'separate':'combined';
    for(const id of ['mgkWordLanguage','mgkWordFormat','mgkWordLayout','mgkWordMode']) this.byId(id).addEventListener('change',()=>this.update());
    this.byId('mgkWordAll').addEventListener('click',()=>{ for(const el of panel.querySelectorAll('.mgk-word-category:not([hidden]) input')) el.checked=true; this.update(); });
    this.byId('mgkWordNone').addEventListener('click',()=>{ for(const el of panel.querySelectorAll('.mgk-word-category input')) el.checked=false; this.update(); });
    this.byId('mgkWordRefresh').addEventListener('click',()=>this.refresh());
    this.byId('mgkWordDownload').addEventListener('click',()=>this.download());
    this.status('Open Wordlists to load your vocabulary.');
  },
  status(text,tone='') { const el=this.byId('mgkWordStatus'); if(el){el.textContent=text;el.dataset.tone=tone;} },
  selections() { return Array.from(this.byId('mgkWordCategories').querySelectorAll('input:checked')).map(el=>el.value); },
  options() {return {lang:this.byId('mgkWordLanguage').value,selected:this.selections(),format:this.byId('mgkWordFormat').value,layout:this.byId('mgkWordLayout').value,mode:this.byId('mgkWordMode').value};},
  update() {
    const p=this.byId('mgkWordlistPanel'); if(!p) return;
    const opts=this.options();
    const result=this.plan(this.rows,opts);
    for(const item of p.querySelectorAll('.mgk-word-category')) {
      const count=result.counts[item.dataset.category];
      item.querySelector('.mgk-word-count').textContent=this.loading?'—':count.toLocaleString();
      item.classList.toggle('selected',item.querySelector('input').checked);
      if(item.dataset.category==='OTHER') item.hidden=!this.loading && count===0;
    }
    // TXT contains no metadata, headings, BOM, or separators beyond newlines.
    this.byId('mgkWordFormatHint').textContent=opts.format==='txt'?'One dictionary-form word per line. No headings or extra text. UTF-8.':opts.format==='csv'?'Includes dictionary form, secondary form, part of speech, language, status, card and tracking flags. Open columns as text in spreadsheets.':'Clean TXT plus detailed CSV, packaged together in a ZIP. Open CSV columns as text in spreadsheets.';
    this.byId('mgkWordTotal').textContent=this.loading?'…':result.unique.toLocaleString()+' unique '+(result.unique===1?'word':'words');
    const countFiles=result.fileCount;
    this.byId('mgkWordDetails').textContent=this.loading?'Reading vocabulary from the current database…':`${result.entries.toLocaleString()} matching entries · ${countFiles} ${countFiles===1?'file':'files'}${countFiles>1?' in one ZIP':''}${opts.mode==='changes'&&result.matched>result.entries?' · '+(result.matched-result.entries).toLocaleString()+' already exported':''}${opts.mode==='changes'&&result.matched&&!result.entries?' · Nothing new to export':''}${!this.historyOK?' · History unavailable; exports may repeat':''}`;
    this.byId('mgkWordDownload').disabled=this.loading||this.exporting||this.needsRefresh||!result.entries;
    this.byId('mgkWordDownload').textContent=this.exporting?'Preparing files…':'Export wordlists';
    this.byId('mgkWordRefresh').disabled=this.loading||this.exporting;
  },
  open() { UI.selectExportTab('wordlists'); },
  close() { if(ToolkitNav.mode==='export') UI.selectExportTab('decks',false); },
  ensureFresh() {
    if (!window._mgkSqlJs) { this.status('Waiting for Migaku database…'); return; }
    if (this.loading || this.exporting || (!this.needsRefresh && this.loaded)) return;
    return this.refresh(!this.loaded);
  },
  prewarm() {
    clearTimeout(this.warmTimer);
    // Do not block the modal's opening animation. Cache for the entire open session.
    this.warmTimer=setTimeout(()=>{
      const modal=this.byId(CONFIG.MODAL_ID);
      if(modal?.classList.contains('show') && !QuickExport.busy) this.ensureFresh();
    },450);
  },
  async refresh(initial=false) {
    if(this.exporting||this.loading) return;
    const token=++this.generation; this.loading=true; this.update(); this.status('Reading current vocabulary…');
    let db;
    try {
      const raw=await DatabaseOps.loadRawSrsDatabaseBlob();
      if(token!==this.generation) return;
      if(!raw||!window._mgkSqlJs) throw new Error('Migaku database is not ready. Open Memory and try Refresh.');
      db=new window._mgkSqlJs.Database(raw);
      const rows=await this.read(db,()=>token===this.generation);
      try{this.history=await WordlistLedger.read();this.historyOK=true;}catch(e){this.historyOK=false;console.warn('[MGK] Wordlist history read failed',e);}
      if(token!==this.generation||!rows) return;
      this.rows=rows; this.loaded=true; this.needsRefresh=false;
      const select=this.byId('mgkWordLanguage'); let saved={};try{saved=Storage.loadSettings().wordlistPreferences||{};}catch(_){}
      const preferred=initial?(saved.lang ?? this.byId('mgkLanguageFilter')?.value ?? ''):select.value;
      select.replaceChildren(new Option('All languages',''));
      const names=typeof Intl.DisplayNames==='function'?new Intl.DisplayNames(['en'],{type:'language'}):null;
      for(const lang of [...new Set(rows.map(r=>r.language).filter(Boolean))].sort()) {
        let label=lang;try{label=names?.of(lang)||lang;}catch(_){}
        select.add(new Option(label===lang?lang:label+' ('+lang+')',lang));
      }
      select.value=[...select.options].some(o=>o.value===preferred)?preferred:'';
      const loadedCount=rows.length;
      this.status(loadedCount?`${loadedCount.toLocaleString()} vocabulary ${loadedCount===1?'entry':'entries'} loaded.`:'No vocabulary entries found.',loadedCount?'success':'warning');
    } catch(e) { if(token===this.generation) {this.needsRefresh=true;console.error('[MGK] Wordlist read failed',e);this.status((e.message||'Unable to read wordlists.')+(this.loaded?' Showing previous snapshot; refresh before exporting.':''),'error');} }
    finally { db?.close(); if(token===this.generation){this.loading=false;this.update();} }
  },
  async download() {
    if(this.loading||this.exporting||this.needsRefresh) return;
    const token=this.generation, opts=this.options();
    this.exporting=true;this.update();this.status('Preparing your wordlists…');
    try {
      opts.frequencyRanks=await FrequencyOrder.current();
      await new Promise(resolve=>setTimeout(resolve,0));
      // Re-read the ledger before delivery to pick up exports from another tab.
      try{this.history=await WordlistLedger.read();this.historyOK=true;}catch(e){this.historyOK=false;console.warn('[MGK] Wordlist history read failed',e);}
      if(token!==this.generation) return;
      const result=this.plan(this.rows,opts);
      if(!result.entries){this.status('Nothing new to export. Choose All words for a full export.','success');return;}
      const files=this.plannedFiles(result,opts);
      if(token!==this.generation) return;
      if(files.length===1) ExportProcessor.downloadBlob(new Blob([files[0].text],{type:files[0].type}),files[0].name);
      else {
        const zip=new JSZip(); for(const f of files) zip.file(f.name,f.text);
        const blob=await zip.generateAsync({type:'blob',compression:'STORE'});
        if(token!==this.generation) return;
        ExportProcessor.downloadBlob(blob,'Migaku-wordlists.zip');
      }
      // Record only after download was requested, not when files are merely prepared.
      let savedHistory=true;
      try{await WordlistLedger.record(result.pending);for(const key of result.pending)this.history.add(key);this.historyOK=true;}catch(e){savedHistory=false;this.historyOK=false;console.warn('[MGK] Wordlist history write failed',e);}
      try{Storage.saveSettings({wordlistPreferences:{lang:opts.lang,categories:opts.selected,format:opts.format,layout:opts.layout,mode:opts.mode}});}catch(e){Utils.log('Could not save wordlist preferences',e);}
      this.status(`Download requested: ${files.length} ${files.length===1?'file':'files'}, ${result.unique.toLocaleString()} unique words.${savedHistory?'':' Export history could not be saved; future exports may repeat.'}`,savedHistory?'success':'warning');
    } catch(e){if(token===this.generation){console.error('[MGK] Wordlist export failed',e);this.status(e.message||'Wordlist export failed.','error');}}
    finally{if(token===this.generation){this.exporting=false;if(this.byId('mgkWordlistPanel')&&!this.byId('mgkWordlistPanel').hidden)this.update();}}
  }
};

// Read-only guidance for Migaku's own Known Words controls.
const ImportGuide = {
  mount(modal) {
    const panel=document.createElement('div');panel.id='mgkImportWordsPanel';panel.className='mgk-tab-panel';panel.hidden=true;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','mgkDirectionImport');
    panel.innerHTML=`<div class="mgk-controls">
    <section class="mgk-section"><h4><span class="mgk-section-icon">☷</span> Import known words into Migaku</h4>
      <div class="mgk-help">Migaku already supports bulk Known Words entry. No extra importer, account access or database writes are required.</div>
      <label class="mgk-small" for="umeGuideDevice">Instructions for</label><select class="mgk-input" id="umeGuideDevice"><option value="mobile">Mobile · Android / iOS</option><option value="desktop">Desktop · Migaku extension</option></select></section>
    <section class="mgk-section" id="umeGuideMobile"><h4>📱 Mobile app</h4><ol><li>Copy your vocabulary as plain text, one word per line or comma-separated.</li><li>Open the official Migaku app and select the target language.</li><li>Open the Word Browser (the vocabulary / known-word view).</li><li>Find the "Manually enter words" option under the More options icon (three dots).</li><li>Paste the words, review the list and confirm in Migaku.</li></ol><div class="mgk-help">If a large list fails, try smaller batches. Menu labels may differ by app version.</div></section>
    <section class="mgk-section" id="umeGuideDesktop" hidden><h4>💻 Desktop</h4><ol><li>Copy your vocabulary as plain text, one word per line or comma-separated.</li><li>Open the official Migaku browser extension and select the target language.</li><li>Open the Word Browser (the vocabulary / known-word view).</li><li>Find the "Manually enter words" option under the More options icon (three dots).</li><li>Paste the words, review the list and confirm in Migaku.</li></ol><div class="mgk-help">If a large list fails, try smaller batches. Menu labels may differ by browser extension version.</div></section>
    <section class="mgk-section"><h4>More information</h4><div class="mgk-help">For other statuses and Anki deck imports, use Migaku's own supported controls. This tool prepares exports only; use Migaku itself to change word statuses.</div><a class="mgk-button mgk-secondary mgk-imp-link" target="_blank" rel="noopener noreferrer" href="https://migaku.com/blog/changelog">Official Migaku help and changelog</a></section></div>
    <footer class="mgk-ship-footer"><div class="mgk-version">v1.0.0</div><div class="mgk-footer-buttons"><button type="button" class="mgk-button" id="umeGuideBack">Back to exports</button></div></footer>`;
    modal.append(panel);
    const select=panel.querySelector('#umeGuideDevice');
    select.value=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||window.matchMedia('(max-width: 700px)').matches?'mobile':'desktop';
    const update=()=>{panel.querySelector('#umeGuideMobile').hidden=select.value!=='mobile';panel.querySelector('#umeGuideDesktop').hidden=select.value!=='desktop';};
    select.addEventListener('change',update);update();
    panel.querySelector('#umeGuideBack').addEventListener('click',()=>ToolkitNav.select('export',ToolkitNav.exportKind));
  }
};

// Two independent navigation levels. Existing panels stay mounted.
const ToolkitNav = {
  mode:'export',kind:'decks',exportKind:'decks',
  mount(){const buttons=['mgkDirectionExport','mgkDirectionImport'];buttons.forEach((id,i)=>{const b=document.getElementById(id);b.addEventListener('click',()=>this.select(i?'import':'export',this.exportKind));b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const n=e.key==='Home'?0:e.key==='End'?1:1-i;this.select(n?'import':'export',this.exportKind);document.getElementById(buttons[n]).focus();});});},
  select(mode,kind,animate=true){
    const modal=document.getElementById(CONFIG.MODAL_ID);if(!modal)return;
    const imp=mode==='import';if(!imp)this.exportKind=kind==='wordlists'?'wordlists':'decks';kind=imp?'wordlists':this.exportKind;
    const active=imp?'mgkImportWordsPanel':kind==='wordlists'?'mgkWordlistPanel':'mgkDeckPanel';const next=document.getElementById(active);if(!next)return;const changed=next.hidden;
    this.mode=mode;this.kind=kind;for(const id of ['mgkDeckPanel','mgkWordlistPanel','mgkImportWordsPanel'])document.getElementById(id).hidden=id!==active;
    const top=document.getElementById('mgkDirectionTabs'),sub=document.getElementById('mgkContentTabs');top.dataset.active=imp?'wordlists':'decks';sub.dataset.active=this.exportKind;sub.hidden=imp;
    for(const [id,isActive,target] of [['mgkDirectionExport',!imp,this.exportKind==='decks'?'mgkDeckPanel':'mgkWordlistPanel'],['mgkDirectionImport',imp,'mgkImportWordsPanel'],['mgkExportDeckTab',this.exportKind==='decks','mgkDeckPanel'],['mgkExportWordlistBtn',this.exportKind==='wordlists','mgkWordlistPanel']]){const e=document.getElementById(id);e.setAttribute('aria-selected',String(isActive));e.tabIndex=isActive?0:-1;e.setAttribute('aria-controls',target);}
    if(changed){modal.scrollTop=Math.min(modal.scrollTop,top.offsetTop);if(animate&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches&&next.animate){next.getAnimations().forEach(a=>a.cancel());next.animate([{opacity:.55,transform:'translateY(4px)'},{opacity:1,transform:'translateY(0)'}],{duration:160,easing:'ease-out'});}}
    if(!imp&&kind==='wordlists')WordlistExporter.ensureFresh();
  }
};

// UI setup - all the CSS and modal stuff
const UI = {
  launcherObserver: null,

  setNativeSkin() {
    for (const id of ['mgkModalBackdrop', CONFIG.MODAL_ID]) document.getElementById(id)?.classList.add('mgk-native-skin');
  },

  themePreference: 'dark',
  applyTheme(preference, save = false) {
    UI.themePreference = ['dark','light','system'].includes(preference) ? preference : 'dark';
    const effective = UI.themePreference === 'system' ? (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : UI.themePreference;
    for (const id of ['mgkModalBackdrop', CONFIG.MODAL_ID, 'mgkQuickStatus']) {
      const el = document.getElementById(id);
      if (el) el.dataset.theme = effective;
    }
    const select = document.getElementById('mgkTheme');
    if (select) select.value = UI.themePreference;
    if (save) Storage.saveSettings({exporterTheme:UI.themePreference});
  },
  initTheme() {
    let preference = 'dark';
    try { preference = Storage.loadSettings().exporterTheme || 'dark'; } catch (_) {}
    UI.applyTheme(preference);
    document.getElementById('mgkTheme').addEventListener('change', e => UI.applyTheme(e.target.value,true));
    if (!UI.themeMediaQuery) {
      UI.themeMediaQuery = window.matchMedia('(prefers-color-scheme: light)');
      const changed = () => { if (UI.themePreference === 'system') UI.applyTheme('system'); };
      if (UI.themeMediaQuery.addEventListener) UI.themeMediaQuery.addEventListener('change',changed);
      else UI.themeMediaQuery.addListener(changed);
    }
  },

  injectStyles: () => {
    if (document.getElementById("mgkexporterStyles")) return;

    const styles = document.createElement("style");
    styles.id = "mgkexporterStyles";
    styles.innerHTML = `
      /* The active exporter has one visual skin. This foundation supplies
         only layout and interaction primitives; the shipping theme below
         supplies its palette, component sizing and responsive design. */
      #mgkModalBackdrop { position:fixed; inset:0; z-index:2147483645; display:none; place-items:center; justify-content:center; align-items:center; padding:24px; backdrop-filter:blur(7px); animation:umeAppear .3s ease; }
      @keyframes umeAppear { 0% { opacity:0 } 100% { opacity:1 } }
      #mgkExportUI { color:var(--text-primary); opacity:0; transform:translate3d(0,20px,0) scale(.95); box-shadow:0 24px 60px #00000085; backdrop-filter:blur(20px) saturate(180%); }
      #mgkExportUI.show { opacity:1; transform:translateY(0) scale(1); }
      #mgkFab { backdrop-filter:blur(20px) saturate(180%); transition:transform .3s cubic-bezier(.4,0,.2,1),box-shadow .3s ease,border-color .3s ease; }
      #mgkFab:hover { transform:translateY(-4px) scale(1.05); }
      :where(#mgkExportUI) .mgk-search { display:flex; align-items:center; width:100%; backdrop-filter:blur(10px); transition:border-color .2s ease,box-shadow .2s ease; }
      :where(#mgkExportUI) .mgk-search:focus-within { box-shadow:0 0 0 3px #4f46e51a; }
      :where(#mgkExportUI) .mgk-search input { width:100%; background:transparent; border:0; outline:0; padding:0; }
      :where(#mgkExportUI) .mgk-list { overflow-x:hidden; backdrop-filter:blur(15px); }
      :where(#mgkExportUI) .mgk-list::-webkit-scrollbar { width:6px; }
      :where(#mgkExportUI) .mgk-list::-webkit-scrollbar-track { border-radius:10px; background:#ffffff0d; }
      :where(#mgkExportUI) .mgk-list::-webkit-scrollbar-thumb { border-radius:10px; background:linear-gradient(to bottom,var(--accent),var(--accent-secondary)); }
      :where(#mgkExportUI) .mgk-list-inner-item { font-size:.95rem; transition:background .2s ease,border-color .2s ease,box-shadow .2s ease; }
      :where(#mgkExportUI) .mgk-list-inner-item:hover { border-color:var(--border); }
      :where(#mgkExportUI) .mgk-list-inner-item.selected { font-weight:600; box-shadow:0 4px 16px #0000001a; }
      :where(#mgkExportUI) .mgk-checkbox { position:relative; vertical-align:middle; }
      :where(#mgkExportUI) .mgk-toggle-track { display:block; position:relative; inline-size:52px; block-size:28px; border:1px solid; border-radius:999px; }
      :where(#mgkExportUI) .mgk-checkbox input { position:absolute; inset:0; inline-size:100%; block-size:100%; opacity:0; margin:0; padding:0; cursor:pointer; }
      :where(#mgkExportUI) .mgk-toggle-knob { position:absolute; inset:2px auto auto 2px; inline-size:22px; block-size:22px; border-radius:50%; }
      :where(#mgkExportUI) .mgk-checkbox input:checked ~ .mgk-toggle-track .mgk-toggle-knob { transform:translateX(24px); }
      :where(#mgkExportUI) .mgk-button { display:inline-flex; align-items:center; column-gap:8px; position:relative; overflow:hidden; outline:0; backdrop-filter:blur(10px); transition:transform .3s ease,box-shadow .3s ease,border-color .3s ease,background .3s ease; }
      :where(#mgkExportUI) .mgk-button:not(.mgk-secondary):hover { transform:translateY(-2px); }
      :where(#mgkExportUI) .mgk-button.mgk-secondary:hover { transform:translateY(-1px); }
      :where(#mgkExportUI) .mgk-input { outline:0; backdrop-filter:blur(10px); transition:border-color .2s ease,background .2s ease; }
      :where(#mgkExportUI) .mgk-status { min-height:24px; display:flex; align-items:center; font-weight:500; backdrop-filter:blur(10px); }

      #mgkModalBackdrop { box-sizing:border-box; }
      #mgkExportUI { box-sizing:border-box; max-height:calc(100vh - 32px); max-height:calc(100dvh - 32px); overflow:auto; overscroll-behavior:contain; }
      #mgkFab { position:fixed; left:12px; bottom:calc(76px + env(safe-area-inset-bottom, 0px)); z-index:2147483644; background:#5143bd; color:white; border:1px solid #a79af5; border-radius:999px; padding:13px 22px; font:700 16px system-ui,sans-serif; min-height:48px; min-width:170px; width:auto; height:auto; box-sizing:border-box; cursor:pointer; touch-action:manipulation; }
      #mgkFab { isolation:isolate; overflow:hidden; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; -webkit-tap-highlight-color:transparent; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:3px; line-height:1.15; }
      #mgkFab::before { content:""; position:absolute; inset:0; z-index:-1; background:linear-gradient(90deg,#f59e0b,#c2410c); transform:scaleX(0); transform-origin:left center; pointer-events:none; }
      #mgkFab.mgk-holding::before { transform:scaleX(1); transition:transform 500ms linear; }
      #mgkFab.mgk-quick-busy::before { transform:scaleX(1); background:linear-gradient(90deg,#c2410c,#a16207); }
      #mgkFab .mgk-fab-title { pointer-events:none; }
      #mgkFab .mgk-fab-hint { font:600 11px/1.2 system-ui,sans-serif; color:#fff; opacity:.95; pointer-events:none; }
      #mgkFab:focus-visible { outline:3px solid #f59e0b; outline-offset:3px; }
      #mgkQuickStatus { position:fixed; left:12px; bottom:calc(156px + env(safe-area-inset-bottom, 0px)); z-index:2147483645; max-width:min(330px,calc(100vw - 24px)); box-sizing:border-box; padding:10px 14px; border:1px solid #f59e0b; border-radius:12px; background:#252139; color:white; box-shadow:0 6px 24px #0006; font:500 13px/1.4 system-ui,sans-serif; overflow-wrap:anywhere; pointer-events:none; }
      #mgkQuickStatus[hidden] { display:none !important; }
            #mgkFab[hidden], body > #mgkFab, #mgkModalBackdrop[hidden] { display:none !important; }
      @media (max-width: 600px), (pointer: coarse) {
        #mgkFab { width: min(230px, calc(100vw - 24px)); min-width:0; min-height:56px; padding:14px 20px; font-size:18px; }
        #mgkModalBackdrop { padding:8px; }
        #mgkExportUI { width:100% !important; max-width:100% !important; padding:12px !important; max-height:calc(100dvh - 16px); }
        #mgkExportUI .UiAlertModal__header, #mgkExportUI .mgk-modal-titlewrap, #mgkExportUI .UiAlertModal__footer { flex-wrap:wrap; }
        #mgkExportUI .mgk-subtitle { white-space:normal; }
      }

      /* Shipping skin — deliberately scoped to exporter IDs, not Migaku native classes. */
      #mgkModalBackdrop, #mgkFab { --accent:#ff9d48; --accent-secondary:#e91650; --text-primary:#f6f1ff; --text-secondary:#c8bfdc; --text-muted:#9c94af; --border:#4d4164; --secondary-bg:#29233e; --primary-bg:#1a152b; }
      #mgkModalBackdrop { background:#090711c9; }
      #mgkExportUI.mgk-native-skin { color-scheme:dark; width:min(660px,100%) !important; max-width:100% !important; padding:0 !important; background:radial-gradient(ellipse at 100% 0%,#6b293d 0%,transparent 24%),radial-gradient(ellipse at 0% 100%,#502043 0%,transparent 24%),#151126; border:1px solid #342942; border-radius:24px; font:500 15px/1.45 system-ui,-apple-system,sans-serif; overflow:auto; overscroll-behavior:contain; scrollbar-width:thin; scrollbar-color:#79556d transparent; }
      #mgkExportUI *, #mgkExportUI *::before, #mgkExportUI *::after { box-sizing:border-box; }
      #mgkExportUI [hidden] { display:none !important; }
      #mgkExportUI .mgk-ship-header { position:relative; padding:20px 20px 8px; display:flex; align-items:center; justify-content:space-between; gap:12px; background:radial-gradient(ellipse at 100% -90%,#ff962d 0%,#d52750 26%,transparent 67%); }
      #mgkExportUI .mgk-brand { display:flex; align-items:center; gap:11px; min-width:0; }
      #mgkExportUI .mgk-brand svg { width:42px; height:36px; flex:none; }
      #mgkExportUI .mgk-brand h3 { font-size:clamp(20px,4vw,27px); font-weight:850; letter-spacing:-.7px; color:#fff8f8; line-height:1.12; margin:0; }
      #mgkExportUI .mgk-brand span { font-size:12px; color:#c7bad6; }
      #mgkExportUI .mgk-header-meta { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; column-gap:8px; padding:0 20px 10px; }
      #mgkExportUI .mgk-credit { grid-area:1/1/2/2; align-self:center; margin:0; color:#aca1bd; font-size:11px; line-height:1.35; overflow-wrap:anywhere; }
      #mgkExportUI #umetSupporterSection { display:contents; }
      #mgkExportUI #umetSupporterToggle { grid-area:1/2/2/3; align-self:center; margin:0; display:inline-flex; gap:5px; align-items:center; justify-content:flex-end; background:linear-gradient(145deg,#743c32,#4e293d); color:#ffe0b9; border:1px solid #bc7750; border-radius:11px; min-height:44px; padding:9px 12px; font:750 13px/1.25 system-ui,sans-serif; text-align:right; cursor:pointer; white-space:nowrap; box-shadow:0 2px 6px #0002; }
      #mgkExportUI #umetSupporterToggle:hover { background:#824637; border-color:#ffbd83; }
      #mgkExportUI #umetSupporterToggle:focus-visible { outline:2px solid #ffbd83; outline-offset:2px; }
      #mgkExportUI #umetSupporterToggle::after { content:'▾'; font-size:12px; }
      #mgkExportUI #umetSupporterToggle[aria-expanded=true]::after { content:'▴'; }
      #mgkExportUI #umetSupporterBadge { grid-area:2/1/3/2; align-self:center; justify-self:start; display:inline-flex; align-items:center; gap:6px; min-width:0; margin:5px 0 0; padding:2px 6px 2px 0; color:#ffbd83; font:750 13px/1.2 system-ui,sans-serif; white-space:nowrap; }
      #mgkExportUI #umetSupporterBadge { position:relative; border:0; background:transparent; cursor:pointer; }
      #mgkExportUI #umetSupporterBadge:focus-visible { outline:2px solid #ffbd83; outline-offset:2px; border-radius:6px; }
      #mgkExportUI #umetDonatorTip { position:absolute; bottom:calc(100% + 6px); left:0; z-index:12; border:1px solid #4d4164; border-radius:8px; padding:8px 10px; background:#282035; color:#fff5ee; font:600 12px/1.35 system-ui,sans-serif; box-shadow:0 3px 12px #0005; pointer-events:none; }
      #mgkExportUI .umet-donator-emblem { width:30px; height:30px; flex:none; filter:drop-shadow(0 2px 3px #0005); }
      #mgkExportUI #umetSupporterBadge:not([hidden]) + #umetSupporterToggle { grid-area:2/2/3/3; justify-self:end; min-height:34px; padding:4px 8px; margin-top:5px; font-size:11px; border-radius:8px; box-shadow:none; }
      #mgkExportUI #umetSupporterPanel { grid-area:3/1/4/3; display:grid; gap:8px; min-width:0; margin:2px 0 6px; padding:12px; border:1px solid #4d4164; border-radius:12px; background:#241e34; color:#c8bfdc; font-size:12px; overflow-wrap:anywhere; }
      #mgkExportUI #umetSupporterPanel p { margin:0; }
      #mgkExportUI #umetSupporterPanel a { color:#ffbd83; font-weight:650; text-decoration:underline; text-underline-offset:3px; }
      #mgkExportUI[data-theme=light] :is(#umetSupporterBadge,#umetSupporterPanel a) { color:#9b4229; }
      #mgkExportUI[data-theme=light] #umetSupporterToggle { color:#843720; background:linear-gradient(145deg,#ffe4c7,#f9d5c7); border-color:#c98059; box-shadow:0 2px 6px #a6542012; }
      #mgkExportUI[data-theme=light] #umetSupporterToggle:hover { background:#ffd6b5; border-color:#ad5a35; }
      #mgkExportUI[data-theme=light] #umetSupporterPanel { background:#f7eef4; color:#59465f; border-color:#dfcedb; }
      #mgkExportUI.mgk-modal { transition:opacity .16s ease, transform .16s cubic-bezier(.2,.8,.2,1); }
      #mgkExportUI .mgk-close { width:44px; height:44px; flex:none; border-radius:50%; border:1px solid #ffffff30; background:#282035; color:#fff; font:400 27px/1 system-ui; cursor:pointer; }
      #mgkExportUI .mgk-controls { display:grid; grid-template-columns:minmax(0,1fr); gap:12px; margin:0; padding:0 18px; }
      #mgkExportUI .mgk-section { display:grid; min-width:0; gap:10px; padding:15px; border:1px solid #3c3250; border-radius:17px; background:linear-gradient(145deg,#241e38,#1d1930); overflow-wrap:anywhere; }
      #mgkExportUI .mgk-frequency-links a { color:inherit; text-decoration:underline; text-underline-offset:2px; }
      #mgkExportUI .mgk-frequency input[type=file] { min-width:0; max-width:100%; font-size:12px; }
      #mgkExportUI .mgk-section h4 { display:flex; gap:10px; align-items:center; color:#f8f2ff; font-weight:800; font-size:17px; line-height:1.25; margin:0 0 2px; }
      #mgkExportUI .mgk-section-icon { color:#ffac59; font-size:23px; width:26px; flex:none; text-align:center; font-weight:700; }
      #mgkExportUI .mgk-small { color:#c8bfdc; font-size:13px; font-weight:550; }
      #mgkExportUI .mgk-help { font-size:12px; color:#a99dbb; line-height:1.4; }
      #mgkExportUI #mgkCardModeHint { display:grid; grid-template-columns:minmax(0,1fr); gap:10px; line-height:1.55; font-weight:500; }
      #mgkExportUI #mgkCardModeHint > div { display:block; min-width:0; margin:0; }
      #mgkExportUI #mgkCardModeHint strong { font-weight:750; color:inherit; }
      #mgkExportUI .mgk-input, #mgkExportUI #mgkLanguageFilter { appearance:auto; width:100%; min-width:0; min-height:46px; height:auto; border:1px solid #65587e !important; border-radius:12px; background:#2b2541 !important; color:#f7f1ff !important; padding:10px 12px; font:500 15px/1.35 system-ui,sans-serif; box-shadow:none; }
      #mgkExportUI select.mgk-input { appearance:none; padding-right:34px; background:#2b2541 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Cpath d='M3 6l5 5 5-5' fill='none' stroke='%23f7f1ff' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat right 12px center !important; text-overflow:ellipsis; }
      #mgkExportUI select option { background:#28213d; color:#f7f1ff; }
      #mgkExportUI .mgk-input::placeholder,#mgkExportUI .mgk-search input::placeholder { color:#a39ab6; opacity:1; }
      #mgkExportUI :is(button,input,select):focus-visible { outline:2px solid #ffab58; outline-offset:2px; }
      #mgkExportUI .mgk-input:focus { border-color:#ff9d48 !important; }
      #mgkExportUI input[type=checkbox] { accent-color:#ffad5d; }
      #mgkExportUI .mgk-checkrow { display:flex; gap:10px; align-items:flex-start; color:#e4dcee; font-size:14px; min-height:44px; cursor:pointer; }
      #mgkExportUI .mgk-checkrow input,#mgkExportUI .mgk-list-inner-item input { flex:none; width:19px; height:19px; margin:2px 0 0; appearance:auto; cursor:pointer; }
      #mgkExportUI .mgk-deck-toggle { display:flex; align-items:center; gap:10px; padding:10px 13px; min-height:51px; width:100%; text-align:left; border:1.5px solid #ff9e4e; border-radius:13px; background:#302339; color:#f7f1ff; font:600 15px/1.3 system-ui; cursor:pointer; }
      #mgkExportUI #mgkSelectedBadge { background:none !important; border:none !important; flex:1; min-width:0; overflow-wrap:anywhere; color:#bdb2cd; }
      #mgkExportUI .has-selection #mgkSelectedBadge { color:#fff0df; }
      #mgkExportUI .mgk-chevron { flex:none; font-size:23px; color:#ffb36b; transition:transform .15s; }
      #mgkExportUI [aria-expanded=true] .mgk-chevron { transform:rotate(180deg); }
      #mgkExportUI #mgkDeckPicker { display:grid; gap:8px; min-width:0; }
      #mgkExportUI .mgk-search { padding:10px 12px; min-height:46px; border:1px solid #66567b !important; background:#2b2541 !important; border-radius:12px; gap:9px; }
      #mgkExportUI .mgk-search input { font:500 16px/1.3 system-ui; min-width:0; color:#fff; }
      #mgkExportUI .mgk-deck-toolbar { display:flex; justify-content:space-between; gap:6px; }
      #mgkExportUI .mgk-text-button { min-height:44px; padding:6px 8px; border:0; border-radius:8px; background:transparent; color:#ffb36b; font:650 13px system-ui; cursor:pointer; }
      #mgkExportUI #mgkDeckList { height:auto; max-height:min(280px,35dvh); min-height:54px; overflow-y:auto; overscroll-behavior-y:contain; touch-action:pan-y; display:block; padding:6px; margin:0; position:static; visibility:visible; border:1px solid #4d4164 !important; background:#191428 !important; border-radius:12px; transition:none; scrollbar-width:thin; }
      #mgkExportUI .mgk-deck-lang { padding:6px 9px; color:#ffb36b; font-size:12px; font-weight:750; text-transform:uppercase; letter-spacing:.06em; }
      #mgkExportUI .mgk-list-inner-item { min-height:48px; margin:2px 0; padding:10px; display:flex; align-items:center; gap:10px; border-radius:10px; color:#f7f1ff; cursor:pointer; background:#242039; border:1px solid transparent; transform:none; }
      #mgkExportUI .mgk-list-inner-item span { min-width:0; overflow-wrap:anywhere; }
      #mgkExportUI .mgk-list-inner-item.selected { background:#4d303d; border-color:#b86b49; color:#fff5e8; }
      #mgkExportUI .mgk-deck-empty { padding:12px; color:#b3a5c4; text-align:center; margin:0; }
      #mgkExportUI .mgk-done { justify-content:center; min-height:44px; }
      #mgkExportUI .mgk-switchrow,#mgkExportUI .mgk-merge { display:flex; justify-content:space-between; align-items:center; gap:12px; min-height:38px; color:#e9e1f4; }
      #mgkExportUI .mgk-checkbox { flex:none; display:inline-flex; align-items:center; height:44px; cursor:pointer; }
      #mgkExportUI .mgk-checkbox input { z-index:2; }
      #mgkExportUI .mgk-checkbox input:focus-visible + .mgk-toggle-track { outline:2px solid #ffab58; outline-offset:2px; }
      /* Sunset switches: rich dark plum when off, vivid warm gradient when on. */
      #mgkExportUI .mgk-checkbox .mgk-toggle-track {
        background:linear-gradient(145deg,#4a365f 0%,#30223f 55%,#21182f 100%);
        border-color:#745781; isolation:isolate;
        box-shadow:inset 0 2px 5px #0e091a88,0 2px 6px #100a2055;
        transition:border-color .22s ease,box-shadow .22s ease;
      }
      #mgkExportUI .mgk-checkbox .mgk-toggle-track::before {
        content:''; position:absolute; inset:0; border-radius:inherit;
        background:linear-gradient(135deg,#ffad47 0%,#f76b30 36%,#df2456 72%,#991a55 100%);
        opacity:0; transition:opacity .24s ease; pointer-events:none;
      }
      #mgkExportUI .mgk-checkbox .mgk-toggle-knob {
        z-index:1; background:linear-gradient(145deg,#e1d4ef,#a48bbd);
        box-shadow:0 2px 6px #100a2077,inset 0 1px 1px #ffffff70;
        transition:transform .24s cubic-bezier(.4,0,.2,1),box-shadow .24s ease,background .24s ease;
      }
      #mgkExportUI .mgk-checkbox input:checked ~ .mgk-toggle-track {
        background:linear-gradient(145deg,#4a365f 0%,#30223f 55%,#21182f 100%);
        border-color:#ff9b63; box-shadow:0 0 11px #ed42613b,inset 0 1px 2px #ffd0a74d;
      }
      #mgkExportUI .mgk-checkbox input:checked ~ .mgk-toggle-track::before { opacity:1; }
      #mgkExportUI .mgk-checkbox input:checked ~ .mgk-toggle-track .mgk-toggle-knob {
        background:linear-gradient(145deg,#fff8eb,#ffcdad);
        box-shadow:0 2px 6px #63123288,inset 0 1px 1px #ffffffb3;
      }
      #mgkExportUI .mgk-quality-grid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; }
      #mgkExportUI .mgk-quality-grid label { display:grid; gap:5px; min-width:0; }
      #mgkExportUI .mgk-status { min-width:0; margin:0; padding:13px; border:1px solid #4c405e; background:#272138; border-radius:13px; color:#f1e7ff; font-size:14px; overflow-wrap:anywhere; }
      #mgkExportUI .mgk-status[data-tone=success] { border-color:#286b57; background:#112e2c; color:#72efbc !important; }
      #mgkExportUI .mgk-status[data-tone=success]::before { content:'✓'; display:grid; place-items:center; border-radius:50%; background:#72efbc; color:#102e26; width:23px; height:23px; flex:none; margin-right:9px; font-weight:900; }
      #mgkExportUI .mgk-status[data-tone=error] { border-color:#a84655; background:#3a202e; color:#ff9da7 !important; }
      #mgkExportUI .mgk-status[data-tone=warning] { border-color:#805735; background:#382a29; color:#ffbc74 !important; }
      #mgkExportUI .mgk-ship-footer { display:grid; grid-template-columns:auto minmax(0,1fr); align-items:end; gap:14px; padding:18px; background:radial-gradient(ellipse at 0% 130%,#b83349 0%,#50203e 30%,transparent 65%); }
      #mgkExportUI .mgk-version { color:#fff1ec; font-size:clamp(24px,6.7vw,37px); font-weight:950; font-style:italic; letter-spacing:-1.6px; line-height:1.05; padding:0 3px 11px; white-space:nowrap; transform:rotate(-5deg); position:relative; text-shadow:0 3px 12px #0805108c; }
      #mgkExportUI .mgk-version::after { content:''; position:absolute; bottom:3px; left:3px; right:3px; height:4px; background:linear-gradient(90deg,#ffb346,#f1264d); border-radius:80% 10% 70% 20%; }
      #mgkExportUI .mgk-footer-buttons { display:grid; gap:9px; min-width:0; }
      #mgkExportUI .mgk-button { border-radius:999px; min-height:46px; justify-content:center; text-align:center; color:#fff; font:800 13px/1.25 system-ui; padding:11px 15px; cursor:pointer; white-space:normal; }
      #mgkExportUI .mgk-button:not(.mgk-secondary) { background:linear-gradient(155deg,#ff962d 0%,#e83e22 46%,#d90043 100%); border:1px solid #ff894d; box-shadow:0 5px 16px #db22412b; }
      #mgkExportUI .mgk-button.mgk-secondary { background:#2c2445; border:1px solid #504466; }
      #mgkExportUI .mgk-footer-buttons .mgk-button { text-transform:uppercase; letter-spacing:.045em; }
      #mgkExportUI #mgkExportDeckBtn { min-height:52px; }
      #mgkExportUI button:disabled { opacity:.5; cursor:wait; }
      #mgkFab { background:linear-gradient(155deg,#ff982d,#e03c20 50%,#d60042); border-color:#ff9d59; box-shadow:0 7px 22px #0006; }
      #mgkFab::before { background:linear-gradient(90deg,#82204f,#b7154e 58%,#d51458); }
      #mgkFab.mgk-quick-busy::before { background:linear-gradient(90deg,#82204f,#b7154e 58%,#d51458); }
      @media(max-width:600px),(pointer:coarse) {
        #mgkExportUI.mgk-native-skin { width:100% !important; max-width:100% !important; padding:0 !important; border-radius:20px; }
        #mgkExportUI .mgk-controls { padding:0 12px; }
        #mgkExportUI .mgk-section { padding:12px; }
        #mgkExportUI .mgk-ship-header { padding:15px 13px 8px; }
        #mgkExportUI .mgk-header-meta { padding:0 13px 8px; }
        #mgkExportUI .mgk-ship-footer { padding:14px 12px 18px; gap:11px; }
        #mgkExportUI .mgk-footer-buttons .mgk-button { padding:10px; font-size:12px; }
      }

      /* Inline action above the deck header. Never show a floating export button. */
      #mgkExportInline { box-sizing:border-box; display:flex; flex-direction:column; align-items:stretch; gap:8px; width:100%; max-width:100%; min-width:0; margin:12px auto 16px; flex:0 0 auto; align-self:stretch; grid-column:1/-1; }
      #mgkExportInline #mgkFab { position:relative; inset:auto; z-index:auto; width:100%; max-width:none; min-width:0; min-height:56px; padding:12px 18px; box-shadow:0 4px 14px #0003; }
      #mgkExportInline #mgkFab:hover { transform:translateY(-2px); }
      #mgkExportInline #mgkQuickStatus { position:static; z-index:auto; width:100%; max-width:none; box-shadow:none; }
      #mgkExportInline[hidden] { display:none !important; }
      @media(max-width:600px),(pointer:coarse) {
        #mgkExportInline #mgkFab, #mgkExportInline #mgkQuickStatus { max-width:none; }
        body > #mgkFab { width:min(190px,calc(100vw - 24px)); min-height:50px; font-size:15px; padding:9px 14px; }
        body > #mgkFab .mgk-fab-hint { font-size:10px; }
      }


      /* Toolkit import panels share the export skin. */
      #mgkExportUI .mgk-direction-tabs { margin-bottom:8px; }
      #mgkExportUI #mgkContentTabs { margin-bottom:14px; }
      #mgkExportUI #mgkContentTabs button { min-height:40px; font-size:14px; }

      #mgkExportUI .mgk-imp-link { display:flex; align-items:center; justify-content:center; text-decoration:none; text-align:center; }
      /* Vocabulary export shares the shipping skin, with scoped mobile controls. */
      #mgkExportUI .mgk-tab-panel { min-width:0; }
      #mgkExportUI .mgk-export-tabs { position:relative; isolation:isolate; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; padding:4px; margin:0 18px 14px; border:1px solid #514164; border-radius:16px; background:linear-gradient(145deg,#2c2442,#1e192e); }
      #mgkExportUI .mgk-tab-indicator { position:absolute; z-index:-1; inset:4px auto 4px 4px; width:calc(50% - 6px); border-radius:12px; background:linear-gradient(145deg,#ff982d,#e83e22 55%,#d90043); box-shadow:0 3px 12px #dc31544d; transition:transform .23s cubic-bezier(.2,.8,.2,1); pointer-events:none; }
      #mgkExportUI .mgk-export-tabs[data-active=wordlists] .mgk-tab-indicator { transform:translateX(calc(100% + 4px)); }
      #mgkExportUI .mgk-export-tabs button { position:relative; min-width:0; min-height:46px; border:0; border-radius:12px; padding:9px 5px; background:transparent!important; color:#c8bfdc; font:750 15px/1.2 system-ui; cursor:pointer; transition:color .18s ease; }
      #mgkExportUI .mgk-export-tabs button span { margin-right:4px; }
      #mgkExportUI .mgk-export-tabs button[aria-selected=true] { color:#fff; }
      #mgkExportUI .mgk-export-tabs button:focus-visible { outline:2px solid #ffbc80; outline-offset:1px; }
      #mgkExportUI[data-theme=light] .mgk-export-tabs { background:linear-gradient(145deg,#f6e8ed,#efdfec); border-color:#d5b9cd; }
      #mgkExportUI[data-theme=light] .mgk-export-tabs button:not([aria-selected=true]) { color:#59465f; }
      @media(max-width:600px),(pointer:coarse) { #mgkExportUI .mgk-export-tabs { margin:0 12px 12px; } }
      @media(prefers-reduced-motion:reduce) { #mgkExportUI .mgk-tab-indicator,#mgkExportUI .mgk-export-tabs button { transition:none; } }
      #mgkExportUI .mgk-word-refresh { justify-self:start; min-height:36px; }
      #mgkWordCategories { display:grid; gap:5px; }
      #mgkExportUI .mgk-word-category { min-height:60px; padding:10px; margin:0; }
      #mgkExportUI .mgk-word-label { display:grid; flex:1; min-width:0; gap:3px; }
      #mgkExportUI .mgk-word-label strong { font-size:15px; line-height:1.2; }
      #mgkExportUI .mgk-word-label small { font-size:11px; color:var(--text-secondary); font-weight:500; line-height:1.3; }
      #mgkExportUI .mgk-word-count { flex:none; text-align:right; font-size:13px; font-weight:800; font-variant-numeric:tabular-nums; color:#ffb36b; }
      #mgkExportUI .mgk-word-summary { background:linear-gradient(145deg,#392440,#241c34); border-color:#79516a; gap:4px; }
      #mgkExportUI .mgk-word-total { font-size:clamp(23px,6vw,32px); font-weight:850; letter-spacing:-.7px; color:var(--text-primary); line-height:1.15; }
      #mgkExportUI[data-theme=light] .mgk-word-summary { background:linear-gradient(145deg,#fff1e0,#f6dce9); border-color:#d6a5a9; }
      #mgkExportUI[data-theme=light] .mgk-word-count { color:#a83832; }
      #mgkExportUI #mgkWordDownload { min-height:52px; }

      /* Theme preference is scoped to the exporter, not the host page or Anki cards. */
      #mgkExportUI .mgk-theme-row { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:0 20px 14px; }
      #mgkExportUI .mgk-theme-row label { font-size:12px; font-weight:700; color:#c8bfdc; }
      #mgkExportUI #mgkTheme { width:132px; min-height:40px; font-size:13px; }
      #mgkModalBackdrop[data-theme=light] { --primary-bg:#fffaf5; --secondary-bg:#f4e9ef; --border:#d9c6d6; --border-hover:#b87989; --text-primary:#342339; --text-secondary:#59465f; --text-muted:#756478; --accent:#ad3b29; --accent-secondary:#c52152; background:#271d366b; }
      #mgkExportUI[data-theme=light] { color-scheme:light; color:#342339; background:radial-gradient(ellipse at 100% 0%,#ffdec6 0%,transparent 25%),radial-gradient(ellipse at 0% 100%,#f6d1de 0%,transparent 26%),#fff9f5; border-color:#dccbd9; scrollbar-color:#c49cae transparent; }
      #mgkExportUI[data-theme=light] .mgk-ship-header { background:radial-gradient(ellipse at 100% -90%,#ffac62 0%,#f3a5ab 26%,transparent 67%); }
      #mgkExportUI[data-theme=light] .mgk-brand h3 { color:#342339; }
      #mgkExportUI[data-theme=light] :is(.mgk-brand span,.mgk-credit,.mgk-small,.mgk-theme-row label) { color:#59465f; }
      #mgkExportUI[data-theme=light] .mgk-help { color:#6c586f; }
      #mgkExportUI[data-theme=light] .mgk-close { color:#50364f; border-color:#dfc7d7; background:#fff8f5; }
      #mgkExportUI[data-theme=light] .mgk-section { background:linear-gradient(145deg,#fffdfa,#f7eef4); border-color:#dfcedb; }
      #mgkExportUI[data-theme=light] .mgk-section h4 { color:#39273e; }
      #mgkExportUI[data-theme=light] :is(.mgk-section-icon,.mgk-chevron,.mgk-deck-lang,.mgk-text-button) { color:#a83832; }
      #mgkExportUI[data-theme=light] :is(.mgk-input,#mgkLanguageFilter,.mgk-search) { background:#fffdfa !important; color:#38283d !important; border-color:#cdb8cb !important; }
      #mgkExportUI[data-theme=light] select.mgk-input { background:#fffdfa url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 16 16'%3E%3Cpath d='M3 6l5 5 5-5' fill='none' stroke='%2359465f' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat right 12px center !important; }
      #mgkExportUI[data-theme=light] select option { color:#38283d; background:#fffdfa; }
      #mgkExportUI[data-theme=light] :is(.mgk-input,.mgk-search input)::placeholder { color:#756478; }
      #mgkExportUI[data-theme=light] :is(button,input,select):focus-visible { outline-color:#b64837; }
      #mgkExportUI[data-theme=light] .mgk-input:focus { border-color:#b64837 !important; }
      #mgkExportUI[data-theme=light] input[type=checkbox] { accent-color:#b83c45; }
      #mgkExportUI[data-theme=light] :is(.mgk-checkrow,.mgk-switchrow,.mgk-merge) { color:#49364e; }
      #mgkExportUI[data-theme=light] .mgk-deck-toggle { background:linear-gradient(135deg,#fff7ed,#f9eaf1); border-color:#dc805d; color:#5b3348; }
      #mgkExportUI[data-theme=light] #mgkSelectedBadge { color:#6c586f; }
      #mgkExportUI[data-theme=light] .has-selection #mgkSelectedBadge { color:#732a44; }
      #mgkExportUI[data-theme=light] .mgk-search input { color:#38283d; background:transparent; }
      #mgkExportUI[data-theme=light] #mgkDeckList { background:#faf3f6 !important; border-color:#ddc8d6 !important; }
      #mgkExportUI[data-theme=light] .mgk-list-inner-item { background:#fffdfa; color:#38283d; }
      #mgkExportUI[data-theme=light] .mgk-list-inner-item:hover { border-color:#d6a5a9; }
      #mgkExportUI[data-theme=light] .mgk-list-inner-item.selected { background:linear-gradient(135deg,#ffe6d2,#f8d9e3); border-color:#d68b80; color:#71283c; }
      #mgkExportUI[data-theme=light] .mgk-deck-empty { color:#6c586f; }
      #mgkExportUI[data-theme=light] .mgk-checkbox .mgk-toggle-track { background:linear-gradient(145deg,#bca6c8,#9780ac 55%,#79648e); border-color:#877198; box-shadow:inset 0 2px 5px #68507e33; }
      #mgkExportUI[data-theme=light] .mgk-checkbox .mgk-toggle-knob { background:linear-gradient(145deg,#fffdfa,#e7d8ed); box-shadow:0 2px 5px #654c7955; }
      #mgkExportUI[data-theme=light] .mgk-checkbox input:checked ~ .mgk-toggle-track { border-color:#da684e; box-shadow:0 0 10px #ed42613b; }
      #mgkExportUI[data-theme=light] .mgk-checkbox input:checked ~ .mgk-toggle-track .mgk-toggle-knob { background:linear-gradient(145deg,#fff8eb,#ffcdad); }
      #mgkExportUI[data-theme=light] .mgk-status { background:#f6edf2; border-color:#dfcbd8; color:#49364e !important; }
      #mgkExportUI[data-theme=light] .mgk-status[data-tone=success] { background:#e2f5eb; border-color:#9fcdb7; color:#176147 !important; }
      #mgkExportUI[data-theme=light] .mgk-status[data-tone=success]::before { background:#237a59; color:#fff; }
      #mgkExportUI[data-theme=light] .mgk-status[data-tone=error] { background:#fde8ec; border-color:#e4a5b1; color:#982941 !important; }
      #mgkExportUI[data-theme=light] .mgk-status[data-tone=warning] { background:#fff0d9; border-color:#e8bc83; color:#854019 !important; }
      #mgkExportUI[data-theme=light] .mgk-ship-footer { background:radial-gradient(ellipse at 0% 130%,#f3a1a7 0%,#f5d3df 30%,transparent 65%); }
      #mgkExportUI[data-theme=light] .mgk-version { color:#552b47; text-shadow:0 2px 8px #d494a440; }
      #mgkExportUI[data-theme=light] .mgk-button.mgk-secondary { background:linear-gradient(145deg,#fffaf5,#eee0ec); border-color:#d1b8cc; color:#50364f; }
      #mgkExportUI[data-theme=light] .mgk-button:not(.mgk-secondary) { background:linear-gradient(155deg,#bd4a14,#c52e30 50%,#b80b49); border-color:#cc6944; }
      #mgkExportUI[data-theme=light] :is(#mgkProgressLabel,#mgkProgressPercent) { color:#59465f !important; }
      #mgkExportUI[data-theme=light] #mgkProgressContainer > div:last-child { background:#e6d6e2 !important; }
      #mgkQuickStatus[data-theme=light] { background:#fff8f5; color:#38283d; box-shadow:0 6px 24px #4e29432b; }
      @media(max-width:600px),(pointer:coarse) { #mgkExportUI .mgk-theme-row { padding:0 13px 12px; } }

      @media(prefers-reduced-motion:reduce) { #mgkExportUI *,#mgkExportUI *::before,#mgkExportUI *::after { transition:none !important; animation:none !important; } }
    `;
    document.head.appendChild(styles);
  },

  isMemoryPage: () => {
    const path = location.pathname.toLowerCase();
    return path === '/' || path.includes('memory') || !!document.querySelector('main.MIGAKU-SRS, button.HomePlusButton__button, button[aria-label="ID:HomePlusButton.open"]');
  },

  // Locate the actual visible deck-list header without depending on a particular Vue class.
  // Match exact text rather than inserting next to an unrelated deck or action button.
  findDeckHeader() {
    const root = document.querySelector('main.MIGAKU-SRS') || document.querySelector('main') || document.body;
    const isHeading = el => {
      if (!el || !el.isConnected || !root.contains(el) || el.closest('#mgkExportInline, #mgkModalBackdrop, [hidden], [aria-hidden="true"]')) return false;
      if (el.closest('button, a, [role="button"], input, select')) return false;
      if (el.textContent.replace(/\s+/g,' ').trim().toLowerCase() !== 'all decks') return false;
      const r=el.getBoundingClientRect();
      return r.width>0 && r.height>0 && getComputedStyle(el).visibility==='visible';
    };
    let heading=UI.deckHeader;
    if (!isHeading(heading)) {
      heading=Array.from(root.querySelectorAll('h1,h2,h3,h4,[role="heading"]')).find(isHeading);
      if (!heading) heading=Array.from(root.querySelectorAll('span,div,p,strong')).find(el=>el.childElementCount<=1 && isHeading(el));
      UI.deckHeader=heading || null;
    }
    if (!heading) return null;
    // Include the sort/search controls if they share a compact header row.
    let anchor=heading;
    for (let i=0;i<4;i++) {
      const parent=anchor.parentElement;
      if (!parent || parent===root || parent===document.body) break;
      const rect=parent.getBoundingClientRect(), st=getComputedStyle(parent);
      if (rect.height>Math.max(108,heading.getBoundingClientRect().height+48)) break;
      const siblings=Array.from(parent.children).filter(el=>el!==anchor && el.id!=='mgkExportInline');
      const row=(st.display.includes('flex') && st.flexDirection.startsWith('row')) || st.display.includes('grid');
      if (!siblings.length || (row && siblings.every(el=>el.getBoundingClientRect().height<=80))) anchor=parent;
      else break;
    }
    return anchor.parentElement ? anchor : null;
  },

  // Mount only alongside the actual visible deck header. Never float on the loading screen.
  ensureExportFallback: () => {
    if (!document.body) return;
    const anchor=UI.isMemoryPage() ? UI.findDeckHeader() : null;
    let button=document.getElementById(CONFIG.FAB_ID) || UI.exportButton;
    let host=document.getElementById('mgkExportInline') || UI.inlineExportHost;
    const status=document.getElementById('mgkQuickStatus') || UI.quickStatusElement;
    if (!anchor) {
      if (host?.isConnected) host.remove();
      if (button?.isConnected) button.remove();
      if (status?.isConnected) status.remove();
      return;
    }
    if (!button) {
      button=document.createElement('button');
      button.id=CONFIG.FAB_ID;
      button.type='button';
      button.innerHTML='<span class="mgk-fab-title">Migaku Exporter</span><span class="mgk-fab-hint">Hold 0.5s · Quick Export</span>';
      button.title='Tap for settings; hold 0.5 seconds to export new or edited cards';
      button.setAttribute('aria-label','Migaku Exporter. Tap for settings or hold half a second for Quick Export. Keyboard: Shift+Enter for Quick Export.');
      UI.bindExportGesture(button);
      UI.setQuickBusy(QuickExport.quickActive,button);
      UI.exportButton=button;
    }
    if (!host) {
      host=document.createElement('div'); host.id='mgkExportInline'; UI.inlineExportHost=host;
    }
    if (host.parentElement!==anchor.parentElement || host.nextElementSibling!==anchor) anchor.before(host);
    if (button.parentElement!==host) host.prepend(button);
    if (status && status.parentElement!==host) host.append(status);
    if (host.hidden) host.hidden=false;
    if (button.hidden) button.hidden=false;
  },

  // Explicit touch handling avoids Firefox's native long-press/context menu and synthetic clicks.
  // Mouse/pen use pointer capture; keyboard activation remains available.
  bindExportGesture(button) {
    const HOLD_MS = 500, MOVE_LIMIT = 12;
    let active = null, timer = null, suppressClickUntil = 0;
    const stopTimer = () => { if (timer !== null) clearTimeout(timer); timer = null; };
    const busy = () => QuickExport.busy || QuickExport.quickActive;
    const invoke = () => { void QuickExport.run(); };
    const cancel = () => {
      stopTimer(); active = null; button.classList.remove('mgk-holding');
      suppressClickUntil = performance.now() + 1000;
    };
    const trigger = () => {
      if (!active || active.fired || busy()) return;
      stopTimer(); active.fired = true;
      suppressClickUntil = performance.now() + 1000;
      button.classList.remove('mgk-holding');
      invoke();
    };
    const begin = (kind, id, x, y) => {
      if (busy() || active) return false;
      active = {kind, id, x, y, start:performance.now(), fired:false};
      button.classList.add('mgk-holding');
      timer = setTimeout(trigger, HOLD_MS);
      return true;
    };
    const move = (kind,id,x,y) => {
      if (active?.kind === kind && active.id === id && !active.fired && Math.hypot(x-active.x,y-active.y)>MOVE_LIMIT) cancel();
    };
    const finish = (kind,id) => {
      if (active?.kind !== kind || active.id !== id) return;
      // A busy event loop can delay the timer. Honor a completed hold on release too.
      if (!active.fired && performance.now()-active.start >= HOLD_MS) trigger();
      const tap = !active.fired && !busy();
      cancel();
      if (tap) UI.showMainModal();
    };
    button.addEventListener('touchstart', e => {
      if (e.cancelable) e.preventDefault(); e.stopPropagation();
      if (e.touches.length !== 1) { cancel(); return; }
      const t=e.changedTouches[0]; if (t) begin('touch',t.identifier,t.clientX,t.clientY);
    }, {passive:false});
    button.addEventListener('touchmove', e => {
      if (e.cancelable) e.preventDefault(); e.stopPropagation();
      if (e.touches.length !== 1) { cancel(); return; }
      for (const t of e.changedTouches) move('touch',t.identifier,t.clientX,t.clientY);
    }, {passive:false});
    button.addEventListener('touchend', e => {
      if (e.cancelable) e.preventDefault(); e.stopPropagation();
      for (const t of e.changedTouches) finish('touch',t.identifier);
    }, {passive:false});
    button.addEventListener('touchcancel', e => { if(active?.kind==='touch') cancel(); });
    button.addEventListener('pointerdown', e => {
      if(e.pointerType==='touch' || e.button!==0 || !e.isPrimary) return;
      e.stopPropagation();
      if (begin('pointer',e.pointerId,e.clientX,e.clientY)) {
        try { button.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });
    button.addEventListener('pointermove', e => move('pointer',e.pointerId,e.clientX,e.clientY));
    button.addEventListener('pointerup', e => {
      if(e.pointerType!=='touch') { e.stopPropagation(); finish('pointer',e.pointerId); }
    });
    for (const ev of ['pointercancel','lostpointercapture','pointerleave']) button.addEventListener(ev,e=>{
      if(active?.kind==='pointer' && active.id===e.pointerId && (ev!=='pointerleave'||!button.hasPointerCapture(e.pointerId))) cancel();
    });
    button.addEventListener('contextmenu', e => { e.preventDefault(); e.stopPropagation(); });
    button.addEventListener('dragstart', e => e.preventDefault());
    button.addEventListener('keydown', e => {
      if(e.key==='Enter' && e.shiftKey) { e.preventDefault(); e.stopPropagation(); if(!e.repeat&&!busy()) invoke(); }
    });
    button.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      // Physical tap/hold is handled above; only keyboard/assistive clicks are left.
      if (e.detail===0 && !busy() && !active && performance.now()>=suppressClickUntil) UI.showMainModal();
    });
  },

  quickStatusTimer: null,
  showQuickStatus(text, color, final = false) {
    let el = document.getElementById('mgkQuickStatus');
    if (!el) { el=UI.quickStatusElement || document.createElement('div'); el.id='mgkQuickStatus'; el.setAttribute('role','status'); el.setAttribute('aria-live','polite'); UI.quickStatusElement=el; document.getElementById('mgkExportInline')?.appendChild(el); }
    el.dataset.theme = document.getElementById(CONFIG.MODAL_ID)?.dataset.theme || 'dark';
    clearTimeout(UI.quickStatusTimer);
    el.hidden=false; el.textContent=text; el.style.borderColor=color||'#f59e0b';
    if(final) UI.quickStatusTimer=setTimeout(()=>{el.hidden=true;},9000);
  },
  setQuickBusy(busy, button = document.getElementById(CONFIG.FAB_ID)) {
    if (!button) return;
    button.classList.toggle('mgk-quick-busy',busy);
    button.setAttribute('aria-disabled',String(busy));
    const title=button.querySelector('.mgk-fab-title'), hint=button.querySelector('.mgk-fab-hint');
    if(title) title.textContent=busy?'Quick Export…':'Migaku Exporter';
    if(hint) hint.textContent=busy?'Preparing your APKG':'Hold 0.5s · Quick Export';
  },

  ensureLauncherIntegration: () => {
    if (UI.launcherObserver) return;
    let scheduled = false;
    const refresh = () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        scheduled = false;
        UI.ensureExportFallback();
      });
    };
    document.addEventListener('click', () => {
      refresh();
      setTimeout(refresh, 150);
    }, true);
    UI.launcherObserver = new MutationObserver(refresh);
    UI.launcherObserver.observe(document.body, { childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:['class','hidden','aria-hidden','aria-expanded'] });
    refresh();
  },

  createMainUI: () => {
    UI.injectStyles();

    if (
      !Utils.safeGetElement("mgkModalBackdrop") ||
      !Utils.safeGetElement(CONFIG.MODAL_ID)
    ) {
      UI.createExportModal();
    }

    UI.ensureLauncherIntegration();
  },

  createExportModal: () => {
    const backdrop = document.createElement("div");
    backdrop.className = "mgk-modal-backdrop";
    backdrop.id = "mgkModalBackdrop";
    backdrop.style.display = "none";

    const modal = document.createElement("div");
    modal.className = "mgk-modal";
    modal.id = CONFIG.MODAL_ID;

    modal.innerHTML = `
      <header class="mgk-ship-header">
        <div class="mgk-brand"><svg viewBox="0 0 42 36" aria-hidden="true"><defs><linearGradient id="mgkBrandGradient" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffb343"/><stop offset="1" stop-color="#e91650"/></linearGradient></defs><path d="M6 28L14 9L22 23L29 10L36 27" fill="none" stroke="url(#mgkBrandGradient)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></svg><div><h3>Ultimate Migaku Exporter</h3><span>Migaku Memory → Anki · Vocabulary tools</span></div></div>
        <button id="mgkCloseBtn" class="mgk-close" type="button" aria-label="Close exporter">×</button>
      </header>
      <div class="mgk-header-meta"><div class="mgk-credit">Made by Armand3743<a id="umetHelpLink" href="https://github.com/Armand3743/Ultimate-Migaku-Exporter/issues" target="_blank" rel="noopener noreferrer" style="display:block;color:inherit;text-decoration:underline;text-underline-offset:2px;margin-top:3px" aria-label="Help or report a bug on GitHub">Help / report a bug ↗</a></div></div>
      <div class="mgk-theme-row"><label for="mgkTheme">Appearance</label><select class="mgk-input" id="mgkTheme"><option value="dark">Dark</option><option value="light">Light</option><option value="system">System</option></select></div>
      <div class="mgk-export-tabs mgk-direction-tabs" id="mgkDirectionTabs" data-active="decks" role="tablist" aria-label="Export or import guide">
        <span class="mgk-tab-indicator" aria-hidden="true"></span><button id="mgkDirectionExport" type="button" role="tab" aria-selected="true" tabindex="0">↑ Export</button><button id="mgkDirectionImport" type="button" role="tab" aria-selected="false" tabindex="-1">↓ Import guide</button>
      </div>
      <div class="mgk-export-tabs" id="mgkContentTabs" role="tablist" aria-label="Data type">
        <span class="mgk-tab-indicator" aria-hidden="true"></span>
        <button id="mgkExportDeckTab" type="button" role="tab" aria-selected="true" aria-controls="mgkDeckPanel" tabindex="0"><span aria-hidden="true">▤</span> Decks</button>
        <button id="mgkExportWordlistBtn" type="button" role="tab" aria-selected="false" aria-controls="mgkWordlistPanel" tabindex="-1"><span aria-hidden="true">☷</span> Wordlists</button>
      </div>
      <div id="mgkDeckPanel" class="mgk-tab-panel" role="tabpanel" aria-labelledby="mgkExportDeckTab">
      <div class="mgk-controls">
        <section class="mgk-section" id="mgkDeckSection">
          <h4><span class="mgk-section-icon" aria-hidden="true">▤</span> Deck selection</h4>
          <label for="mgkLanguageFilter" class="mgk-small">Language</label>
          <select id="mgkLanguageFilter" class="mgk-input"><option value="">All Languages</option></select>
          <button type="button" id="mgkDeckToggle" class="mgk-deck-toggle" aria-expanded="false" aria-controls="mgkDeckPicker"><span aria-hidden="true">⌕</span><span id="mgkSelectedBadge">Search or select a deck…</span><span class="mgk-chevron" aria-hidden="true">⌄</span></button>
          <div id="mgkDeckPicker" hidden>
            <div class="mgk-search"><span aria-hidden="true">⌕</span><input id="mgkDeckSearch" type="search" placeholder="Search decks…" autocomplete="off" aria-label="Search decks"></div>
            <div class="mgk-deck-toolbar"><button type="button" id="mgkSelectVisible" class="mgk-text-button">Select shown</button><button type="button" id="mgkClearDecks" class="mgk-text-button">Clear all</button></div>
            <div id="mgkDeckList" class="mgk-list" role="group" aria-label="Available decks"></div>
            <button type="button" id="mgkDeckDone" class="mgk-button mgk-secondary mgk-done">Done</button>
          </div>
          <input type="hidden" id="mgkDeckSelectHidden">
          <label class="mgk-small" for="mgkDestinationDeck">Destination Anki deck</label>
          <input id="mgkDestinationDeck" class="mgk-input" type="text" placeholder="Default" autocomplete="off">
          <div class="mgk-small mgk-help">Exact deck name, or Parent::Child for a subdeck.</div>
        </section>
        <section class="mgk-section">
          <h4><span class="mgk-section-icon" aria-hidden="true">ϟ</span> Export settings</h4>
          <label class="mgk-small" for="mgkPerformanceMode">Export performance</label>
          <select id="mgkPerformanceMode" class="mgk-input"><option value="saver">Battery saver · up to 3 workers</option><option value="balanced">Balanced · up to 5 workers</option><option value="turbo" selected>Turbo · adaptive up to 12 workers</option><option value="maximum">Maximum · adaptive up to 20 workers</option></select>
          <label class="mgk-small" for="mgkIncrementalMode">Export selection</label>
          <select id="mgkIncrementalMode" class="mgk-input"><option value="changes">New or edited cards only</option><option value="all">All cards (force full export)</option></select>
          <div class="mgk-small mgk-help">Use All cards if a previous transfer fails. Export history is local to this browser.</div>
        </section>
        ${FrequencyOrder.markup('mgkDeckFreq')}
        <section class="mgk-section">
          <h4><span class="mgk-section-icon" aria-hidden="true">◇</span> Custom Anki tags</h4>
          <input id="mgkCustomTags" class="mgk-input" type="text" placeholder="Anime::SAO Japanese" autocomplete="off" aria-label="Custom Anki tags">
          <label class="mgk-checkrow"><input id="mgkAutoTags" type="checkbox" checked><span>Automatic Migaku, source deck, language, type and mining date tags</span></label>
        </section>
        <section class="mgk-section">
          <h4><span class="mgk-section-icon" aria-hidden="true">↓</span> Delivery</h4>
          <select id="mgkDeliveryMode" class="mgk-input" aria-label="Delivery"><option value="download">Download APKG</option><option value="share">Share / Open in Anki (if supported)</option></select>
        </section>
        <section class="mgk-section">
          <h4><span class="mgk-section-icon" aria-hidden="true">あ</span> Japanese card front</h4>
          <select id="mgkCardMode" class="mgk-input" aria-label="Japanese card front" aria-describedby="mgkCardModeHint"><option value="auto">Auto (source type / sentence reading)</option><option value="sentence-reading">Sentence · reading</option><option value="vocab-reading">Vocab · reading</option><option value="sentence-audio">Sentence · listening</option><option value="vocab-audio">Vocab · listening</option></select>
          <div id="mgkCardModeHint" class="mgk-small mgk-help">
            <div>Change the card front anytime in Anki: open <strong>Edit note</strong> on desktop or mobile, then set:</div>
            <div><strong>Is Vocabulary Card:</strong> 1 = vocabulary; empty = sentence.</div>
            <div><strong>Is Audio Card:</strong> 1 = listening; empty = reading.</div>
            <div><strong>Both set to 1:</strong> vocabulary listening (word audio only). <strong>Both empty:</strong> sentence reading.</div>
            <div>Save changes. Leave disabled fields empty, not 0. Listening needs the corresponding audio. On desktop, <strong>Customize front of card</strong> is also available with the optional Migaku add-on.</div>
          </div>
        </section>
        <section class="mgk-section">
          <h4><span class="mgk-section-icon" aria-hidden="true">▱</span> Media &amp; file size</h4>
          <div class="mgk-switchrow"><label for="mgkIncludeImages">Include images</label><label class="mgk-checkbox"><input id="mgkIncludeImages" type="checkbox" checked aria-label="Include images"><span class="mgk-toggle-track"><span class="mgk-toggle-knob"></span></span></label></div>
          <div class="mgk-switchrow"><label for="mgkIncludeAudio">Include audio</label><label class="mgk-checkbox"><input id="mgkIncludeAudio" type="checkbox" checked aria-label="Include audio"><span class="mgk-toggle-track"><span class="mgk-toggle-knob"></span></span></label></div>
          <label class="mgk-small" for="mgkFileSizePreset">File size preset</label>
          <select id="mgkFileSizePreset" class="mgk-input"><option value="smaller">Smaller file size</option><option value="normal" selected>Normal</option><option value="better">Better quality</option><option value="custom">Custom</option></select>
          <div class="mgk-switchrow"><label for="mgkConvertMedia">Convert media</label><label class="mgk-checkbox"><input id="mgkConvertMedia" type="checkbox" aria-label="Convert media"><span class="mgk-toggle-track"><span class="mgk-toggle-knob"></span></span></label></div>
          <div class="mgk-quality-grid">
            <label class="mgk-small">Image max px<input id="mgkImageMaxDim" class="mgk-input" type="number" min="1" max="8192" value="1024"></label>
            <label class="mgk-small">Image quality<input id="mgkImageQuality" class="mgk-input" type="number" step="0.05" min="0.1" max="1" value="0.85"></label>
            <label class="mgk-small">Audio sample rate (Hz)<input id="mgkAudioSampleRate" class="mgk-input" type="number" min="8000" max="192000" step="1" value="22050"></label>
            <label class="mgk-small">Max media size (MB)<input id="mgkMaxMediaSize" class="mgk-input" type="number" min="0.1" max="1024" step="any" value="10"></label>
          </div>
          <div class="mgk-small mgk-help">Japanese syntax is always preserved. Editing media values selects Custom.</div>
        </section>
        <section class="mgk-section mgk-merge"><h4><span class="mgk-section-icon" aria-hidden="true">∞</span> <label for="mgkMergeSelected">Merge decks</label></h4><label class="mgk-checkbox"><input id="mgkMergeSelected" type="checkbox" aria-label="Merge decks"><span class="mgk-toggle-track"><span class="mgk-toggle-knob"></span></span></label></section>
        <div id="mgkDeliveryPanel" hidden class="mgk-section"></div>
        <div id="mgkMigrationPanel" hidden class="mgk-section"></div>
        <div id="mgkexporterStatusMessage" class="mgk-status" role="status" aria-live="polite">Ready</div>
      </div>
      <footer class="mgk-ship-footer">
        <div class="mgk-version" aria-label="Version 1.0.0">v1.0.0</div>
        <div class="mgk-footer-buttons"><button id="mgkExportDeckBtn" class="mgk-button" type="button">Export selected decks</button></div>
      </footer>
      </div>
    `;

    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);
    UI.setNativeSkin();
    UI.initTheme();
    UMETSupporter.mount(modal);
    WordlistExporter.mount(modal);
    FrequencyOrder.bind();
    ImportGuide.mount(modal);
    ToolkitNav.mount();
    const tabs=[document.getElementById('mgkExportDeckTab'),document.getElementById('mgkExportWordlistBtn')];
    tabs.forEach((tab,i)=>{
      tab.addEventListener('click',()=>UI.selectExportTab(i?'wordlists':'decks'));
      tab.addEventListener('keydown',e=>{
        if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return;
        e.preventDefault(); const next=e.key==='Home'?0:e.key==='End'?1:1-i;
        UI.selectExportTab(next?'wordlists':'decks'); tabs[next].focus();
      });
    });

    Utils.safeAddListener(
      Utils.safeGetElement("mgkCloseBtn"),
      "click",
      UI.hideMainModal
    );
    Utils.safeAddListener(backdrop, "click", (e) => {
      if (e.target === backdrop) UI.hideMainModal();
    });

    const preset = document.getElementById('mgkFileSizePreset');
    preset.addEventListener('change', () => {
      if (preset.value !== 'custom') UI.applyMediaPreset(preset.value);
    });
    for (const id of ['mgkConvertMedia','mgkImageMaxDim','mgkImageQuality','mgkAudioSampleRate','mgkMaxMediaSize']) {
      document.getElementById(id).addEventListener('input', () => { preset.value = 'custom'; });
    }
  },

  selectExportTab(name, animate=true) { ToolkitNav.select(ToolkitNav.mode,name,animate); },

  applyMediaPreset: (name) => {
    const preset = CONFIG.PRESETS[name];
    if (!preset) return;
    document.getElementById('mgkConvertMedia').checked = preset.enableImageConversion || preset.enableAudioConversion;
    for (const [id,value] of Object.entries({mgkImageMaxDim:preset.imageMaxDimension,mgkImageQuality:preset.imageQuality,mgkAudioSampleRate:preset.audioSampleRate,mgkMaxMediaSize:preset.maxMediaSizeMB})) document.getElementById(id).value=value;
  },

  // A same-URL history entry lets browser Back dismiss the modal before leaving Memory.
  // Never consume an entry belonging to Migaku; keep its existing history state intact.
  modalHistory: {token:null,url:null,pending:false,installed:false},
  installModalBack() {
    const nav=UI.modalHistory;
    if(nav.installed)return;
    nav.installed=true;
    window.addEventListener('popstate',()=>{
      const samePage=nav.url===location.href;
      if(nav.token && (history.state?.__umetModal!==nav.token || !samePage)){
        nav.token=null;nav.url=null;nav.pending=false;
        UI.hideMainModal({fromHistory:true});
      }else if(nav.pending){nav.pending=false;}
    });
  },
  pushModalHistory() {
    UI.installModalBack();
    const nav=UI.modalHistory;
    if(nav.pending || (nav.token && history.state?.__umetModal===nav.token && nav.url===location.href))return;
    try{
      const state=history.state;
      // Do not change the shape of another application's non-object history state.
      if(state!==null && (typeof state!=='object' || Array.isArray(state)))return;
      const token=globalThis.crypto?.randomUUID?.() || String(Date.now())+'-'+Math.random();
      history.pushState({...state,__umetModal:token},'',location.href);
      nav.token=token;nav.url=location.href;
    }catch(_){/* Explicit close still works if browser disallows pushState. */}
  },
  releaseModalHistory() {
    const nav=UI.modalHistory;
    if(nav.pending)return;
    if(nav.token && nav.url===location.href && history.state?.__umetModal===nav.token){
      nav.pending=true;
      try{history.back();return;}catch(_){nav.pending=false;}
    }
    nav.token=null;nav.url=null;
  },

  showMainModal: () => {
    const backdrop = Utils.safeGetElement("mgkModalBackdrop");
    const modal = Utils.safeGetElement(CONFIG.MODAL_ID);
    if (backdrop && modal && !UI.modalHistory.pending) {
      if (!globalSqlDbHandle) Utils.setStatus('Waiting for Migaku to load your decks…');
      const wasOpen=backdrop.style.display === "flex";
      backdrop.style.display = "flex";
      delete modal.dataset.umetClosing;
      if(!wasOpen) { WordlistExporter.needsRefresh=true; WordlistExporter.prewarm(); }
      UI.pushModalHistory();
      MigrationCleanup.render();
      UI.ensureExportFallback();
      requestAnimationFrame(() => { if(backdrop.style.display==='flex' && !UI.modalHistory.pending && !modal.dataset.umetClosing) modal.classList.add('show'); });
    }
  },

  hideMainModal: (options) => {
    const backdrop = Utils.safeGetElement("mgkModalBackdrop");
    const modal = Utils.safeGetElement(CONFIG.MODAL_ID);
    if (!modal || !backdrop || backdrop.style.display==='none') return;
    // Hide synchronously, before history traversal or resetting tab state.
    // Back and X feel immediate; no invisible overlay blocks the page for 400ms.
    modal.dataset.umetClosing='true';
    backdrop.style.display='none';
    modal.classList.remove('show');
    if(!options?.fromHistory) UI.releaseModalHistory();
    clearTimeout(WordlistExporter.warmTimer);
    WordlistExporter.close();
    UI.ensureExportFallback();
  },

  populateDeckListAndWire: (decks, currentLanguage) => {
    const byId = id => document.getElementById(id);
    const listEl=byId('mgkDeckList'), searchEl=byId('mgkDeckSearch'), language=byId('mgkLanguageFilter'), hidden=byId('mgkDeckSelectHidden'), badge=byId('mgkSelectedBadge'), toggle=byId('mgkDeckToggle'), picker=byId('mgkDeckPicker');
    if (!listEl || !searchEl || !badge || !toggle || !picker) return;
    const items=decks.filter(d=>!d.del).map(d=>({id:d.id,name:String(d.name || 'Unnamed deck'),lang:d.lang || ''}));
    const selected=new Set((Storage.loadSettings().lastExportIds || []).map(String).filter(id=>items.some(d=>String(d.id)===id)));
    language.replaceChildren(new Option('All Languages',''));
    for (const lang of [...new Set(items.map(d=>d.lang).filter(Boolean))].sort()) language.add(new Option(lang,lang,false,lang===currentLanguage));
    function update() {
      const names=items.filter(d=>selected.has(String(d.id))).map(d=>d.name);
      badge.textContent=names.length===0?'Search or select a deck…':names.length===1?names[0]:`${names.length} decks selected`;
      badge.title=names.join(', ');
      hidden.value=Array.from(selected).join(',');
      toggle.classList.toggle('has-selection',selected.size>0);
    }
    function visible() {
      const q=searchEl.value.trim().toLocaleLowerCase();
      return items.filter(d=>(!language.value || language.value===d.lang)&&d.name.toLocaleLowerCase().includes(q));
    }
    function render() {
      listEl.replaceChildren();
      const filtered=visible(), groups=new Map();
      if (!filtered.length) { const empty=document.createElement('p'); empty.className='mgk-deck-empty'; empty.textContent='No decks found'; listEl.append(empty); return; }
      for(const d of filtered) { const lang=d.lang||'Unknown'; if(!groups.has(lang)) groups.set(lang,[]); groups.get(lang).push(d); }
      for(const [lang,rows] of [...groups].sort(([a],[b])=>a.localeCompare(b))) {
        const heading=document.createElement('div'); heading.className='mgk-deck-lang'; heading.textContent=lang; listEl.append(heading);
        for(const deck of rows) {
          const id=String(deck.id), label=document.createElement('label'), box=document.createElement('input'), name=document.createElement('span');
          label.className='mgk-list-inner-item'; label.dataset.deckId=id; label.dataset.language=deck.lang;
          box.type='checkbox'; box.checked=selected.has(id); name.textContent=deck.name;
          label.classList.toggle('selected',box.checked); label.append(box,name);
          box.addEventListener('change',()=>{if(box.checked) selected.add(id); else selected.delete(id); label.classList.toggle('selected',box.checked); update();});
          listEl.append(label);
        }
      }
    }
    function setOpen(open) {
      picker.hidden=!open; toggle.setAttribute('aria-expanded',String(open));
      if(open) render();
      else if(picker.contains(document.activeElement)) toggle.focus({preventScroll:true});
    }
    toggle.onclick=()=>setOpen(picker.hidden);
    byId('mgkDeckDone').onclick=()=>setOpen(false);
    byId('mgkSelectVisible').onclick=()=>{visible().forEach(d=>selected.add(String(d.id))); render(); update();};
    byId('mgkClearDecks').onclick=()=>{selected.clear(); render(); update();};
    searchEl.oninput=render; language.onchange=render;
    picker.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault(); setOpen(false);}};
    render(); update(); setOpen(false);
    window.migakuDropdown={items,selected,selectAll:()=>{items.forEach(d=>selected.add(String(d.id)));render();update();},clear:()=>{selected.clear();render();update();}};
  },

  destroyUI() {
    // Remove only nodes owned by this exporter. Do not remove a Migaku
    // menu container merely because it contains an exporter action.
    for (const id of [CONFIG.FAB_ID,'mgkFabMenu','mgkExportToAnkiAction']) document.getElementById(id)?.remove();
    UI.inlineExportHost?.remove();
    UI.quickStatusElement?.remove();
    UI.exportButton=null; UI.inlineExportHost=null; UI.deckHeader=null; UI.quickStatusElement=null;
    UI.launcherObserver?.disconnect();
    UI.launcherObserver=null;
  },
};

// Refresh the exporter when the host page navigates.
function handleRouteChange() {
  UI.createMainUI();
  UI.ensureExportFallback();
  if (!UI.isMemoryPage() || (UI.modalHistory.token && UI.modalHistory.url!==location.href)) {
    UI.modalHistory.token=null;UI.modalHistory.url=null;UI.modalHistory.pending=false;
    UI.hideMainModal({fromHistory:true});
  }
}

let routeListenerInstalled = false;
function setupRouteListener() {
  if (routeListenerInstalled) return;
  routeListenerInstalled = true;
  const onNavigation = () => handleRouteChange();
  for (const event of ['popstate','hashchange']) window.addEventListener(event,onNavigation);
  for (const method of ['pushState','replaceState']) {
    const original = history[method];
    history[method] = function (...argumentsList) {
      const result = Reflect.apply(original,this,argumentsList);
      onNavigation();
      return result;
    };
  }
}

// Main init function
const QuickExport = {
  busy: false,
  quickActive: false,
  async run() {
    if (this.busy || this.quickActive) return;
    let saved;
    try { saved = Storage.loadSettings(); }
    catch (e) { UI.showQuickStatus('Could not read saved settings. Open the export menu and try again.', '#ef4444', true); return; }
    if (!saved.lastExportIds?.length || !saved.lastExportOptions) {
      UI.showMainModal();
      Utils.setStatus('Choose decks and export once to set up Quick Export.', '#f59e0b');
      UI.showQuickStatus('Export once to save your settings. Then hold for Quick Export.', '#f59e0b', true);
      return;
    }
    // Download immediately without opening settings or requesting Web Share.
    // Do not change the user's saved manual delivery preference or repeat a full export.
    this.quickActive = true;
    UI.setQuickBusy(true);
    UI.showQuickStatus('Quick Export started…', '#f59e0b');
    try {
      await this.execute(saved.lastExportIds, {...saved.lastExportOptions, incrementalMode:'changes', deliveryMode:'download', migrationCleanup:false}, true);
    } finally { this.quickActive=false; UI.setQuickBusy(false); }
  },
  async execute(ids, opts, quick = false) {
    if (this.busy) return;
    this.busy = true;
    const btn = document.getElementById('mgkExportDeckBtn');
    if (btn) btn.disabled = true;
    let db, text, color;
    try {
      Utils.setStatus('Reading current Migaku cards...', '#f59e0b');
      const raw = await DatabaseOps.loadRawSrsDatabaseBlob();
      if (!raw || !window._mgkSqlJs) throw new Error('Migaku database not ready. Refresh and try again.');
      db = new window._mgkSqlJs.Database(raw);
      const result = await ExportProcessor.buildApkgsForSelection(window._mgkSqlJs, db, ids, DatabaseOps.listDecks(db), {...opts,frequencyRanks:await FrequencyOrder.current()}, Storage.loadMappings());
      if (!quick) Storage.saveSettings({lastExportIds: ids, lastExportOptions: {...opts, incrementalMode:'changes'}});
      text = result.count ? `${result.count} card(s) sent to ${quick?'download':'download/share'}; ${result.skipped} unchanged skipped.` : `No new or edited cards (${result.skipped} unchanged). Choose All cards to export again.`;
      const warnings = (result.missing ? ` ${result.missing} card(s) missing media will be retried.` : '') + (!result.ledgerOK ? ' Could not save export history; cards may be offered again.' : '') + (result.migrationOK === false ? ' Could not save cleanup receipt; do not delete source cards.' : '') + (opts.migrationCleanup && result.count && result.migrationOK !== false ? ' Cleanup receipt saved. Verify in Anki first.' : '');
      const schedulingWarnings = result.srsWarnings?.length ? ' SRS audit: '+result.srsWarnings.join('; ')+'. Keep the APKG for diagnostics.' : '';
      text += warnings + schedulingWarnings; color = (warnings || schedulingWarnings) ? '#f59e0b' : '#10b981';
    } catch (e) {
      console.error('[MGK] Export failed', e);
      text = e.message || 'Export failed – see console'; color = '#ef4444';
    } finally {
      try { db?.close(); } finally { Progress.hide(); this.busy=false; if (btn) btn.disabled=false; }
    }
    Utils.setStatus(text, color);
    if (quick) UI.showQuickStatus(text, color, true);
  }
};

let globalSqlDbHandle = null;

// Form adapter: describe the settings once and read/write through a common
// schema. The same saved values and one-shot full-export policy are retained.
const ExportSettings = {
  defaults: {
    simpleMode:true,includeImages:true,includeAudio:true,keepSyntax:true,
    cardMode:'auto',destinationDeckName:'',
    incrementalMode: "changes", performanceMode: "turbo",
    customTags:'',autoTags:true,deliveryMode:'download',migrationCleanup:false,
    convertMedia:false,enableImageConversion:true,imageMaxDimension:1024,
    imageQuality:0.85,enableAudioConversion:true,audioSampleRate:22050,
    maxMediaSizeMB:10,mergeSelected:false,useTemplates:true,fileSizePreset:'normal'
  },
  controls: {
    includeImages:['mgkIncludeImages','check'],
    includeAudio:['mgkIncludeAudio','check'],
    cardMode:['mgkCardMode','text'],
    destinationDeckName:['mgkDestinationDeck','text'],
    incrementalMode:['mgkIncrementalMode','text'],
    performanceMode:['mgkPerformanceMode','text'],
    customTags:['mgkCustomTags','text'],
    autoTags:['mgkAutoTags','check'],
    deliveryMode:['mgkDeliveryMode','text'],
    convertMedia:['mgkConvertMedia','check'],
    imageMaxDimension:['mgkImageMaxDim','integer'],
    imageQuality:['mgkImageQuality','number'],
    audioSampleRate:['mgkAudioSampleRate','integer'],
    maxMediaSizeMB:['mgkMaxMediaSize','number'],
    mergeSelected:['mgkMergeSelected','check']
  },
  restore() {
    const saved = {...this.defaults,...Storage.loadSettings()};
    for (const [key,[id,kind]] of Object.entries(this.controls)) {
      const field = document.getElementById(id);
      if (!field) continue;
      if (kind==='check') field.checked = Boolean(saved[key]);
      else {
        const value = saved[key] ?? this.defaults[key];
        field.value = value;
        if (field.tagName==='SELECT' && field.value==='') field.value = this.defaults[key];
      }
    }
    const selected = saved.simpleMode===false ? 'custom' : saved.fileSizePreset;
    const preset = selected==='custom' || Object.hasOwn(CONFIG.PRESETS,selected) ? selected : 'normal';
    document.getElementById('mgkFileSizePreset').value = preset;
    if (preset!=='custom') UI.applyMediaPreset(preset);
  },
  collect() {
    const form = {};
    for (const [key,[id,kind]] of Object.entries(this.controls)) {
      const field = document.getElementById(id);
      if (!field) {form[key]=this.defaults[key];continue;}
      if (kind==='check') form[key]=field.checked;
      else if (kind==='number'||kind==='integer') form[key]=Number(field.value);
      else form[key]=field.value;
    }
    const rawDestination = form.destinationDeckName;
    form.destinationDeckName = AnkiBuilder.normalizeDeckName(rawDestination);
    const selected = document.getElementById('mgkFileSizePreset')?.value || 'normal';
    const custom = selected==='custom';
    let media;
    if (custom) {
      for (const [id,kind] of Object.values(this.controls)) {
        if (kind!=='number' && kind!=='integer') continue;
        const field = document.getElementById(id);
        if (!field?.value || !field.checkValidity() || !Number.isFinite(Number(field.value))) {
          field?.reportValidity();
          throw new Error('Check the custom media quality values.');
        }
      }
      media = {
        convertMedia:form.convertMedia,enableImageConversion:true,
        imageMaxDimension:Math.trunc(form.imageMaxDimension),imageQuality:form.imageQuality,
        enableAudioConversion:true,audioSampleRate:Math.trunc(form.audioSampleRate),
        maxMediaSizeMB:form.maxMediaSizeMB || 10
      };
    } else {
      const {label,...preset} = CONFIG.PRESETS[selected] || CONFIG.PRESETS.normal;
      media = {...preset,convertMedia:preset.enableImageConversion||preset.enableAudioConversion};
    }
    const {maxMediaSizeMB,...conversion} = media;
    const options = {
      includeMedia:form.includeImages||form.includeAudio,
      includeImages:form.includeImages,includeAudio:form.includeAudio,keepSyntax:true,
      cardMode:form.cardMode||'auto',destinationDeckName:form.destinationDeckName,
      ...conversion,maxMediaSizeBytes:maxMediaSizeMB*1048576,
      mergeSelected:form.mergeSelected,useTemplates:true,
      incrementalMode:form.incrementalMode||'changes',performanceMode:form.performanceMode||'turbo',
      customTags:form.customTags||'',autoTags:form.autoTags,
      deliveryMode:form.deliveryMode||'download',migrationCleanup:false
    };
    const {includeMedia,maxMediaSizeBytes,...preferences} = options;
    return {options,preferences:{...preferences,
      incrementalMode:'changes',simpleMode:!custom,fileSizePreset:selected,
      maxMediaSizeMB,destinationDeckName:rawDestination.trim()?form.destinationDeckName:''
    }};
  },
  boundButtons:new WeakSet(),
  bind() {
    const button=document.getElementById('mgkExportDeckBtn');
    if (!button || this.boundButtons.has(button)) return;
    this.boundButtons.add(button);
    button.addEventListener('click',async ()=>{
      if (QuickExport.busy) return;
      const selection = document.getElementById(CONFIG.HIDDEN_SELECTION_ID)?.value || '';
      const ids = selection.split(',').map(id=>id.trim()).filter(Boolean);
      if (!ids.length) {Utils.setStatus('No deck selected','#ef4444');return;}
      try {
        const {options,preferences}=this.collect();
        Storage.saveSettings(preferences);
        await QuickExport.execute(ids,options);
        const mode=document.getElementById('mgkIncrementalMode');
        if (mode) mode.value='changes';
      } catch (error) { Utils.setStatus(error.message || 'Check export settings','#ef4444'); }
    });
  }
};

// One non-blocking readiness notice per page, only after the database is ready.
let umeReadyNoticeShown=false;
function showUMEReadyNotice() {
  if(umeReadyNoticeShown || !document.body)return;
  umeReadyNoticeShown=true;
  const notice=document.createElement('div');
  notice.id='umeReadyNotice';
  notice.setAttribute('role','status');
  notice.setAttribute('aria-live','polite');
  notice.textContent='✓ UME successfully loaded!';
  notice.style.cssText='position:fixed;top:calc(16px + env(safe-area-inset-top, 0px));right:16px;max-width:calc(100vw - 32px);box-sizing:border-box;z-index:2147483647;padding:12px 16px;border:1px solid #4ade80;border-radius:12px;background:#19352b;color:#e5fff0;font:650 13px/1.4 system-ui,sans-serif;box-shadow:0 5px 20px #0004;pointer-events:none;';
  document.body.append(notice);
  setTimeout(()=>notice.remove(),3000);
}

let initialization = null;
async function initializeMigakuExporter() {
  if (initialization) return initialization;
  initialization = (async ()=>{
    try {
      Utils.log('Initializing Migaku Exporter...');
      const SQL = window._mgkSqlJs || await initSqlJs({locateFile:()=>UMTPlatform.wasmURL});
      window._mgkSqlJs = SQL;
      let snapshot;
      for (let attempt=0;attempt<120;attempt++) {
        snapshot=await DatabaseOps.loadRawSrsDatabaseBlob();
        if (snapshot) break;
        await Utils.sleep(1000);
      }
      if (!snapshot) {
        Utils.setStatus('Migaku database not ready. Open Memory and refresh the page.','#ef4444');
        return false;
      }
      const next = new SQL.Database(snapshot);
      try { globalSqlDbHandle?.close(); } catch {}
      globalSqlDbHandle=next;
      window._mgkSqlDbHandle=next;
      setupRouteListener();
      handleRouteChange();
      const language=document.querySelector('main.MIGAKU-SRS')?.getAttribute('data-mgk-lang-selected') || null;
      UI.populateDeckListAndWire(DatabaseOps.listDecks(next),language);
      if (document.getElementById(CONFIG.MODAL_ID)?.classList.contains('show')) {
        if (!document.getElementById('mgkWordlistPanel')?.hidden) WordlistExporter.ensureFresh();
        else WordlistExporter.prewarm();
      }
      UI.setNativeSkin();
      ExportSettings.restore();
      ExportSettings.bind();
      Utils.setStatus('Ultimate Migaku Exporter loaded successfully!','#10b981');
      showUMEReadyNotice();
      return true;
    } catch (error) {
      console.error('Exporter initialization failed',error);
      Utils.setStatus('Initialization failed - check console for details','#ef4444');
      return false;
    }
  })();
  try {return await initialization;} finally {initialization=null;}
}

// global error handling

window.addEventListener("error", (event) => {
  console.error("[MGK] Global error caught:", event.error);
  Utils.setStatus("An error occurred - check console", "#ef4444");
});

window.addEventListener("unhandledrejection", (event) => {
  console.error("[MGK] Unhandled promise rejection:", event.reason);
  Utils.setStatus("Promise rejection - check console", "#ef4444");
});

// debug stuff - expose on window so I can mess with it in console
window.umetExporterV1 = {
  Utils,
  Storage,
  Progress,
  MediaProcessor,
  FirebaseAuth,
  DatabaseOps,
  FieldMapper,
  AnkiBuilder,
  MediaHandler,
  ExportProcessor,
  WordlistExporter,
  ImportGuide,
  ToolkitNav,
  UI,
  DeckProtection,
  initializeMigakuExporter,
  CONFIG,
};

// startup + recovery logic
// Mount immediately so the launcher can follow Memory loading; the database
// readiness check owns retries rather than starting duplicate listeners.
window.umetExporter = window.umetExporterV1;
UI.createMainUI();
UI.ensureExportFallback();
void initializeMigakuExporter();

})();
