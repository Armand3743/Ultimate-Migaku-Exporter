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
