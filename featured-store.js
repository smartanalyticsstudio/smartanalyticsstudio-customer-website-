// SmartAnalyticsStudio customer storefront. Loaded from the same origin under the existing site policy.
const metadata=[{id:'excel',title:'Excel for Data Analytics',category:'Excel',price:199,color:'#146c43',symbol:'▦',desc:'Learn formulas, pivot tables, data cleaning and practical reporting.'},{id:'sql',title:'SQL Mastery',category:'SQL',price:249,color:'#164e86',symbol:'⌘',desc:'Explore queries, joins, aggregations and analytical SQL.'},{id:'powerbi',title:'Power BI Essentials',category:'Power BI',price:299,color:'#805b12',symbol:'▥',desc:'Create data models, DAX measures and interactive dashboards.'},{id:'python',title:'Python for Data Analytics',category:'Python',price:349,color:'#373080',symbol:'{ }',desc:'Work with pandas, data cleaning and visualization fundamentals.'},{id:'career',title:'Data Analytics Interview Questions',category:'Career',price:199,color:'#334155',symbol:'✓',desc:'Prepare for analytics interviews with key concepts and practice questions.'},{id:'bundle',title:'Complete Data Analytics Bundle',category:'Bundles',price:999,color:'#0b4261',symbol:'▤',desc:'A sample collection of all five analytics guides.'}];
const $=id=>document.getElementById(id), money=n=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'}).format(n/100), API='https://smartanalyticsstudio-backend.smartanalyticsstudio.workers.dev';
let books=[], selected=[], current=null, checkoutBusy=false, quoteBusy=false, orderBusy=false;
try { const id=localStorage.getItem('sas-cart'); if(id&&/^[a-zA-Z0-9_-]{1,50}$/.test(id)) selected=[id]; } catch {}
function saveCart(){try{if(selected.length)localStorage.setItem('sas-cart',selected[0]);else localStorage.removeItem('sas-cart')}catch{}}
function lockPaymentClose(e){if(quoteBusy||orderBusy)e.preventDefault()}
$('pay').addEventListener('cancel',lockPaymentClose);
let publicOffer='', offerRevision=0;
function showTotals(q){$('subPrice').textContent=money(q.amount+q.discount);$('discountPrice').textContent='−'+money(q.discount);$('finalPrice').textContent=money(q.amount);}
function resetQuote(){offerRevision++;$('couponMsg').textContent='';if(current)showTotals({amount:current.price,discount:0});}
$('couponCode').addEventListener('input',()=>{$('publicCoupon').value='';resetQuote()});
$('publicCoupon').onchange=()=>{$('couponCode').value=$('publicCoupon').value;resetQuote()};
$('removeCoupon').onclick=()=>{$('couponCode').value='';$('publicCoupon').value='';resetQuote()};
async function publicOptions(){const rev=offerRevision;const product=current.id;const code=publicOffer;if(!code)return;try{const q=await api('/coupon-quote',{product_id:product,coupon_code:code});if(rev===offerRevision&&current.id===product&&q.code===code&&q.discount>0)$('publicCoupon').append(new Option(code+' — Save '+money(q.discount),code));}catch{}}
$('applyCoupon').onclick=async()=>{if(quoteBusy||!current)return;const rev=offerRevision;const code=$('couponCode').value;quoteBusy=true;const controls=['couponCode','publicCoupon','applyCoupon','removeCoupon'].map($);controls.forEach(x=>x.disabled=true);try{const q=await api('/coupon-quote',{product_id:current.id,coupon_code:code});if(rev===offerRevision){showTotals(q);$('couponMsg').textContent=q.discount?'Coupon applied. You save '+money(q.discount):'No discount applied.';}}catch(e){if(rev===offerRevision){resetQuote();$('couponMsg').textContent=e.message}}finally{quoteBusy=false;controls.forEach(x=>x.disabled=false)}};
for(const id of ['email','utr','receipt']) $(id).addEventListener('input',()=>{$('payMsg').textContent=''}); const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function api(path,data){const r=await fetch(API+path,data?{method:'POST',...(data instanceof FormData?{body:data}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})}:{cache:'no-store'});const j=await r.json();if(!r.ok)throw Error(typeof j.error==='string'?j.error:'Request failed ('+r.status+').');return j;}
// A Pages branch/deployment is never the shop's production origin.
const pagesPreview = location.protocol === 'https:' &&
  /^[a-z0-9-]+\.smartanalyticsstudio\.pages\.dev$/.test(location.hostname);

function previewNote(message) {
  const note = $('shelfPreview');
  note.textContent = message;
  note.hidden = false;
}

async function catalogueRows() {
  if (!pagesPreview) return api('/products');

  // A new Pages preview might not be on the Worker's list of allowed origins.
  // Keep its cart demonstrable without enabling payment or granting API access.
  $('checkout').disabled = true;
  $('checkout').textContent = 'Checkout is off in preview';
  previewNote('Website preview. Checkout is off.');
  try {
    return await api('/products');
  } catch (error) {
    // Never override a successful response (even an empty catalogue), or an
    // explicit application error. The snapshot only covers a network failure.
    if (!(error instanceof TypeError)) throw error;
    previewNote('Preview only. Showing saved ebook details because the live catalogue is unavailable. Checkout is off.');
    return [
      {
        "id": "SAS-EB-001",
        "title": "What Is Data Analytics? – A Beginner’s Guide",
        "price": 4900,
        "description": "A beginner-friendly guide to understanding data analytics, its types, processes, essential tools and real-world applications. Learn through simple examples, a practical project and a 30-day learning roadmap. Ideal for students, beginners and aspiring data analysts. No prior technical knowledge required.",
        "category": "Data Analyst",
        "learning_outcomes": "• Understand the fundamentals of data analytics and its importance.\n• Identify the four major types of data analytics.\n• Understand the step-by-step data analytics process.\n• Explore Excel, SQL, Python and Power BI.\n• Learn the basics of data cleaning and visualization.\n• Understand real-world business applications of analytics.\n• Complete a beginner-friendly data analytics project.\n• Identify essential skills and career opportunities.\n• Follow a structured 30-day learning roadmap.\n• Prepare for basic data analytics interview questions.",
        "page_count": 15,
        "language": "English",
        "featured": true,
        "sample_available": true,
        "cover_url": "/guide-cover.webp"
      }
    ];
  }
}

// This is the same public sample endpoint used by the original details dialog.
function publicSample(book) {
  return book.sample_available === true && /^[a-zA-Z0-9_-]{1,50}$/.test(book.id)
    ? API + '/sample/' + encodeURIComponent(book.id)
    : null;
}

function featuredCard(book) {
  const fragment = $('featuredTemplate').content.cloneNode(true);
  const find = selector => fragment.querySelector(selector);
  const sample = publicSample(book);
  const guide = book.id === 'SAS-EB-001' && /^What Is Data Analytics\?/i.test(book.title);
  const title = guide
    ? book.title.replace(/\s*[–—-]\s*A Beginner[’']s Guide\s*$/i, '')
    : book.title;
  const price = new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR',
    minimumFractionDigits: book.price % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2
  });

  find('.sas-feature__level').textContent = guide ? 'Beginner’s guide' : (book.category || 'Ebook');
  find('h3').textContent = title;
  find('.sas-feature__meta').textContent = [
    book.page_count ? book.page_count + (Number(book.page_count) === 1 ? ' page' : ' pages') : '',
    book.language, 'PDF'
  ].filter(Boolean).join(' · ');
  find('.sas-feature__price').textContent = price.format(book.price / 100);
  // Use the local optimized cover for the matching edition. Honour new covers.
  const cover = find('img');
  const local = '/guide-cover.webp';
  const sameEdition = guide && book.cover_url === "https://nlhekkxdrejudvkqquwf.supabase.co/storage/v1/object/public/ebook-covers/2ac519fd-30fd-456e-a170-47558c0add71.png";
  const source = sameEdition ? local : (book.cover_url || (guide ? local : ''));
  if (source) {
    cover.addEventListener('error', () => {
      if (guide && cover.getAttribute('src') !== local) cover.src = local;
      else cover.hidden = true;
    });
    cover.src = source;
  } else {
    cover.hidden = true;
  }

  const firstChapter = guide && sample;
  find('h4').textContent = firstChapter ? 'Try the first chapter' : 'About this ebook';
  find('.sas-feature__blurb').textContent = firstChapter
    ? 'A shop gets 100 orders on Monday and 150 on Tuesday. What can those numbers tell you?'
    : (book.desc || 'Open the ebook details to learn more.');
  if (sample) {
    const link = find('.sas-feature__sample');
    const label = guide ? 'Free 3-page sample' : 'Free sample';
    link.querySelector('span').textContent = label;
    link.href = sample;
    link.setAttribute('aria-label', label + ' — download PDF for ' + book.title);
    link.hidden = false;
  }
  // Delegate to the existing details dialog. Cart behaviour stays in one place.
  const details = find('.sas-feature__details');
  details.dataset.view = book.id;
  details.setAttribute('aria-label', 'View details for ' + book.title);
  return fragment;
}

function renderSingleOrEmpty() {
  const shop = $('shop');
  // Count the unfiltered catalogue. A one-result search must keep its controls.
  const single = books.length === 1;
  shop.dataset.layout = single ? 'single' : books.length ? 'catalogue' : 'empty';
  $('shelfHeading').textContent = single
    ? (books[0].featured === true ? 'Featured ebook' : 'Explore the ebook')
    : 'Explore our ebooks';
  if (books.length > 1) return false;
  // A filter applied before a catalogue update should never hide the only title.
  $('search').value = '';
  $('category').value = 'all';
  $('sort').selectedIndex = 0;
  if (single) {
    $('products').replaceChildren(featuredCard(books[0]));
    $('results').textContent = '1 ebook available';
  } else {
    $('products').replaceChildren();
    $('results').textContent = 'No ebooks are available right now. Please check back soon.';
  }
  return true;
}

async function load(){const rows=await catalogueRows();if(!Array.isArray(rows))throw Error('Invalid catalog');books=rows.filter(b=>b&&typeof b.id==='string'&&typeof b.title==='string'&&Number.isInteger(b.price)&&b.price>0).map(b=>({...{category:'Other',color:'#164e86',symbol:'▦',desc:'Digital analytics guide.'},...metadata.find(m=>m.id===b.id),...b,category:b.category||metadata.find(m=>m.id===b.id)?.category||'Other',desc:b.description||metadata.find(m=>m.id===b.id)?.desc||'Digital analytics guide.'}));const cat=$('category');const old=cat.value;cat.replaceChildren(new Option('All categories','all'),...Array.from(new Set(books.map(b=>b.category))).sort().map(c=>new Option(c,c)));if([...cat.options].some(o=>o.value===old))cat.value=old;selected=selected.filter(id=>books.some(b=>b.id===id));saveCart();render();renderCart();const previous=document.getElementById('catalogSchema');if(previous)previous.remove();const schema=document.createElement('script');schema.type='application/ld+json';schema.id='catalogSchema';schema.textContent=JSON.stringify({'@context':'https://schema.org','@type':'ItemList',itemListElement:books.map((b,i)=>({'@type':'ListItem',position:i+1,item:{'@type':'Book',name:b.title,bookFormat:'https://schema.org/EBook',description:b.desc,publisher:{'@id':'https://smartanalyticsstudio.pages.dev/#organization'}}}))});document.head.appendChild(schema);}
function render(){
  if (renderSingleOrEmpty()) return;
  let q=$('search').value.toLowerCase(),c=$('category').value,s=$('sort').value;let list=books.filter(b=>(c==='all'||b.category===c)&&[b.title,b.desc,b.category].join(' ').toLowerCase().includes(q.trim()));if(s==='low')list.sort((a,b)=>a.price-b.price);if(s==='high')list.sort((a,b)=>b.price-a.price);$('results').textContent=list.length+(list.length===1?' ebook available':' ebooks available');$('products').innerHTML=list.map(b=>`<article class="product"><div class="cover-area">${b.cover_url?`<img alt="${esc(b.title)} cover" src="${esc(b.cover_url)}" loading="lazy" decoding="async" style="width:100%;max-height:260px;object-fit:contain">`:`<div class="cover" style="background:${b.color}"><small>SMART ANALYTICS STUDIO</small><strong>${esc(b.title)}</strong><span class="symbol">${b.symbol}</span><small>DATA SKILLS SERIES</small></div>`}</div><div class="details"><span class="tag">${esc(b.category)} · PDF</span><h3>${esc(b.title)}</h3><p>${esc(b.desc)}</p>
${b.featured===true?'<span class="tag">★ Featured ebook</span>':''}
${b.page_count||b.language?`<p style="font-size:13px">
${b.page_count?esc(String(b.page_count))+' pages':''}
${b.page_count&&b.language?' · ':''}
${b.language?esc(b.language):''}
</p>`:''}
${b.learning_outcomes?`<details style="margin:10px 0">
<summary style="cursor:pointer;font-weight:600">What you will learn</summary>
<p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(b.learning_outcomes)}</p>
</details>`:''}<div class="price">${money(b.price)}</div><div class="book-actions"><button type="button" class="book-view" data-view="${esc(b.id)}">Details</button><button data-add="${esc(b.id)}">Add to cart</button></div></div></article>`).join('')||'<div class="empty catalog-empty"><h3>No matching ebooks</h3><p>Try a different search or category.</p><button id="clearFilters" class="secondary">Clear filters</button></div>';}
function renderCart(){const b=books.find(b=>b.id===selected[0]);$('count').textContent=b?1:0;$('cartQuantity').textContent=b?'1 ebook in your cart':'0 ebooks in your cart';$('cartItems').innerHTML=b?`<div class="cart-product">${b.cover_url?`<img class="cart-cover" alt="" src="${esc(b.cover_url)}">`:'<div class="cart-cover cart-fallback" aria-hidden="true">PDF</div>'}<div class="cart-details"><h3>${esc(b.title)}</h3><p>PDF ebook${b.language?' · '+esc(b.language):''}</p><strong>${money(b.price)}</strong><button type="button" id="remove" class="cart-remove" aria-label="Remove ebook from cart">Remove</button></div></div>`:'<div class="cart-empty"><strong>Your cart is empty.</strong><p>Continue shopping to choose an ebook.</p></div>';$('cartSubtotal').textContent=money(b?b.price:0);$('total').textContent=money(b?b.price:0);$('checkout').disabled=pagesPreview||!b||checkoutBusy;}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='clearFilters'){$('search').value='';$('category').value='all';$('sort').selectedIndex=0;render();return;}if(b.dataset.add){selected=[b.dataset.add];saveCart();renderCart();$('cart').showModal()}if(b.id==='remove'){selected=[];saveCart();renderCart()}if(b.dataset.close&&!(b.dataset.close==='pay'&&(quoteBusy||orderBusy)))$(b.dataset.close).close();});for(const id of ['search','category','sort'])$(id).addEventListener('input',render);$('cartBtn').onclick=()=>$('cart').showModal();$('checkout').onclick=async()=>{if(pagesPreview||checkoutBusy)return;checkoutBusy=true;$('checkout').disabled=true;try{await load();current=books.find(b=>b.id===selected[0]);if(!current)throw Error('Book unavailable');$('checkoutTitle').textContent='Checkout';$('summary').textContent=current.title+' — '+money(current.price);$('payment').hidden=true;$('indiaForm').hidden=true;$('indiaForm').reset();$('couponCode').value='';$('publicCoupon').replaceChildren(new Option('Select a coupon',''));resetQuote();$('orderForm').reset();$('qr').removeAttribute('src');$('upi').removeAttribute('href');const settings=await api('/payment-settings');if(settings.checkout_enabled!==true)throw Error('Checkout is temporarily closed. Please check back later.');const upi=settings.upi_id, name=settings.recipient_name, qr=settings.qr_url;if(typeof upi!=='string'||! /^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(upi)||typeof name!=='string'||!name.trim())throw Error('Payment settings unavailable');$('qr').hidden=true;$('qr').style.display='none';$('upi').hidden=true;if(settings.qr_enabled!==true&&settings.upi_enabled!==true)throw Error('Payment settings unavailable');if(settings.qr_enabled===true){const qrUrl=new URL(qr);if(qrUrl.protocol!=='https:'||!qrUrl.hostname.endsWith('.supabase.co')||!qrUrl.pathname.startsWith('/storage/v1/object/public/payment-assets/'))throw Error('Payment image unavailable');if(qrUrl.origin!=='https://nlhekkxdrejudvkqquwf.supabase.co')throw Error('Payment image unavailable');$('qr').src=qrUrl.href;$('qr').hidden=false;$('qr').style.display='block';}$('upi').hidden=settings.upi_enabled!==true;$('upi').style.display=settings.upi_enabled===true?'':'none';$('upi').href='upi://pay?'+new URLSearchParams({pa:upi,pn:name,am:(current.price/100).toFixed(2),cu:'INR'});$('recipient').textContent='Pay to: '+name+' ('+upi+')';$('indiaForm').hidden=false;$('payMsg').textContent='';$('cart').close();$('pay').showModal();publicOptions()}catch(e){renderCart();const msg=document.createElement('p');msg.setAttribute('role','status');msg.textContent=e.message;$('cartItems').append(msg)}finally{checkoutBusy=false;$('checkout').disabled=!books.some(b=>b.id===selected[0])}};$('back').onclick=()=>{if(quoteBusy||orderBusy)return;$('pay').close();$('cart').showModal()};
$('indiaForm').onsubmit=async e=>{e.preventDefault();if(quoteBusy||!$('indiaForm').reportValidity())return;quoteBusy=true;$('couponMsg').textContent='';const b=e.submitter;const fields=['couponCode','publicCoupon','applyCoupon','removeCoupon','billingState','indiaConfirm'].map($);const code=$('couponCode').value;fields.forEach(f=>f.disabled=true);if(b)b.disabled=true;try{const q=await api('/coupon-quote',{product_id:current.id,coupon_code:code});current={...current,quoted:q.amount,coupon:q.code};$('summary').textContent=current.title+' — '+money(q.amount)+(q.discount?' (saved '+money(q.discount)+')':'');const u=new URL($('upi').href);u.searchParams.set('am',(q.amount/100).toFixed(2));$('upi').href=u.href;showTotals(q);$('checkoutTitle').textContent='UPI payment';$('indiaForm').hidden=true;$('payment').hidden=false;$('pay').scrollTop=0;}catch(e){$('couponMsg').textContent=e.message}finally{quoteBusy=false;fields.forEach(f=>f.disabled=false);if(b)b.disabled=false}};
$('orderForm').onsubmit=async e=>{e.preventDefault();if(orderBusy||!$('indiaConfirm').checked||!$('billingState').value)return;orderBusy=true;$('payMsg').textContent='';$('submitOrder').disabled=true;try{const utr=$('utr').value.trim(), file=$('receipt').files[0];if(!utr&&!file)throw Error('Enter a UPI reference or upload a receipt.');if(file&&(file.size>2*1024*1024||!file.size||!/\.(jpe?g|png|pdf)$/i.test(file.name)))throw Error('Use a JPG, PNG or PDF receipt up to 2 MB.');const data=new FormData();for(const [key,value] of Object.entries({email:$('email').value.trim(),utr,product_id:current.id,coupon_code:current.coupon,quoted_amount:current.quoted,billing_state:$('billingState').value,billing_country:'India',india_confirmed:'true'}))data.append(key,value);if(file)data.append('payment_receipt',file);const j=await api('/create-order',data);if(!j.token)throw Error('No order code returned');resetStatus();$('token').value=j.token;try{localStorage.setItem('sas-order',j.token)}catch{}$('pay').close();$('status').showModal();$('download').hidden=true;$('statusMsg').textContent='Payment submitted. Awaiting manual verification.'+(j.amount!==current.quoted?' Price changed; do not pay again. Contact the seller for reconciliation.':'');selected=[];saveCart();renderCart();$('orderForm').reset()}catch(e){$('payMsg').textContent=e.message+' If you already paid, do not pay again.'}finally{orderBusy=false;$('submitOrder').disabled=false}};
let approvedToken='',checking=false,downloading=false,statusRevision=0;
function resetStatus(){$('statusMsg').dataset.state='';statusRevision++;approvedToken='';$('download').hidden=true;$('statusMsg').textContent='';}
try{$('token').value=localStorage.getItem('sas-order')||''}catch{}
$('statusBtn').onclick=()=>{resetStatus();$('status').showModal()};
function maskToken(){$('token').type='password';$('toggleToken').textContent='Show';$('toggleToken').setAttribute('aria-pressed','false');}
$('status').addEventListener('close',()=>{maskToken();resetStatus()});
$('toggleToken').onclick=()=>{const show=$('token').type==='password';$('token').type=show?'text':'password';$('toggleToken').textContent=show?'Hide':'Show';$('toggleToken').setAttribute('aria-pressed',String(show));};
$('token').oninput=resetStatus;
$('copyToken').onclick=async()=>{try{await navigator.clipboard.writeText($('token').value);$('statusMsg').dataset.state='info';$('statusMsg').textContent='Code copied.'}catch{$('statusMsg').dataset.state='info';$('statusMsg').textContent='Use Show to reveal the code and copy it manually in private.'}};
$('checkStatus').onclick=async()=>{if(checking||downloading)return;const token=$('token').value.trim(),revision=statusRevision;checking=true;$('checkStatus').setAttribute('aria-busy','true');try{const j=await api('/order-status',{token});if(revision!==statusRevision||token!==$('token').value.trim())return;approvedToken=j.status==='approved'?token:'';$('download').hidden=!approvedToken;$('statusMsg').dataset.state=approvedToken?'approved':j.status==='rejected'?'rejected':'pending';$('statusMsg').textContent=approvedToken?'Approved. Your PDF is ready.':j.status==='rejected'?'Payment rejected. '+(j.reason||'')+'. If you paid, contact support. Do not pay again.':'Awaiting manual verification.'}catch(e){if(revision===statusRevision){approvedToken='';$('download').hidden=true;$('statusMsg').textContent=e.message;$('statusMsg').dataset.state='error'}}finally{checking=false;$('checkStatus').removeAttribute('aria-busy')}};
$('download').onclick=async()=>{const token=$('token').value.trim(),revision=statusRevision;if(downloading||checking||!approvedToken||token!==approvedToken)return;downloading=true;$('download').setAttribute('aria-busy','true');try{const j=await api('/download',{token});if(revision!==statusRevision||token!==$('token').value.trim())return;if(!j.download_url)throw Error('Download unavailable');location.assign(j.download_url)}catch(e){if(revision===statusRevision)$('statusMsg').textContent=e.message;$('statusMsg').dataset.state='error'}finally{downloading=false;$('download').removeAttribute('aria-busy')}};
if(!pagesPreview) api('/marketing').then(s=>{if(s.banner){const match=String(s.banner).match(/\b(?:using(?:\s+code)?|code)\s+([A-Z0-9_-]{3,32})\b/);publicOffer=match?match[1]:'';const b=document.createElement('p');b.textContent=s.banner;b.className='notice';document.body.prepend(b)}if(s.instagram_enabled===false)document.querySelectorAll('a[href*="instagram.com/smartanalyticsstudio"]').forEach(a=>a.hidden=true);else{const h=document.querySelector('header');if(h){const a=document.createElement('a');a.href='https://www.instagram.com/smartanalyticsstudio/';a.textContent='Instagram';a.target='_blank';a.rel='noopener noreferrer';h.append(a)}}}).catch(()=>{});
$('year').textContent=new Date().getFullYear();$('results').textContent='Loading ebooks…';load().catch(()=>{$('results').textContent='Unable to load ebooks. Please refresh.'});

// Public sample availability is controlled by the backend.

function showBookDetail(id){
 const b=books.find(x=>x.id===id); if(!b)return;
 const d=$('bookDetail'), body=$('bookDetailBody');
 const sample=publicSample(b);
 const related=books.filter(x=>x.id!==b.id&&x.category===b.category).slice(0,3);
 body.innerHTML=`<div class="book-detail-top">${b.cover_url?`<img src="${esc(b.cover_url)}" alt="${esc(b.title)} cover">`:'<div class="book-detail-placeholder">PDF</div>'}<div><span class="tag">${esc(b.category)} · PDF</span><h3>${esc(b.title)}</h3><strong class="price">${money(b.price)}</strong><p class="book-meta">${b.page_count?esc(b.page_count)+' pages':''}${b.page_count&&b.language?' · ':''}${b.language?esc(b.language):''}</p></div></div><section class="book-detail-panel"><h3>About this ebook</h3><p>${esc(b.desc)}</p>${b.learning_outcomes?`<h3>What you will learn</h3><p>${esc(b.learning_outcomes)}</p>`:''}</section><div class="book-actions">${sample!==null?`<a class="book-view" href="${esc(sample)}" target="_blank" rel="noopener noreferrer">Download free sample</a>`:'<span class="sample-unavailable">Sample not available yet</span>'}<button type="button" data-detail-add="${esc(b.id)}">Add to cart</button></div><p class="muted">Secure digital delivery after payment verification.</p><section class="book-detail-panel"><h3>Frequently asked questions</h3><details><summary>How will I receive my ebook?</summary><p>After payment approval, use your private order code in Order Status to download your PDF.</p></details><details><summary>When will payment be verified?</summary><p>Payments are verified manually. Check Order Status for updates.</p></details><details><summary>How can I download my purchase?</summary><p>Open Order Status, enter your private order code and check the status. Download becomes available after approval.</p></details></section>${related.length?`<section class="book-detail-panel"><h3>Related ebooks</h3>${related.map(x=>`<button type="button" class="book-related" data-view="${esc(x.id)}">${esc(x.title)} · ${money(x.price)}</button>`).join('')}</section>`:''}`;
 if(!d.open)d.showModal(); d.scrollTop=0; $('bookDetailTitle').focus();
}
$('bookDetailTitle').tabIndex=-1;
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.view)showBookDetail(b.dataset.view);if(b.dataset.detailAdd&&books.some(x=>x.id===b.dataset.detailAdd)){ $('bookDetail').close();selected=[b.dataset.detailAdd];saveCart();renderCart();$('cart').showModal(); }});
