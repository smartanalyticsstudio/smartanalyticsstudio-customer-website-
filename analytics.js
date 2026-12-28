(() => {
  'use strict';
  const id = 'G-J5T6G7J4BT';
  const key = 'sas-analytics-choice';
  const paths = ['/', '/privacy', '/terms', '/refund', '/delivery', '/contact'];
  const path = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
  const canonical = path === '/index' ? '/' : path;
  if (!paths.includes(canonical)) return;
  let choice = null;
  try { choice = localStorage.getItem(key); } catch (_) {}
  const panel = document.createElement('section');
  panel.setAttribute('aria-label', 'Analytics preferences');
  panel.style.cssText = 'padding:16px;background:#f4f7fb;color:#14243a;text-align:center;font:14px/1.5 system-ui,sans-serif';
  const msg = document.createElement('p');
  const yes = document.createElement('button');
  const no = document.createElement('button');
  for (const b of [yes,no]) { b.type='button'; b.style.cssText='margin:4px;padding:9px 14px;border:1px solid #17449b;border-radius:6px;background:white;color:#17449b;font:inherit;cursor:pointer'; }
  yes.textContent='Allow analytics'; no.textContent='Decline analytics';
  panel.append(msg,yes,no); document.body.append(panel);
  function render() { msg.textContent = choice === 'yes' ? 'Optional analytics enabled. You can withdraw permission here.' : choice === 'no' ? 'Optional analytics disabled. You can change your choice here.' : 'Allow optional Google Analytics cookies to help us understand website visits? Your choice does not affect purchases.'; yes.disabled=choice==='yes'; no.disabled=choice==='no'; }
  let started=false;
  function start() {
    if (started || choice !== 'yes' || location.search || (location.hash && !['#shop','#about','#'].includes(location.hash))) return;
    started=true;
    window['ga-disable-'+id]=false;
    window.dataLayer=window.dataLayer||[];
    function gtag(){window.dataLayer.push(arguments);}
    gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    gtag('js',new Date());
    gtag('config',id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,page_location:location.origin+canonical,page_referrer:''});
    gtag('event','page_view',{page_location:location.origin+canonical,page_referrer:'',page_title:document.title});
    const script=document.createElement('script'); script.async=true; script.referrerPolicy='no-referrer'; script.src='https://www.googletagmanager.com/gtag/js?id='+id; document.head.append(script);
  }
  function set(value) { choice=value; try { localStorage.setItem(key,value); } catch (_) {} render(); }
  yes.onclick=()=>{set('yes');start();};
  no.onclick=()=>{set('no');window['ga-disable-'+id]=true; if(started){for(const c of document.cookie.split(';')){const n=c.split('=')[0].trim();if(/^_ga(?:_|$)/.test(n)){document.cookie=n+'=; Max-Age=0; path=/';document.cookie=n+'=; Max-Age=0; path=/; domain='+location.hostname;}} location.reload();}};
  render(); start();
})();
