(() => {
const host=document.getElementById('sasBanner'),root=host.attachShadow({mode:'open'});
root.append(document.getElementById('sasTemplate').content.cloneNode(true));
const view=root.getElementById('guideDetails'), lesson=root.getElementById('lesson');
root.getElementById('tryLesson').onclick=()=>lesson.showModal();
root.getElementById('dismissLesson').onclick=()=>lesson.close();
const findGuide=()=>typeof books!=='undefined' && books.find(item=>item.id==='SAS-EB-001');
function updateLabel(){
 const guide=findGuide();
 view.textContent=guide?'View ebook · ₹'+(guide.price/100).toLocaleString('en-IN'):'Explore ebooks →'
}
view.onclick=()=>findGuide()?showBookDetail('SAS-EB-001'):document.getElementById('shop').scrollIntoView();
new MutationObserver(updateLabel).observe(document.getElementById('products'),{childList:true});
updateLabel();
let visible=true;

const c=root.querySelector('canvas'),g=c.getContext('2d'),v=root.querySelector('#volume'),b=root.querySelector('#motion'),pi=Math.PI*2;
let t=0,last=performance.now(),play=!matchMedia('(prefers-reduced-motion: reduce)').matches,drag=0,x=null;
function frame(a){
let w=c.clientWidth,h=c.clientHeight;if(c.width!=2*w||c.height!=2*h){c.width=w*2;c.height=h*2;g.scale(2,2)}
g.clearRect(0,0,w,h);let k=Math.sin(a),u=Math.cos(a);
v.style.transform='translateY('+(-9-13*k)+'px) rotateZ('+(-4+2*u)+'deg) rotateY('+(21+18*k+drag)+'deg) rotateX('+(5+4*u)+'deg)';v.style.setProperty('--shine',(95*u)+'%');
g.save();g.translate(w/2,h*.912);g.scale(1,.1);let r=w*(.34+.03*k),f=g.createRadialGradient(0,0,0,0,0,r);f.addColorStop(0,'#000c');f.addColorStop(.7,'#13bfc53d');f.addColorStop(1,'#13bfc500');g.fillStyle=f;g.fillRect(-r,-r,2*r,2*r);g.restore();
for(let j=0;j<10;j++){g.beginPath();for(let i=0;i<=100;i++){let m=i/100,y=h*(.58-.23*m+.093*Math.sin(m*7+a+j*.12)+.018*j);g.lineTo(m*w,y)}g.strokeStyle=j==4?'#46dadab0':'#48b3cb33';g.stroke()}
for(let i=0;i<42;i++){g.fillStyle=i%5?'#aaf9ff77':'#ffd08a';g.beginPath();g.arc(w*(.065+.87*((i*.618)%1)),h*(.09+.77*((i*.3813)%1)) + 10*Math.sin(a+i),.9+.65*Math.sin(i*7+a),0,pi);g.fill()}
}
function state(){b.textContent=play?'Ⅱ':'▶';b.setAttribute('aria-label',play?'Pause animation':'Play animation')}
b.onclick=()=>{play=!play;state()};v.onpointerdown=e=>{v.setPointerCapture(e.pointerId);x=e.clientX};v.onpointermove=e=>{if(x!==null){drag=Math.max(-62,Math.min(48,(e.clientX-x)*.55));frame(t)}};v.onlostpointercapture=()=>{x=null;drag=0;frame(t)};
function tick(n){if(play&&visible){t+=(n-last)*pi/6000;frame(t)}last=n;requestAnimationFrame(tick)}state();frame(0);window.addEventListener('resize',()=>frame(t));
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=performance.now()}).observe(host);requestAnimationFrame(tick)

new ResizeObserver(()=>frame(t)).observe(c);
})();