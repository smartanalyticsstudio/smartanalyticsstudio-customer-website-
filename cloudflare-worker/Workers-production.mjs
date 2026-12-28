const ORIGIN = "https://smartanalyticsstudio.pages.dev";
const ADMIN_ORIGINS = new Set([ORIGIN]);


const MAX = 2097152;


const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;


const UTR = /^[0-9]{12}$/;
const PRODUCT = /^[a-zA-Z0-9_-]{1,50}$/;


const sampleKey = x => typeof x === 'string' && /^[0-9a-f-]{36}\.pdf$/i.test(x) && UUID.test(x.slice(0,-4));
const STATES = new Set([
 "Andaman and Nicobar Islands",
 "Andhra Pradesh",
 "Arunachal Pradesh",
 "Assam",
 "Bihar",
 "Chandigarh",
 "Chhattisgarh",
 "Dadra and Nagar Haveli and Daman and Diu",
 "Delhi",
 "Goa",
 "Gujarat",
 "Haryana",
 "Himachal Pradesh",
 "Jammu and Kashmir",
 "Jharkhand",
 "Karnataka",
 "Kerala",
 "Ladakh",
 "Lakshadweep",
 "Madhya Pradesh",
 "Maharashtra",
 "Manipur",
 "Meghalaya",
 "Mizoram",
 "Nagaland",
 "Odisha",
 "Puducherry",
 "Punjab",
 "Rajasthan",
 "Sikkim",
 "Tamil Nadu",
 "Telangana",
 "Tripura",
 "Uttar Pradesh",
 "Uttarakhand",
 "West Bengal"
]);


const cors = {
 "Access-Control-Allow-Origin": ORIGIN,
 "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
 "Access-Control-Allow-Headers": "Content-Type, Authorization",
 "Cache-Control": "no-store",
 "X-Content-Type-Options": "nosniff",
 "X-Frame-Options": "DENY",
 "Referrer-Policy": "no-referrer"
};


const json = (data, status = 200) =>
 new Response(JSON.stringify(data), {
   status,
   headers: {
     ...cors,
     "Content-Type": "application/json"
   }
 });


const fail = (error, status = 400) =>
 json({ error }, status);


const approved = order =>
 !order.rejected_at && order.paid === true &&
 Boolean(order.verified_at) &&
 UTR.test(order.upi_utr || "");


// END OF SECTION 1
const detect = async file => {
 if (
   !(file instanceof File) ||
   file.size === 0 ||
   file.size > MAX
 ) {
   return null;
 }


 const bytes = new Uint8Array(
   await file.slice(0, 8).arrayBuffer()
 );


 const jpg =
   bytes[0] === 255 &&
   bytes[1] === 216 &&
   bytes[2] === 255;


 const png =
   bytes[0] === 137 &&
   bytes[1] === 80 &&
   bytes[2] === 78 &&
   bytes[3] === 71 &&
   bytes[4] === 13 &&
   bytes[5] === 10 &&
   bytes[6] === 26 &&
   bytes[7] === 10;


 const pdf =
   bytes[0] === 37 &&
   bytes[1] === 80 &&
   bytes[2] === 68 &&
   bytes[3] === 70 &&
   bytes[4] === 45;


 if (jpg) {
   return {
     ext: "jpg",
     type: "image/jpeg"
   };
 }


 if (png) {
   return {
     ext: "png",
     type: "image/png"
   };
 }


 if (pdf) {
   return {
     ext: "pdf",
     type: "application/pdf"
   };
 }


 return null;
};


const receiptPath = path =>
 typeof path === "string" &&
 /^[a-zA-Z0-9_-]+[.](jpg|png|pdf)$/.test(path);


const encodePath = path =>
 path.split("/")
   .map(encodeURIComponent)
   .join("/");


const readOrder = async request => {
 const type =
   request.headers.get("Content-Type") || "";


 if (type.startsWith("multipart/form-data")) {
   const form = await request.formData();


   return {
     email: form.get("email"),
     utr: form.get("utr"),
     product_id: form.get("product_id"),
     coupon_code: form.get("coupon_code"),
     quoted_amount: Number(form.get("quoted_amount")),
     billing_state: form.get("billing_state"),
     billing_country: form.get("billing_country"),
     india_confirmed:
       form.get("india_confirmed") === "true",
     file: form.get("payment_receipt")
   };
 }


 const body = await request.json();


 return {
   ...body,
   file: null
 };
};


// END OF SECTION 2
const connect = env => {
 const base = env.SUPABASE_URL.replace(/\/+$/, "");


 const headers = {
   apikey: env.SUPABASE_SECRET_KEY,
   "Content-Type": "application/json"
 };


 if (env.SUPABASE_SECRET_KEY.startsWith("eyJ")) {
   headers.Authorization =
     "Bearer " + env.SUPABASE_SECRET_KEY;
 }


 return { base, headers };
};


const verifyAdmin = async (request, env, db) => {
 const authorization =
   request.headers.get("Authorization");


 if (
   !env.SUPABASE_PUBLISHABLE_KEY ||
   !authorization ||
   !authorization.startsWith("Bearer ")
 ) {
   return null;
 }


 const response = await fetch(
   db.base + "/auth/v1/user",
   {
     headers: {
       apikey: env.SUPABASE_PUBLISHABLE_KEY,
       Authorization: authorization
     }
   }
 );


 if (!response.ok) return null;


 const user = await response.json();


 if (!UUID.test(user.id || "")) {
   return null;
 }


 const result = await fetch(
   db.base +
   "/rest/v1/admin_users?select=user_id&user_id=eq." +
   encodeURIComponent(user.id) +
   "&limit=2",
   { headers: db.headers }
 );


 if (!result.ok) return null;


 const rows = await result.json();


 return rows.length === 1 &&
   rows[0].user_id === user.id
   ? user
   : null;
};


const rateLimit = async (request, env, scope) => {
 const limiter = scope === "admin"
   ? env.ADMIN_RATE_LIMITER
   : env.ORDER_RATE_LIMITER;


 if (!limiter) {
   return false;
 }


 const ip =
   request.headers.get("CF-Connecting-IP") ||
   "unknown";


 const result = await limiter.limit({
   key: scope + ":" + ip
 });


 return result.success === true;
};




const getPaymentSettings = async db => {
 const response = await fetch(
   db.base +
   "/rest/v1/payment_settings" +
   "?select=upi_id,recipient_name,qr_path,qr_enabled,upi_enabled,checkout_enabled&id=eq.1",
   { headers: db.headers }
 );


 if (!response.ok) {
   throw new Error("Payment settings unavailable");
 }


 const rows = await response.json();


 if (rows.length !== 1) {
   throw new Error("Invalid payment settings");
 }


 return rows[0];
};


const isCheckoutOpen = (env, settings) =>
 env.CHECKOUT_OPEN === "true" &&
 Boolean(env.ORDER_RATE_LIMITER) &&
 settings.checkout_enabled === true &&
 typeof settings.upi_id === "string" &&
 /^[^\s@]+@[^\s@]+$/.test(settings.upi_id) &&
 typeof settings.recipient_name === "string" &&
 settings.recipient_name.trim().length > 0 &&
 (
   settings.qr_enabled === true ||
   settings.upi_enabled === true
 ) &&
 (
   settings.qr_enabled !== true ||
   (
     typeof settings.qr_path === "string" &&
     /^[a-zA-Z0-9_-]+[.]png$/.test(settings.qr_path)
   )
 );


// END OF SECTION 3
const recordEmail = async (db, id, kind, outcome) => {
 try {
   const r = await fetch(db.base + '/rest/v1/email_history', {method:'POST',headers:{...db.headers,Prefer:'return=minimal'},body:JSON.stringify({order_id:id,kind,outcome})});
   if (!r.ok) console.error('Email history write failed',r.status);
 } catch { console.error('Email history unavailable'); }
};


const handleAdmin = async (request, env, db, path) => {
 if (!ADMIN_ORIGINS.has(request.headers.get("Origin"))) {
   return fail("Forbidden", 403);
 }


 if (
   !env.ADMIN_RATE_LIMITER ||
   !env.SUPABASE_PUBLISHABLE_KEY
 ) {
   return fail("Configuration missing", 503);
 }


 if (!await rateLimit(request, env, "admin")) {
   return fail("Too many requests", 429);
 }


 const admin = await verifyAdmin(request, env, db);


 if (!admin) {
   return fail("Unauthorized", 401);
 }


 const method = request.method;
 const base = db.base;
 const headers = db.headers;


 const audit = async action => { try { const r=await fetch(base+'/rest/v1/admin_activity',{method:'POST',headers,body:JSON.stringify({actor:admin.id,action})}); if(!r.ok) console.error('Audit write failed',r.status); } catch { console.error('Audit unavailable'); } };
 const removableActivity = ['marketing settings','product edited','cover upload','ebook uploaded'];
 if (method === 'POST' && path === '/admin/coupon-archive') {
   const p=await request.json();
   if(typeof p?.code!=='string'||!/^[A-Z0-9_-]{3,32}$/.test(p.code)||typeof p.archived!=='boolean'||p.confirmed!==true)return fail('Invalid archive request');
   const r=await fetch(base+'/rest/v1/coupons?code=eq.'+encodeURIComponent(p.code)+'&archived=eq.'+(!p.archived),{method:'PATCH',headers:{...headers,Prefer:'return=representation'},body:JSON.stringify({archived:p.archived,active:false})});
   if(!r.ok)return fail('Coupon archive change failed',502);
   if((await r.json()).length!==1)return fail('Coupon missing or already changed',409);
   await audit('coupon '+(p.archived?'archived ':'restored ')+p.code);return json({success:true});
 }
 if (method === 'POST' && path === '/admin/coupon-delete') {
   const p=await request.json(); const code=p?.code;
   if(typeof code!=='string'||!/^[A-Z0-9_-]{3,32}$/.test(code)||p.confirmed!==true)return fail('Invalid deletion request');
   const q=encodeURIComponent(code);
   const orders=await fetch(base+'/rest/v1/orders?select=id&coupon_code=eq.'+q+'&limit=1',{headers});
   if(!orders.ok)return fail('Unable to verify coupon history',502);
   if((await orders.json()).length)return fail('Used coupon: disable it instead',409);
   const r=await fetch(base+'/rest/v1/coupons?code=eq.'+q+'&used=eq.0',{method:'DELETE',headers:{...headers,Prefer:'return=representation'}});
   if(!r.ok)return fail('Coupon deletion failed',502);
   if((await r.json()).length!==1)return fail('Coupon missing or used: refresh and disable instead',409);
   await audit('coupon deleted '+code);return json({success:true});
 }
 if (method === 'POST' && path === '/admin/activity-delete') {
   const p=await request.json();
   if(p?.confirmed!==true||(!UUID.test(p.id||'')&&p.all!==true))return fail('Invalid deletion request');
   const filter='action=in.('+removableActivity.map(encodeURIComponent).join(',')+')';
   const target=p.all===true?'': '&id=eq.'+encodeURIComponent(p.id);
   const r=await fetch(base+'/rest/v1/admin_activity?'+filter+target,{method:'DELETE',headers:{...headers,Prefer:'return=representation'}});
   if(!r.ok)return fail('Activity deletion failed',502);
   const rows=await r.json();if(p.all!==true&&rows.length!==1)return fail('Activity protected or missing',409);
   await audit('routine activity deletion');return json({success:true});
 }
 if (method === 'GET' && path === '/admin/marketing') {
   const r=await fetch(base+'/rest/v1/website_settings?id=eq.1&select=banner,instagram_enabled',{headers});
   return r.ok?json({settings:(await r.json())[0]}):fail('Settings unavailable',502);
 }
 if (method === 'POST' && path === '/admin/marketing') {
   const p=await request.json(); if(typeof p.banner!=='string'||p.banner.length>300||typeof p.instagram_enabled!=='boolean')return fail('Invalid settings');
   const r=await fetch(base+'/rest/v1/website_settings?id=eq.1',{method:'PATCH',headers,body:JSON.stringify({banner:p.banner,instagram_enabled:p.instagram_enabled})});
   if(!r.ok)return fail('Settings save failed',502); await audit('marketing settings'); return json({success:true});
 }
 if (method === 'GET' && path === '/admin/analytics-v3') {
   const paths=['orders?select=email,amount,paid,verified_at,upi_utr,rejected_at,coupon_code,discount_amount,created_at&order=created_at.desc&limit=500','download_events?select=product_id,created_at&order=created_at.desc&limit=500','admin_activity?select=id,action,created_at&order=created_at.desc&limit=100','coupons?select=code,campaign,used'];
   const rs=await Promise.all(paths.map(p=>fetch(base+'/rest/v1/'+p,{headers}))); if(rs.some(r=>!r.ok))return fail('Analytics unavailable',502);
   const [orders,downloads,activity,coupons]=await Promise.all(rs.map(r=>r.json()));return json({orders,downloads,activity,coupons});
 }
 if (method === 'POST' && path === '/admin/cover') {
   if(Number(request.headers.get('Content-Length'))>2200000)return fail('Cover too large',413);
   const f=await request.formData(),id=f.get('id'),file=f.get('cover');
   if(typeof id!=='string'||!PRODUCT.test(id)||!(file instanceof File)||file.size>2097152||file.size<12)return fail('Invalid cover');
   const b=new Uint8Array(await file.slice(0,12).arrayBuffer()); const png=[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v),jpg=b[0]===255&&b[1]===216&&b[2]===255;
   if(!png&&!jpg)return fail('Only PNG or JPEG covers');
   const key=crypto.randomUUID()+(png?'.png':'.jpg');
   const r=await fetch(base+'/storage/v1/object/ebook-covers/'+key,{method:'POST',headers:{...headers,'Content-Type':png?'image/png':'image/jpeg','x-upsert':'false'},body:file});if(!r.ok)return fail('Cover upload failed',502);
   const u=await fetch(base+'/rest/v1/products?id=eq.'+encodeURIComponent(id),{method:'PATCH',headers:{...headers,Prefer:'return=representation'},body:JSON.stringify({cover_path:key})});
   if(!u.ok||(await u.json()).length!==1)return fail('Cover saved but product update failed',502);await audit('cover upload');return json({success:true});
 }
 if (method === 'GET' && path === '/admin/coupons') {
   const r=await fetch(base+'/rest/v1/coupons?select=*&order=code',{headers});
   return r.ok?json({coupons:await r.json()}):fail('Coupons unavailable',502);
 }
 if (method === 'POST' && path === '/admin/coupons') {
   const p=await request.json(), code=String(p.code||'').trim().toUpperCase();
   if (!/^[A-Z0-9_-]{3,32}$/.test(code)||!['percent','fixed'].includes(p.kind)||!Number.isSafeInteger(p.value)||p.value<1||p.value>2147483647||(p.kind==='percent'&&p.value>99)||typeof p.active!=='boolean'||(p.usage_limit!==null&&(!Number.isSafeInteger(p.usage_limit)||p.usage_limit<1||p.usage_limit>2147483647))||(p.expires_at!==null&&!Number.isFinite(Date.parse(p.expires_at)))) return fail('Invalid coupon');
   const r=await fetch(base+'/rest/v1/coupons',{method:'POST',headers:{...headers,Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({code,kind:p.kind,value:p.value,active:p.active,usage_limit:p.usage_limit,expires_at:p.expires_at,campaign:String(p.campaign||'').slice(0,80)})});
   if(!r.ok)return fail('Coupon save failed; restore archived coupons before enabling',502);await audit('coupon saved');return json({success:true});
 }
 if (method === 'POST' && path === '/admin/email-history') {
   const {order_id:id} = await request.json();
   if (!UUID.test(id || '')) return fail('Invalid order ID');
   const r = await fetch(base+'/rest/v1/email_history?select=attempted_at,kind,outcome&order_id=eq.'+encodeURIComponent(id)+'&order=attempted_at.desc&limit=100',{headers});
   if (!r.ok) return fail('History unavailable',502);
   return json({events:await r.json()});
 }
 if (method === 'POST' && path === '/admin/sample') {
   if(Number(request.headers.get('Content-Length'))>5*1024*1024+65536)return fail('Sample too large',413);
   const f=await request.formData(), id=f.get('id'), action=f.get('action');
   if(typeof id!=='string'||!PRODUCT.test(id)||!['upload','enable','disable','remove'].includes(action))return fail('Invalid sample request');
   const url=base+'/rest/v1/products?id=eq.'+encodeURIComponent(id);
   const r=await fetch(url+'&select=sample_path,sample_enabled',{headers});
   if(!r.ok)return fail('Sample lookup failed',502);
   const rows=await r.json();if(rows.length!==1)return fail('Ebook not found',404);
   const old=rows[0];let key=old.sample_path, enabled=old.sample_enabled;
   if(action==='upload'){
     const pdf=f.get('sample');
     if(!(pdf instanceof File)||pdf.size<5||pdf.size>5*1024*1024||await pdf.slice(0,5).text()!=='%PDF-')return fail('Choose a sample PDF up to 5 MB');
     key=crypto.randomUUID()+'.pdf';enabled=f.get('enabled')==='true';
     const u=await fetch(base+'/storage/v1/object/ebook-samples/'+key,{method:'POST',headers:{...headers,'Content-Type':'application/pdf','x-upsert':'false'},body:pdf});
     if(!u.ok)return fail('Sample upload failed',502);
   }else if(action==='remove'){key=null;enabled=false;}
   else {if(!sampleKey(key))return fail('Upload a sample first');enabled=action==='enable';}
   const filter='&sample_path='+(old.sample_path===null?'is.null':'eq.'+encodeURIComponent(old.sample_path))+'&sample_enabled=eq.'+old.sample_enabled;
   const u=await fetch(url+filter,{method:'PATCH',headers:{...headers,Prefer:'return=representation'},body:JSON.stringify({sample_path:key,sample_enabled:enabled})});
   if(!u.ok)return fail('Sample update not confirmed; refresh before retrying',502);
   if((await u.json()).length!==1)return fail('Sample changed; refresh before retrying',409);
   await audit('sample '+action+' '+id);return json({success:true});
 }
 if (method === 'GET' && path === '/admin/products') {
   const r = await fetch(base+'/rest/v1/products?select=id,title,price,active,description,category,cover_path,learning_outcomes,page_count,language,featured,sample_path,sample_enabled&order=title.asc',{headers});
   if (!r.ok) return fail('Catalog unavailable',502);
   return json({products:await r.json()});
 }
 if (method === 'POST' && path === '/admin/product-delete') {
   const {id}=await request.json();
   if(typeof id!=='string'||!PRODUCT.test(id))return fail('Invalid product ID');
   const r=await fetch(base+'/rest/v1/rpc/sas_delete_ebook',{method:'POST',headers,body:JSON.stringify({p_id:id})});
   if(!r.ok)return fail('Deletion failed; no deletion confirmed',502);
   const result=await r.json();
   if(result==='missing')return fail('Product not found',404);
   if(!['archived','deleted'].includes(result))return fail('Unexpected deletion result',502);
   await audit('ebook '+result+' '+id);return json({success:true,archived:result==='archived'});
 }
 if (method === 'POST' && path === '/admin/product-edit') {
   const p = await request.json();
   if (typeof p.id!=='string'||!PRODUCT.test(p.id)||typeof p.title!=='string'||!p.title.trim()||p.title.length>200||!Number.isSafeInteger(p.price)||p.price<1||p.price>100000000||typeof p.active!=='boolean'||typeof p.description!=='string'||p.description.length>2000||typeof p.category!=='string'||p.category.length>80) return fail('Invalid product details');
   const extra={};
   if ('learning_outcomes' in p) {
     if(typeof p.learning_outcomes!=='string'||p.learning_outcomes.length>2000)return fail('Invalid learning outcomes');
     extra.learning_outcomes=p.learning_outcomes;
   }
   if ('page_count' in p) {
     if(p.page_count!==null&&(!Number.isInteger(p.page_count)||p.page_count<1||p.page_count>10000))return fail('Invalid page count');
     extra.page_count=p.page_count;
   }
   if ('language' in p) {
     if(typeof p.language!=='string'||p.language.length>80)return fail('Invalid language');
     extra.language=p.language;
   }
   if ('featured' in p) {
     if(typeof p.featured!=='boolean')return fail('Invalid featured flag');
     extra.featured=p.featured;
   }
   const r=await fetch(base+'/rest/v1/products?id=eq.'+encodeURIComponent(p.id),{method:'PATCH',headers:{...headers,Prefer:'return=representation'},body:JSON.stringify({title:p.title.trim(),price:p.price,active:p.active,description:p.description,category:p.category,...extra})});
   if(!r.ok) return fail('Product update failed',502);
   const rows=await r.json(); if(rows.length!==1) return fail('Product not found',404);
   await audit('product edited');return json({success:true});
 }
 if (method === 'POST' && path === '/admin/product-upload') {
   const size=Number(request.headers.get('Content-Length'));
   if(size>23*1024*1024) return fail('Upload too large',413);
   const f=await request.formData(), id=f.get('id'), title=f.get('title'), price=Number(f.get('price')), pdf=f.get('pdf');
   if(typeof id!=='string'||!PRODUCT.test(id)||typeof title!=='string'||!title.trim()||title.length>200||!Number.isSafeInteger(price)||price<1||price>100000000||!(pdf instanceof File)||pdf.size<5||pdf.size>20*1024*1024||await pdf.slice(0,5).text()!=='%PDF-') return fail('Invalid ebook upload');
   const description=String(f.get('description')||''),category=String(f.get('category')||'');
   if(description.length>2000||category.length>80)return fail('Invalid ebook details');
   const cover=f.get('cover');let cover_path=null;
   if(cover instanceof File&&cover.size){
     if(cover.size>2097152||cover.size<12)return fail('Invalid cover');
     const b=new Uint8Array(await cover.slice(0,12).arrayBuffer());const png=[137,80,78,71,13,10,26,10].every((v,i)=>b[i]===v),jpg=b[0]===255&&b[1]===216&&b[2]===255;
     if(!png&&!jpg)return fail('Only PNG or JPEG covers');
     cover_path=crypto.randomUUID()+(png?'.png':'.jpg');
     const cr=await fetch(base+'/storage/v1/object/ebook-covers/'+cover_path,{method:'POST',headers:{...headers,'Content-Type':png?'image/png':'image/jpeg','x-upsert':'false'},body:cover});if(!cr.ok)return fail('Cover upload failed',502);
   }
   const check=await fetch(base+'/rest/v1/products?select=id&id=eq.'+encodeURIComponent(id),{headers});
   if(!check.ok) return fail('Catalog unavailable',502);
   if((await check.json()).length) return fail('Product ID already exists',409);
   const file=crypto.randomUUID()+'.pdf';
   const upload=await fetch(base+'/storage/v1/object/ebooks/'+file,{method:'POST',headers:{...headers,'Content-Type':'application/pdf','x-upsert':'false'},body:pdf});
   if(!upload.ok) return fail('PDF upload failed',502);
   const r=await fetch(base+'/rest/v1/products',{method:'POST',headers:{...headers,Prefer:'return=minimal'},body:JSON.stringify({id,title:title.trim(),price,file_path:file,active:false,description,category,cover_path})});
   if(!r.ok) {await fetch(base+'/storage/v1/object/ebooks/'+file,{method:'DELETE',headers}).catch(()=>{});return fail('Product creation failed',502);}
   await audit("ebook uploaded");
   return json({success:true});
 }


 if (method === 'GET' && path === '/admin/health') {
   const checks = [];
   const add = (name,status,detail,ms=null) => checks.push({name,status,detail,ms});
   const probe = async (name,fn) => { const start=Date.now(); try { const detail=await fn(); const ms=Date.now()-start; if(detail===null)return; add(name,ms>3000?'degraded':'operational',detail,ms); } catch { add(name,'unknown','Check failed or timed out',Date.now()-start); } };
   const get = async (url,options={}) => { const r=await fetch(url,{...options,signal:AbortSignal.timeout(8000)}); if(!r.ok)throw Error('Probe failed'); return r; };
   add('Worker','operational','Authenticated health endpoint responded');
   add('Admin authentication','operational','Current administrator verified');
   await Promise.all([
     probe('Customer website',async()=>{await get(ORIGIN+'/');return 'Homepage HTTP response successful';}),
     probe('Database',async()=>{await get(base+'/rest/v1/products?select=id&limit=1',{headers});return 'Catalog read successful';}),
     probe('Ebook storage',async()=>{await get(base+'/storage/v1/object/list/ebooks',{method:'POST',headers,body:JSON.stringify({prefix:'',limit:1})});return 'Private bucket listing successful; PDF download not tested';}),
     probe('Checkout',async()=>{const s=await getPaymentSettings(db);if(!isCheckoutOpen(env,s)) { add('Checkout','degraded','Checkout closed or configuration incomplete',0); return null; } return 'Checkout enabled; payment not tested';}),
     probe('Email history',async()=>{const r=await get(base+'/rest/v1/email_history?select=attempted_at,outcome&order=attempted_at.desc&limit=1',{headers});const rows=await r.json();return rows.length?'Last recorded attempt: '+rows[0].outcome+' at '+rows[0].attempted_at:'No recorded attempts';})
   ]);
   add('Email service','unknown',env.EMAIL_API_URL&&env.EMAIL_API_SECRET?'Configured; live sending and inbox delivery not tested':'Email configuration missing');
   return json({checked_at:new Date().toISOString(),checks});
 }


 // ADMIN PROFILE


 if (method === "GET" && path === "/admin/me") {
   return json({
     success: true,
     role: "admin",
     email: admin.email
   });
 }


 // ADMIN ORDERS


 if (method === "GET" && path === "/admin/orders") {
   const response = await fetch(
     base + "/rest/v1/orders" +
     "?select=id,email,items,amount,upi_utr,paid,created_at,verified_at,billing_state,billing_country,india_confirmed,payment_receipt_path,rejected_at,rejection_reason" +
     "&order=created_at.desc&limit=100",
     { headers }
   );


   if (!response.ok) {
     return fail("Unable to load orders", 502);
   }


   return json({
     success: true,
     orders: await response.json()
   });
 }


 // ADMIN RECEIPT ACCESS


 if (method === "POST" && path === "/admin/receipt") {
   const body = await request.json();
   const id = String(body?.order_id || "");


   if (!UUID.test(id)) {
     return fail("Invalid order");
   }


   const response = await fetch(
     base + "/rest/v1/orders" +
     "?select=payment_receipt_path&id=eq." +
     encodeURIComponent(id) + "&limit=2",
     { headers }
   );


   if (!response.ok) {
     return fail("Unable to load receipt", 502);
   }


   const rows = await response.json();


   if (
     rows.length !== 1 ||
     !receiptPath(rows[0].payment_receipt_path)
   ) {
     return fail("Receipt unavailable", 404);
   }


   const signedResponse = await fetch(
     base +
     "/storage/v1/object/sign/payment-receipts/" +
     encodePath(rows[0].payment_receipt_path),
     {
       method: "POST",
       headers,
       body: JSON.stringify({
         expiresIn: 120
       })
     }
   );


   if (!signedResponse.ok) {
     return fail("Unable to access receipt", 502);
   }


   const signed = await signedResponse.json();


   if (
     typeof signed.signedURL !== "string" ||
     !signed.signedURL.startsWith("/object/sign/")
   ) {
     return fail("Invalid receipt URL", 502);
   }


   return json({
     success: true,
     receipt_url:
       base + "/storage/v1" + signed.signedURL,
     expires_in: 120
   });
 }


 // ADMIN PAYMENT REJECTION
 if (method === "POST" && path === "/admin/reject") {
   const body = await request.json();
   const id = String(body?.order_id || "");
   const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
   if (!UUID.test(id) || !["Payment not found", "Amount mismatch", "Recipient mismatch", "Invalid payment evidence"].includes(reason) || body.confirmed !== true) return fail("Invalid rejection details");
   const r = await fetch(base + "/rest/v1/orders?id=eq." + encodeURIComponent(id) + "&paid=eq.false&verified_at=is.null&rejected_at=is.null", {
     method: "PATCH", headers: {...headers, Prefer: "return=representation"},
     body: JSON.stringify({rejected_at: new Date().toISOString(), rejection_reason: reason, rejected_by: admin.id})
   });
   if (!r.ok) return fail("Unable to reject payment", 502);
   if ((await r.json()).length !== 1) return fail("Order no longer pending", 409);
   await audit("order rejected " + id);
   return json({success:true,status:"rejected",order_id:id});
 }


 // ADMIN PAYMENT APPROVAL


 if (method === "POST" && path === "/admin/approve") {
   const body = await request.json();


   const id = String(body?.order_id || "");
   const utr = String(body?.utr || "").trim();


   if (
     !UUID.test(id) ||
     !UTR.test(utr) ||
     body?.confirmed !== true
   ) {
     return fail("Invalid approval details");
   }


   const response = await fetch(
     base + "/rest/v1/orders?id=eq." +
     encodeURIComponent(id) +
     "&paid=eq.false&verified_at=is.null&rejected_at=is.null",
     {
       method: "PATCH",
       headers: {
         ...headers,
         Prefer: "return=representation"
       },
       body: JSON.stringify({
         upi_utr: utr,
         paid: true,
         verified_at: new Date().toISOString()
       })
     }
   );


   if (response.status === 409) {
     return fail("UPI reference already used", 409);
   }


   if (!response.ok) {
     return fail("Unable to approve payment", 502);
   }


   const rows = await response.json();


   if (rows.length !== 1) {
     return fail(
       "Order not found or already approved",
       409
     );
   }


let emailSent = false;


try {
 const order = rows[0];


 const productResponse = await fetch(
   base + "/rest/v1/products?id=eq." +
   encodeURIComponent(order.items[0]) +
   "&select=title",
   { headers }
 );


 if (!productResponse.ok) {
   throw new Error("Product lookup failed");
 }


 const products = await productResponse.json();


 if (products.length !== 1) {
   throw new Error("Product not found");
 }


 const emailResponse = await fetch(
   env.EMAIL_API_URL,
   {
     method: "POST",
     headers: {
       "Content-Type": "application/json"
     },
     body: JSON.stringify({
       secret: env.EMAIL_API_SECRET,
       email: order.email,
       title: products[0].title,
       token: order.token,
       amount: order.amount
     }),
     signal: AbortSignal.timeout(15000)
   }
 );


 if (emailResponse.ok) {
   const result = await emailResponse.json();
   emailSent = result.success === true;
 }
} catch {
 console.error("Order email delivery failed");
}
await audit("order approved");
await recordEmail(db,id,"approval",emailSent?"accepted":"not_confirmed");
return json({
 success: true,
 status: "approved",
 order_id: id,
 email_sent: emailSent
});
 }


// ADMIN EMAIL RETRY


if (method === "POST" && path === "/admin/resend-email") {
 let attemptedId = null;
 try {
   const body = await request.json();
   const id = String(body?.order_id || "");


   if (!UUID.test(id)) {
     return fail("Invalid order ID", 400);
   }


   const response = await fetch(
     base + "/rest/v1/orders?id=eq." +
     encodeURIComponent(id) +
     "&select=id,email,items,amount,token,paid,verified_at,upi_utr,rejected_at",
     { headers }
   );


   if (!response.ok) {
     return fail("Unable to load order", 502);
   }


   const orders = await response.json();


   if (orders.length !== 1 || !approved(orders[0])) {
     return fail("Approved order required", 403);
   }


   const order = orders[0];


   const productResponse = await fetch(
     base + "/rest/v1/products?id=eq." +
     encodeURIComponent(order.items[0]) +
     "&select=title",
     { headers }
   );


   if (!productResponse.ok) {
     return fail("Unable to load ebook", 502);
   }


   const products = await productResponse.json();


   if (products.length !== 1) {
     return fail("Ebook not found", 404);
   }


   if (!env.EMAIL_API_URL || !env.EMAIL_API_SECRET) {
     return fail("Email service not configured", 503);
   }


   attemptedId = id;
   const emailResponse = await fetch(
     env.EMAIL_API_URL,
     {
       method: "POST",
       headers: {
         "Content-Type": "application/json"
       },
       body: JSON.stringify({
         secret: env.EMAIL_API_SECRET,
         email: order.email,
         title: products[0].title,
         token: order.token,
         amount: order.amount,
         forceResend: true
       }),
       signal: AbortSignal.timeout(15000)
     }
   );


 if (!emailResponse.ok) {
 await recordEmail(db,id,"resend","not_confirmed");
 console.error("Email API HTTP status:", emailResponse.status);
 return fail("Email service HTTP error: " + emailResponse.status, 502);
}


const result = await emailResponse.json();


if (result.success !== true) {
 await recordEmail(db,id,"resend","not_confirmed");
 const allowedErrors = [
   "Unauthorized",
   "Invalid order details",
   "Please retry",
   "Daily email limit reached",
   "Email processing failed"
 ];


 const reason = allowedErrors.includes(result.error)
   ? result.error
   : "Unknown email error";


 console.error("Email API result:", reason);
 return fail("Email delivery failed: " + reason, 502);
}


   await audit("email resent");
   await recordEmail(db,id,"resend",result.alreadySent===true?"already_sent":"accepted");
   return json({
     success: true,
     email_sent: true,
     already_sent: result.alreadySent === true,
     order_id: id
   });


 } catch {
   if (attemptedId) await recordEmail(db,attemptedId,"resend","not_confirmed");
   console.error("Order email retry failed");
   return fail("Unable to send email", 502);
 }
}
 // ADMIN SALES STATISTICS


 if (method === "GET" && path === "/admin/stats") {
   let totalOrders = 0;
   let paidOrders = 0;
   let pendingOrders = 0;
   let rejectedOrders = 0;
   let totalRevenue = 0;
   let offset = 0;


   while (true) {
     const response = await fetch(
       base + "/rest/v1/orders" +
       "?select=id,amount,paid,verified_at,upi_utr,rejected_at" +
       "&order=id.asc&limit=500&offset=" + offset,
       { headers }
     );


     if (!response.ok) {
       return fail("Unable to load statistics", 502);
     }


     const orders = await response.json();


     if (orders.length === 0) break;


     for (const order of orders) {
       totalOrders++;


       if (approved(order)) {
         paidOrders++;
         totalRevenue += order.amount;
       } else if (order.rejected_at) {
         rejectedOrders++;
       } else {
         pendingOrders++;
       }
     }


     offset += orders.length;
   }


   return json({
     success: true,
     total_orders: totalOrders,
     paid_orders: paidOrders,
     pending_orders: pendingOrders,
     rejected_orders: rejectedOrders,
     total_revenue: totalRevenue,
     currency: "INR"
   });
 }


 // ADMIN CHECKOUT CONTROL


 if (method === "POST" && path === "/admin/checkout") {
   const body = await request.json();


   if (typeof body?.checkout_enabled !== "boolean") {
     return fail("Invalid checkout setting");
   }


   const response = await fetch(
     base + "/rest/v1/payment_settings?id=eq.1",
     {
       method: "PATCH",
       headers: {
         ...headers,
         Prefer: "return=representation"
       },
       body: JSON.stringify({
         checkout_enabled: body.checkout_enabled
       })
     }
   );


   if (!response.ok) {
     return fail("Unable to update checkout", 502);
   }


   const rows = await response.json();


   if (rows.length !== 1) {
     return fail("Payment settings not found", 409);
   }


   await audit("checkout setting changed");
   return json({
     success: true,
     checkout_enabled: rows[0].checkout_enabled
   });
 }


 return fail("Not found", 404);
};


// END OF SECTION 4
// SECTION 5 - CUSTOMER ENDPOINTS


export default {
 async fetch(request, env) {
 const origin = request.headers.get("Origin");
 const pathname = new URL(request.url).pathname;


 const response = await this.handleRequest(request, env);


 if (
   ADMIN_ORIGINS.has(origin) &&
   request.method === "GET" &&
   (pathname === "/payment-settings" ||
    pathname === "/products" || pathname === "/marketing")
 ) {
   const headers = new Headers(response.headers);


   headers.set("Access-Control-Allow-Origin", origin);
   headers.append("Vary", "Origin");


   return new Response(response.body, {
     status: response.status,
     statusText: response.statusText,
     headers
   });
 }


 return response;
},


async handleRequest(request, env) {
   const method = request.method;
   const path = new URL(request.url).pathname;


   if (method === "OPTIONS") {
 const origin = request.headers.get("Origin");


 const allowed = path.startsWith("/admin/")
   ? ADMIN_ORIGINS.has(origin)
   : origin === ORIGIN;


 if (!allowed) {
   return fail("Forbidden", 403);
 }


 return new Response(null, {
   status: 204,
   headers: {
     ...cors,
     "Access-Control-Allow-Origin": origin,
     "Vary": "Origin"
   }
 });
}


   try {
     if (
       !env.SUPABASE_URL ||
       !env.SUPABASE_SECRET_KEY
     ) {
       const response = fail("Backend unavailable", 503);
const origin = request.headers.get("Origin");
const headers = new Headers(response.headers);


if (
 path.startsWith("/admin/") &&
 ADMIN_ORIGINS.has(origin)
) {
 headers.set("Access-Control-Allow-Origin", origin);
 headers.append("Vary", "Origin");
}


return new Response(response.body, {
 status: response.status,
 headers
});
     }


     const db = connect(env);
     const { base, headers } = db;


   if (path.startsWith("/admin/")) {
 const response = await handleAdmin(
   request, env, db, path
 );


 const origin = request.headers.get("Origin");
 const headers = new Headers(response.headers);


 if (ADMIN_ORIGINS.has(origin)) {
   headers.set("Access-Control-Allow-Origin", origin);
   headers.append("Vary", "Origin");
 }


 return new Response(response.body, {
   status: response.status,
   headers
 });
}


     if(method==='GET'&&path==='/marketing'){
       const r=await fetch(base+'/rest/v1/website_settings?id=eq.1&select=banner,instagram_enabled',{headers});return r.ok?json((await r.json())[0]||{}):fail('Settings unavailable',502);
     }
     if(method==='GET'&&path.startsWith('/sample/')){
       const id=path.slice(8);if(!PRODUCT.test(id))return fail('Sample unavailable',404);
       if(!await rateLimit(request,env,'sample'))return fail('Too many requests',429);
       const r=await fetch(base+'/rest/v1/products?select=sample_path&id=eq.'+encodeURIComponent(id)+'&active=eq.true&sample_enabled=eq.true',{headers});
       if(!r.ok)return fail('Sample unavailable',502);
       const rows=await r.json();if(rows.length!==1||!sampleKey(rows[0].sample_path))return fail('Sample unavailable',404);
       const pdf=await fetch(base+'/storage/v1/object/authenticated/ebook-samples/'+rows[0].sample_path,{headers});
       if(!pdf.ok)return fail('Sample unavailable',502);
       return new Response(pdf.body,{headers:{...cors,'Content-Type':'application/pdf','Content-Disposition':'attachment; filename="'+id+'-sample.pdf"'}});
     }
     // PRODUCTS AND HEALTH


     if (
       method === "GET" &&
       (path === "/" || path === "/products")
     ) {
       const response = await fetch(
         base +
         "/rest/v1/products" +
         "?select=id,title,price,description,category,cover_path,learning_outcomes,page_count,language,featured,sample_path,sample_enabled&active=eq.true",
         { headers }
       );


       if (!response.ok) {
         return fail("Products unavailable", 502);
       }


       const products = await response.json();


       if (path === "/products") {
         return json(products.map(({cover_path,sample_path,sample_enabled,...p})=>({...p,sample_available:sample_enabled===true&&sampleKey(sample_path),cover_url:cover_path?base+"/storage/v1/object/public/ebook-covers/"+encodeURIComponent(cover_path):null})));
       }


       return json({
         message: "SmartAnalyticsStudio Backend",
         status: "online",
         database: "connected",
         products: products.length,
         version: "3.4-free-samples-production"
       });
     }


     // PAYMENT SETTINGS


     if (
       method === "GET" &&
       path === "/payment-settings"
     ) {
       const settings =
         await getPaymentSettings(db);


       if (!isCheckoutOpen(env, settings)) {
         return json({
           checkout_enabled: false
         });
       }


       return json({
         checkout_enabled: true,
         upi_id: settings.upi_id,
         recipient_name: settings.recipient_name,
         qr_enabled: settings.qr_enabled,
         upi_enabled: settings.upi_enabled,
         qr_path: settings.qr_path,
         qr_url: settings.qr_enabled
           ? base +
             "/storage/v1/object/public/" +
             "payment-assets/" +
             encodeURIComponent(settings.qr_path)
           : null
       });
     }


     if (
       method === "POST" &&
       request.headers.get("Origin") !== ORIGIN
     ) {
       return fail("Forbidden", 403);
     }


     // CREATE ORDER


     if (method === 'POST' && path === '/coupon-quote') {
       if (!await rateLimit(request,env,'quote')) return fail('Too many requests',429);
       if (!isCheckoutOpen(env,await getPaymentSettings(db))) return fail('Checkout is not open',503);
       const p=await request.json(), code=String(p.coupon_code||'').trim().toUpperCase();
       if (!PRODUCT.test(p.product_id||'')||(code&&!/^[A-Z0-9_-]{3,32}$/.test(code))) return fail('Invalid product or coupon');
       const r=await fetch(base+'/rest/v1/products?select=price&active=eq.true&id=eq.'+encodeURIComponent(p.product_id),{headers});
       if(!r.ok)return fail('Product unavailable',502);
       const [product]=await r.json(); if(!product)return fail('Product unavailable',404);
       let discount=0;
       if(code){const cr=await fetch(base+'/rest/v1/coupons?select=*&code=eq.'+encodeURIComponent(code),{headers});if(!cr.ok)return fail('Coupon unavailable',502);const [c]=await cr.json();if(!c||c.archived||!c.active||(c.expires_at&&Date.parse(c.expires_at)<=Date.now())||(c.usage_limit!==null&&c.used>=c.usage_limit))return fail('Coupon unavailable');discount=c.kind==='percent'?Math.floor(product.price*c.value/100):c.value;}
       if(product.price-discount<=0)return fail('Coupon not valid for this product');
       return json({amount:product.price-discount,discount,code});
     }
     if (
       method === "POST" &&
       path === "/create-order"
     ) {
       if (!await rateLimit(
         request, env, "create"
       )) {
         return fail("Too many requests", 429);
       }


       const settings =
         await getPaymentSettings(db);


       if (!isCheckoutOpen(env, settings)) {
         return fail("Checkout is not open", 503);
       }


       const length = Number(
         request.headers.get("Content-Length")
       );


       if (length > MAX + 65536) {
         return fail("Receipt too large", 413);
       }


       let p;


       try {
         p = await readOrder(request);
       } catch {
         return fail("Invalid order data");
       }


       if (!p || typeof p !== "object") {
         return fail("Invalid order data");
       }


       const email = typeof p.email === "string"
         ? p.email.trim().toLowerCase()
         : "";


       const utr = typeof p.utr === "string"
         ? p.utr.trim()
         : "";


       const productId =
         typeof p.product_id === "string"
           ? p.product_id.trim()
           : "";


       if (
         email.length > 254 ||
         !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
       ) {
         return fail("Invalid email");
       }


       if (utr && !UTR.test(utr)) {
         return fail("Invalid UPI reference");
       }


       if (!PRODUCT.test(productId)) {
         return fail("Invalid product");
       }


       if (
         !STATES.has(p.billing_state) ||
         p.billing_country !== "India" ||
         p.india_confirmed !== true
       ) {
         return fail("India billing required");
       }


       const file = p.file === null
         ? null
         : await detect(p.file);


       if (p.file !== null && !file) {
         return fail(
           "Invalid receipt. Use JPG, PNG or PDF up to 2 MB"
         );
       }


       if (!utr && !file) {
         return fail(
           "Enter UPI reference or upload receipt"
         );
       }


       const productResponse = await fetch(
         base +
         "/rest/v1/products" +
         "?select=id,price&active=eq.true&id=eq." +
         encodeURIComponent(productId) +
         "&limit=2",
         { headers }
       );


       if (!productResponse.ok) {
         return fail("Product unavailable", 502);
       }


       const products =
         await productResponse.json();


       if (products.length !== 1) {
         return fail("Product not found", 404);
       }


       const product = products[0];


       if (
         !Number.isSafeInteger(product.price) ||
         product.price <= 0
       ) {
         return fail("Invalid product price", 502);
       }


       const code=String(p.coupon_code||'').trim().toUpperCase();
       const quoted=p.quoted_amount;
       if ((code&&!/^[A-Z0-9_-]{3,32}$/.test(code))||!Number.isSafeInteger(quoted)||quoted<=0) return fail('Valid checkout quote required');
       const token = crypto.randomUUID();
       let receipt = null;


       if (file) {
         receipt =
           crypto.randomUUID() + "." + file.ext;


         const upload = await fetch(
           base +
           "/storage/v1/object/payment-receipts/" +
           encodeURIComponent(receipt),
           {
             method: "POST",
             headers: {
               ...headers,
               "Content-Type": file.type,
               "x-upsert": "false"
             },
             body: p.file
           }
         );


         if (!upload.ok) {
           return fail("Receipt upload failed", 502);
         }
       }


       const orderResponse = await fetch(
         base + "/rest/v1/rpc/sas_coupon_order",
         {
           method: "POST",
           headers: {
             ...headers,
             Prefer: "return=minimal"
           },
           body: JSON.stringify({p_code:code,p_amount:quoted,p_order:{
             email,
             items: [product.id],
             amount: product.price,
             upi_utr: utr || null,
             payment_receipt_path: receipt,
             billing_state: p.billing_state,
             billing_country: "India",
             india_confirmed: true,
             token,
             paid: false
           }})
         }
       );


       if (!orderResponse.ok) {
         if (receipt) {
           await fetch(
             base +
             "/storage/v1/object/payment-receipts/" +
             encodeURIComponent(receipt),
             {
               method: "DELETE",
               headers
             }
           ).catch(() => {});
         }


         if (orderResponse.status === 409) {
           return fail(
             "Duplicate payment reference", 409
           );
         }


         return fail("Unable to create order: price or coupon may have changed. Do not pay again; contact support.", 409);
       }


       return json({
         success: true,
         status: "pending",
         token,
         amount: quoted,
         message: "Awaiting manual payment verification"
       }, 201);
     }


     // ORDER STATUS AND DOWNLOAD


     if (
       method === "POST" &&
       (
         path === "/order-status" ||
         path === "/download"
       )
     ) {
       if (!await rateLimit(
         request, env, path
       )) {
         return fail("Too many requests", 429);
       }


       let body;


       try {
         body = await request.json();
       } catch {
         return fail("Invalid JSON");
       }


       const token = body?.token;


       if (
         typeof token !== "string" ||
         !UUID.test(token)
       ) {
         return fail("Invalid token");
       }


       const response = await fetch(
         base +
         "/rest/v1/orders" +
         "?select=items,paid,verified_at,upi_utr,rejected_at,rejection_reason" +
         "&token=eq." +
         encodeURIComponent(token) +
         "&limit=2",
         { headers }
       );


       if (!response.ok) {
         return fail("Order unavailable", 502);
       }


       const orders = await response.json();


       if (orders.length !== 1) {
         return fail("Order not found", 404);
       }


       const order = orders[0];
       const ready = approved(order);


       if (path === "/order-status") {
         return json({
           status: ready ? "approved" : order.rejected_at ? "rejected" : "pending",
           ...(order.rejected_at ? {reason: order.rejection_reason} : {})
         });
       }


       if (!ready) {
         return fail("Payment not verified", 403);
       }


       const productId = order.items?.[0];


       if (
         typeof productId !== "string" ||
         !PRODUCT.test(productId)
       ) {
         return fail("Invalid order", 502);
       }


       const productResponse = await fetch(
         base +
         "/rest/v1/products" +
         "?select=id,file_path&id=eq." +
         encodeURIComponent(productId) +
         "&limit=2",
         { headers }
       );


       if (!productResponse.ok) {
         return fail("Ebook unavailable", 502);
       }


       const products =
         await productResponse.json();


       if (
         products.length !== 1 ||
         typeof products[0].file_path !== "string" ||
         !products[0].file_path
       ) {
         return fail("Ebook not found", 404);
       }


       const signedResponse = await fetch(
         base +
         "/storage/v1/object/sign/ebooks/" +
         encodePath(products[0].file_path),
         {
           method: "POST",
           headers,
           body: JSON.stringify({
             expiresIn: 600
           })
         }
       );


       if (!signedResponse.ok) {
         return fail("Download unavailable", 502);
       }


       const signed =
         await signedResponse.json();


       if (
         typeof signed.signedURL !== "string" ||
         !signed.signedURL.startsWith("/object/sign/")
       ) {
         return fail("Invalid download URL", 502);
       }


       try { await fetch(base+'/rest/v1/download_events',{method:'POST',headers,body:JSON.stringify({product_id:products[0].id || 'unknown'})}); } catch {}
       return json({
 download_url:
   base + "/storage/v1" + signed.signedURL + "&download=",
 expires_in: 600
});
     }


     return fail("Not found", 404);


   } catch {
 const response = fail("Backend error", 500);
 const origin = request.headers.get("Origin");
 const headers = new Headers(response.headers);


 if (
   path.startsWith("/admin/") &&
   ADMIN_ORIGINS.has(origin)
 ) {
   headers.set("Access-Control-Allow-Origin", origin);
   headers.append("Vary", "Origin");
 }


 return new Response(response.body, {
   status: response.status,
   headers
 });
}
 }
};


// END OF SECTION 5

