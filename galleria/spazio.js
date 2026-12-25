/* Galleria: «Metti la Luna», «Dove si trova» e il viaggio in scala. Dati: cielo.js (stelle, posizioni delle foto) e SP (testi e distanze, da pagina.py). */
(()=>{const LUNA=31.1/60,R=Math.PI/180,calma=matchMedia('(prefers-reduced-motion:reduce)').matches,D=SP.dati,ORD=SP.ordine,$=(e,s)=>e.querySelector(s),mini={};
const immagine=k=>{if(!mini[k]){const i=mini[k]=new Image();i.fatti=[];i.onload=()=>i.fatti.forEach(f=>f());i.src='img/'+k+'_mini.jpg'}return mini[k]},pronta=i=>i.complete&&i.naturalWidth;
const fotoLuna=new Image();fotoLuna.src='luna.webp';/* Luna piena di Dino, Seestar S50, 5/11/2025, riportata al diametro medio di 31,1' */
function tela(c){const d=devicePixelRatio||1,w=c.clientWidth,h=c.clientHeight;if(!w)return null;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);return[x,w,h]}
function scritta(x,t,X,Y,c='#d8dee9',a='left',s=13){x.font=`${s}px -apple-system,Segoe UI,Roboto,sans-serif`;x.textAlign=a;x.lineWidth=4;x.strokeStyle='#05070bcc';x.strokeText(t,X,Y);x.fillStyle=c;x.fillText(t,X,Y)}
function anima(da,a,ms,f){if(calma){f(a);return{}}const t0=performance.now(),id={};requestAnimationFrame(function p(t){if(id.stop)return;const u=Math.min(1,Math.max(0,(t-t0)/ms)),e=u*u*(3-2*u);f(da+(a-da)*e);if(u<1)requestAnimationFrame(p)});return id}

const SPOSTA={Ori:[78,4.5],And:[4,33]};
/* orizzonte: tempo siderale, altezza e azimut (nord 0°, est 90°). Senza precessione né rifrazione: errore sotto mezzo grado */
const giorni=t=>t/864e5+2440587.5-2451545,sider=(t,lon)=>(280.46061837+360.98564736629*giorni(t)+lon)*R;
function orizz(ra,dec,t,q){const H=sider(t,q.lon)-ra*R,d=dec*R,f=q.lat*R,s=Math.sin(d)*Math.sin(f)+Math.cos(d)*Math.cos(f)*Math.cos(H);return[Math.asin(Math.max(-1,Math.min(1,s))),Math.atan2(-Math.cos(d)*Math.sin(H),Math.sin(d)*Math.cos(f)-Math.cos(d)*Math.cos(H)*Math.sin(f))]}
function sole(t,q){const n=giorni(t),g=(357.528+.9856003*n)*R,L=(280.46+.9856474*n+1.915*Math.sin(g)+.02*Math.sin(2*g))*R,e=23.439*R;return orizz(Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L))/R,Math.asin(Math.sin(e)*Math.sin(L))/R,t,q)[0]/R}
/* luogo: Bivio di Cava Manara; per chi è in un fuso lontano, stessa latitudine e longitudine del suo fuso */
const fuso=-Math.max(new Date(2026,0,1).getTimezoneOffset(),new Date(2026,6,1).getTimezoneOffset())/4,qui={lat:45.1,lon:9.1,tipo:'casa'};if(Math.abs(fuso-15)>25){qui.lon=fuso;qui.tipo='fuso'}
const casa={lat:qui.lat,lon:qui.lon,tipo:qui.tipo};let chiesta=0;
/* la prossima sera in cui l'oggetto è alto col cielo buio, in ora solare del luogo (17:00-00:30); null se da lì non si alza mai abbastanza */
function momento(o){const ora=Date.now(),H=36e5,s=ora/H+qui.lon/15,g0=Math.floor(s/24)+(s%24>22.5?1:0);let top=[8,null];
 for(let g=0;g<365;g+=g<1?1:7){const a=((g0+g)*24+17-qui.lon/15)*H;let m=[-99,null];for(let t=Math.ceil(a/9e5)*9e5;t<a+7.5*H;t+=9e5)if(t>=ora&&sole(t,qui)<-12){const h=orizz(o[0],o[1],t,qui)[0]/R;if(h>m[0])m=[h,t]}if(m[0]>28)return m[1];if(m[0]>top[0]+3)top=m}return top[1]}
/* posizione del browser: chiesta alla prima mappa aperta, usata solo qui dentro */
function dove(no,auto){const prima=qui.lat+','+qui.lon;if(!navigator.geolocation)return no&&no();navigator.geolocation.getCurrentPosition(p=>{if(!auto||prima===qui.lat+','+qui.lon)luogo(p.coords.latitude,p.coords.longitude,'mia')},()=>no&&no(),{timeout:15000,maximumAge:6e5})}
function luogo(lat,lon,tipo){qui.lat=Math.max(-89.9,Math.min(89.9,lat));qui.lon=((lon+540)%360+360)%360-180;qui.tipo=tipo;mappe.forEach(m=>m.scrivi())}

/* mappa: proiezione stereografica centrata sulla foto, con lo zenit in alto come si vede a occhio; barra della bussola sotto, altezza sul bordo */
const BX=44,BY=46;
function mappa(cv,k,T,quando){const S=CIELO.foto[k],q=D[k],[a0,d0]=S.c.map(v=>v*R),img=immagine(k),m=S.m,ui=T.ui;let s=0,corsa;
 const cosd=(a,d)=>Math.sin(d0)*Math.sin(d*R)+Math.cos(d0)*Math.cos(d*R)*Math.cos(a*R-a0),lim=Math.cos(62*R),su=CIELO.stelle.filter(v=>cosd(v[0],v[1])>lim),li=CIELO.linee.filter(l=>cosd(l[0],l[1])>lim&&cosd(l[2],l[3])>lim),no=CIELO.nomi.filter(c=>T.cost[c[0]]&&cosd(c[1],c[2])>lim);
 const lato=Math.hypot(S.w*Math.hypot(m[0][0],m[1][0]),S.h*Math.hypot(m[0][1],m[1][1])),FINE=Math.max(1.5,lato*1.12),guida=v=>q.via.some(p=>Math.hypot((p[0]-v[0])*Math.cos(v[1]*R),p[1]-v[1])<.1),lontano=Math.max(...q.via.map(p=>Math.acos(Math.min(1,cosd(...p)))/R)),META=Math.log(Math.max(22,Math.min(45,lontano*2.5))/80)/Math.log(FINE/80);
 const gradi=(v,d)=>v.toFixed(d).replace('.',ui.virgola)+'°',passo=(p,min)=>[.1,.2,.5,1,2,5,10,15,30,45].find(g=>g*p>=min)||90;
 function dis(){const tl=tela(cv);if(!tl)return;const[x,W0,H0]=tl,w=W0-BX,h=H0-BY,t=quando(),[A0,Z0]=orizz(S.c[0],S.c[1],t,qui),campo=80*Math.pow(FINE/80,s),K=Math.min(w,h)/campo,sA=Math.sin(A0),cA=Math.cos(A0);
  const PO=(al,az)=>{const b=az-Z0,k=2/(1+sA*Math.sin(al)+cA*Math.cos(al)*Math.cos(b));return[w/2+k*Math.cos(al)*Math.sin(b)/R*K,h/2-k*(cA*Math.sin(al)-sA*Math.cos(al)*Math.cos(b))/R*K]},P=(a,d)=>PO(...orizz(a,d,t,qui)),dentro=(X,Y)=>X>-20&&X<w+20&&Y>-20&&Y<h+20;
  x.save();x.beginPath();x.rect(BX,0,w,h);x.clip();x.translate(BX,0);
  x.strokeStyle='#3d5a80';x.lineWidth=1;x.globalAlpha=Math.min(1,campo/6);x.beginPath();for(const l of li){x.moveTo(...P(l[0],l[1]));x.lineTo(...P(l[2],l[3]))}x.stroke();x.globalAlpha=1;
  /* versori sullo schermo di un grado verso est e verso nord: servono a ruotare la foto */
  const e=.01,pe=P(S.c[0]+e/Math.cos(d0),S.c[1]),pn=P(S.c[0],S.c[1]+e),eE=[(pe[0]-w/2)/e,(pe[1]-h/2)/e],eN=[(pn[0]-w/2)/e,(pn[1]-h/2)/e],col=i=>[eE[0]*m[0][i]+eN[0]*m[1][i],eE[1]*m[0][i]+eN[1]*m[1][i]],cx=col(0),cy=col(1);
  const f=Math.max(0,Math.min(1,(9-campo)/5));if(f&&pronta(img)){const j=S.w/img.naturalWidth;x.save();x.globalAlpha=f;x.transform(cx[0]*j,cx[1]*j,cy[0]*j,cy[1]*j,w/2,h/2);x.drawImage(img,-img.naturalWidth/2,-img.naturalHeight/2);x.restore()}
  const mg=campo>50?4.3:5.2;if(f<1){x.fillStyle='#fff';x.globalAlpha=1-f;for(const v of su){if(v[2]>mg)continue;const p=P(v[0],v[1]);if(!dentro(...p))continue;x.beginPath();x.arc(p[0],p[1],Math.max(.7,(5.6-v[2])*.62),0,7);x.fill()}x.globalAlpha=1}
  const occ=[[0,h-46,campo>5?235:0,h]],metti=(n,X,Y,al,c,s)=>{x.font=`${s}px -apple-system,Segoe UI,Roboto,sans-serif`;const m=x.measureText(n).width,X0=al==='center'?X-m/2:al==='right'?X-m:X,z=[X0-3,Y-s,X0+m+3,Y+5];if(z[0]<0||z[2]>w||z[1]<0||z[3]>h||occ.some(o=>z[0]<o[2]&&z[2]>o[0]&&z[1]<o[3]&&z[3]>o[1]))return false;occ.push(z);scritta(x,n,X,Y,c,al,s);return true};
  /* terra: fuori dal cerchio dell'orizzonte (o dentro, se l'oggetto è tramontato) */
  if(Math.abs(A0)>1e-3){const gi=2*Math.tan(A0/2)/R*K,ss=2/Math.tan(A0/2)/R*K,r=Math.abs(gi+ss)/2,Y=h/2+(gi-ss)/2;if(r<4e5){x.beginPath();if(A0>0)x.rect(-10,-10,w+20,h+20);x.arc(w/2,Y,r,0,2*Math.PI);x.fillStyle='#1c2a1edd';x.fill('evenodd');x.beginPath();x.arc(w/2,Y,r,0,2*Math.PI);x.strokeStyle='#7fae86';x.lineWidth=1.5;x.stroke()}}
  for(let i=0;i<8;i++){const p=PO(0,i*45*R);if(Math.cos(i*45*R-Z0)>-.2&&dentro(...p))metti(ui.punti[i],p[0],p[1]+17,'center','#a9d6b0',14)}
  const r0=Math.max(16,lato/2*K);
  if(campo>12){occ.push([w/2-r0,h/2-r0,w/2+r0,h/2+r0]);metti(T.foto[k].nome,w/2,h/2-r0-8,'center','#ff9b9b',14)}
  if(campo>FINE*1.6)for(const v of su.filter(v=>T.stelle[v[3]]&&(guida(v)||v[3]!=='52 Cyg'||campo<30)).sort((a,b)=>guida(b)-guida(a)||a[2]-b[2])){const p=P(v[0],v[1]);if(!dentro(...p))continue;const n=T.stelle[v[3]],vic=Math.hypot(p[0]-w/2,p[1]-h/2)<r0+6;
   if(vic&&campo>12){metti(n,w/2+r0+7,p[1]-2,'left','#d8dee9',13)||metti(n,w/2+r0+7,h/2+r0+12,'left','#d8dee9',13);continue}metti(n,p[0]+8,p[1]+15,'left','#d8dee9',13)||metti(n,p[0]+8,p[1]-6,'left','#d8dee9',13)||metti(n,p[0]-8,p[1]+15,'right','#d8dee9',13)||metti(n,p[0]-8,p[1]-6,'right','#d8dee9',13)}
  if(campo>20)for(const c of no){const p=P(...(SPOSTA[c[0]]||[c[1],c[2]]));for(const d of[0,-18,18,-34,34])if(Math.hypot((p[0]-w/2)*.6,p[1]+d-h/2)>r0+40&&metti(T.cost[c[0]].toUpperCase(),p[0],p[1]+d,'center','#7da7d9',11.5))break}
  if(campo>FINE*1.6){x.strokeStyle='#f2c94c';x.setLineDash([5,5]);x.lineWidth=1.5;x.beginPath();q.via.forEach((v,i)=>x[i?'lineTo':'moveTo'](...P(...v)));x.stroke();x.setLineDash([])}
  const an=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>[w/2+cx[0]*i*S.w/2+cy[0]*j*S.h/2,h/2+cx[1]*i*S.w/2+cy[1]*j*S.h/2]);
  x.strokeStyle='#ff6b6b';x.lineWidth=2;x.beginPath();an.forEach((p,i)=>x[i?'lineTo':'moveTo'](...p));x.closePath();x.stroke();
  if(campo>12){x.beginPath();x.arc(w/2,h/2,r0,0,7);x.stroke()}
  if(campo<14){const r=LUNA/2*K,rf=LUNA/2*Math.min(w,h)/FINE,z=K*FINE/Math.min(w,h),
   /* angolo più lontano dalla foto a ingrandimento massimo, così la Luna non ci finisce sopra */
   fuori=(X,Y)=>{const u=[cx,cy].map((c,i)=>{const n=Math.hypot(...c);return Math.max(0,Math.abs((X*c[0]+Y*c[1])/n)-n/z*(i?S.h:S.w)/2)});return Math.hypot(...u)},
   [sx,sy]=[[1,-1],[-1,-1],[1,1],[-1,1]].map(([a,b])=>[a,b,fuori(a*(w/2-rf-12),b*(h/2-rf-(b>0?30:12)))]).reduce((m,v)=>v[2]>m[2]+3?v:m),X=sx>0?w-r-12:r+12,Y=sy<0?r+12:h-r-(campo>5?64:30);if(pronta(fotoLuna))x.drawImage(fotoLuna,X-r,Y-r,2*r,2*r);else{x.fillStyle='#e6e2d6';x.beginPath();x.arc(X,Y,r,0,7);x.fill()}scritta(x,ui.luna,X,Y+r+17,'#e6e2d6','center')}
  if(campo>5){const g=campo>18?[10,ui.pugno]:[1,ui.grado],l=g[0]*K;x.strokeStyle='#d8dee9';x.lineWidth=2;x.beginPath();x.moveTo(14,h-20);x.lineTo(14,h-14);x.lineTo(14+l,h-14);x.lineTo(14+l,h-20);x.stroke();scritta(x,g[1],14,h-27)}
  x.restore();
  /* altezza sull'orizzonte, sul bordo sinistro: vale lungo la verticale della foto */
  x.fillStyle='#111820';x.fillRect(0,0,BX,H0);x.fillRect(0,h,W0,BY);x.lineWidth=1;const al0=A0/R,az0=(Z0/R+360)%360,pa=passo(K,34),da=pa<1?1:0,yA=a=>h/2-2*Math.tan((a-al0)*R/2)/R*K;
  for(let i=Math.ceil((al0-90)/pa);i*pa<al0+90;i++){const a=i*pa,Y=yA(a);if(a<-90||a>90||Y<8||Y>h-6)continue;const v=Math.abs(a)<1e-6;x.strokeStyle=v?'#7fae86':'#8b949e';x.beginPath();x.moveTo(BX-7,Y);x.lineTo(BX,Y);x.stroke();if(Math.abs(Y-h/2)>17)scritta(x,gradi(a,da),BX-9,Y+4,v?'#a9d6b0':'#aeb8c4','right',11.5)}
  /* bussola: azimut lungo l'orizzontale della foto */
  const yB=h,xZ=z=>{const b=(z-az0)*R,c=Math.cos(b)*cA;/* punto dell'orizzontale della foto con quell'azimut */const te=Math.atan2(Math.sin(b)*cA,Math.cos(b));return Math.abs(b)<Math.PI/2?BX+w/2+2*Math.tan(te/2)/R*K:null},pz=passo(K*cA,44),dz=pz<1?1:0;let ult=-99;
  for(let i=Math.ceil((az0-89)/pz);i*pz<az0+89;i++){const z=i*pz,X=xZ(z);if(X===null||X<BX+4||X>W0-4)continue;const g=((z%360)+360)%360,c=Math.abs(g/45-Math.round(g/45))<1e-6;x.strokeStyle=c?'#f2c94c':'#8b949e';x.beginPath();x.moveTo(X,yB);x.lineTo(X,yB+(c?10:7));x.stroke();if(X>BX+14&&X<W0-14&&Math.abs(X-BX-w/2)>34&&X-ult>30){scritta(x,gradi(g,dz),X,yB+21,'#aeb8c4','center',11.5);ult=X}}
  let car=[];for(let i=-8;i<16;i++){const X=xZ(i*45);if(X!==null&&X>BX+12&&X<W0-12)car.push([X,ui.punti[((i%8)+8)%8]])}
  for(const[X,n]of car)if(Math.abs(X-BX-w/2)>34)scritta(x,n,X,yB+38,n===ui.punti[0]?'#ff6b6b':'#f2c94c','center',14);
  x.fillStyle='#ff6b6b';x.beginPath();x.moveTo(BX+1,h/2);x.lineTo(BX-8,h/2-6);x.lineTo(BX-8,h/2+6);x.fill();scritta(x,gradi(al0,da),BX-10,h/2+5,'#ff9b9b','right',13);
  const X=BX+w/2;x.beginPath();x.moveTo(X,yB-1);x.lineTo(X-6,yB+8);x.lineTo(X+6,yB+8);x.fill();scritta(x,gradi(az0,dz),X,yB+23,'#ff9b9b','center',14);scritta(x,ui.punti[Math.round(az0/45)%8],X,yB+39,'#ff9b9b','center',14)}
 img.fatti.push(dis);dis();return{dis,META,vai(v,f){if(corsa)corsa.stop=1;corsa=anima(s,v,2200,z=>{s=z;dis();f(z)})},set(v){if(corsa)corsa.stop=1;s=v;dis()}}}

/* carte: Luna e mappa si creano solo quando servono */
const mappe=[];
document.querySelectorAll('.lingua main article').forEach((a,i)=>{const k=a.dataset.k,l=a.closest('.lingua').dataset.l,T=SP.testi[l],S=CIELO.foto[k],q=$(a,'.q'),bl=$(a,'.bl'),bd=$(a,'.bd'),pan=$(a,'.dove'),lato=LUNA/Math.hypot(S.m[0][0],S.m[1][0])/S.w*100,alto=lato*S.w/S.h;let u;
 bl.onclick=()=>{if(!u){u=document.createElement('div');u.className='luna';u.setAttribute('role','img');u.setAttribute('aria-label',T.ui.luna_aria);u.style.cssText=`width:${lato}%;left:${D[k].luna[0]}%;top:${D[k].luna[1]}%`;u.innerHTML='<img src="luna.webp" alt="" draggable="false">';q.append(u);let g;
   const metti=(x,y)=>{u.style.left=Math.max(-lato*.7,Math.min(100-lato*.3,x))+'%';u.style.top=Math.max(-alto*.7,Math.min(100-alto*.3,y))+'%'},dove=()=>[parseFloat(u.style.left),parseFloat(u.style.top)];
   u.onpointerdown=e=>{u.setPointerCapture(e.pointerId);g=[e.clientX,e.clientY,...dove()];e.preventDefault()};u.onpointermove=e=>{if(g)metti(g[2]+(e.clientX-g[0])/q.clientWidth*100,g[3]+(e.clientY-g[1])/q.clientHeight*100)};u.onpointerup=u.onpointercancel=()=>g=null;
   u.onkeydown=e=>{const z={ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-3],ArrowDown:[0,3]}[e.key];if(z){const p=dove();metti(p[0]+z[0],p[1]+z[1]);e.preventDefault()}};u.offsetWidth}
  const o=q.classList.toggle('on');bl.setAttribute('aria-pressed',o);$(bl,'span').textContent=o?T.ui.togli:T.ui.metti;u.tabIndex=o?0:-1;if(o){const b=q.getBoundingClientRect();if(b.top<-40)a.scrollIntoView({behavior:calma?'auto':'smooth'})}};
 let M;bd.onclick=()=>{const o=pan.hidden;pan.hidden=!o;bd.setAttribute('aria-expanded',o);if(!o)return;if(M)return M.dis();const r=$(pan,'input[type=range]'),bs=[...pan.querySelectorAll('[data-s]')],segna=v=>bs.forEach(b=>b.setAttribute('aria-pressed',Math.abs(b.dataset.s-v)<.02));const ogg=S.c,dt=$(pan,'.quando'),fr=$(pan,'.guarda'),due=n=>String(n).padStart(2,'0');let tq=Date.now(),avviso='';const lat=$(pan,'.lat'),lon=$(pan,'.lon'),cit=$(pan,'.citta'),su=$(pan,'[data-t=su]');
  const scrivi=()=>{const d=new Date(tq);dt.value=`${d.getFullYear()}-${due(d.getMonth()+1)}-${due(d.getDate())}T${due(d.getHours())}:${due(d.getMinutes())}`;const[al,az]=orizz(ogg[0],ogg[1],tq,qui).map(v=>v/R),z=(az+360)%360,pg=(Math.round(al/5)/2).toString().replace('.',T.ui.virgola),v={dir:T.ui.versi[Math.round(z/45)%8],az:Math.round(z)%360,alt:Math.round(al),p:pg};
   const mai=90-Math.abs(qui.lat-ogg[1])<0,best=momento(ogg);su.disabled=!best;su.textContent=T.ui.tempi[1]+(best?': '+new Date(best).toLocaleString(l,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}):'');lat.value=qui.lat.toFixed(2);lon.value=qui.lon.toFixed(2);const c=[...cit.options].find(o=>o.value===qui.lat.toFixed(2)+','+qui.lon.toFixed(2)&&qui.tipo!=='mia');cit.value=c?c.value:'';const orol=Math.abs((qui.lon/15+new Date(tq).getTimezoneOffset()/60+36)%24-12)>2.6?' '+T.ui.orologio:'';
   fr.innerHTML=(mai?T.ui.mai:al<0?T.ui.sotto:al>75?T.ui.testa:T.ui.guarda).replace(/\{(\w+)\}/g,(m,n)=>v[n])+(sole(tq,qui)>-9&&al>0?' '+T.ui.chiaro:'')+` <span class="nota">${T.ui.luogo[qui.tipo]}${orol}${avviso?' '+avviso:''}</span>`;if(M)M.dis()};
  M=mappa($(pan,'canvas'),k,T,()=>tq);mappe.push(M);M.scrivi=scrivi;scrivi();dt.onchange=()=>{const v=new Date(dt.value).getTime();if(v){tq=v;scrivi()}};cit.onchange=()=>{if(cit.value){avviso='';const[a,b]=cit.value.split(',').map(Number);a===casa.lat&&b===casa.lon?luogo(a,b,casa.tipo):luogo(a,b,'scelto')}};lat.onchange=lon.onchange=()=>{const a=parseFloat(lat.value),b=parseFloat(lon.value);avviso='';isFinite(a)&&isFinite(b)?luogo(a,b,'scelto'):scrivi()};if(!chiesta){chiesta=1;dove(null,1)}
  pan.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{const c=b.dataset.t;if(c==='ora')tq=Date.now();else if(c==='su')tq=momento(ogg)||tq;else if(c==='qui'){avviso='';dove(()=>{avviso=T.ui.negata;scrivi()});return}else tq+=c*36e5;scrivi()});bs[1].dataset.s=M.META.toFixed(3);r.oninput=()=>{M.set(+r.value);segna(+r.value)};bs.forEach(b=>b.onclick=()=>M.vai(+b.dataset.s,z=>{r.value=z;segna(z)}))}});

/* viaggio: vista dall'alto, Sole al centro, scala logaritmica. Una sola icona per il Velo e una per Cuore + Anima */
const MINL=.004,MAXL=5e7,SCENE=[.004,24,6500,26000,190000,6.6e6,3.3e7],quota=L=>Math.log(L/MINL)/Math.log(MAXL/MINL),dir=(d,l)=>[-d*Math.sin(l*R),d*Math.cos(l*R)],DOPPI={NGC6960:'NGC6992',IC1848:'IC1805'};
const punti=(()=>{let n=7;const c=()=>(n=n*16807%2147483647)/2147483647,o=[];for(let i=0;i<2600;i++){const r=50000*Math.pow(c(),.75),t=Math.log(r/3500+1)*2.6+(i%4)*Math.PI/2+(c()-.5)*(.9-.4*r/50000);o.push([r*Math.cos(t),r*Math.sin(t),c()])}return o})();
function galassia(x,X,Y,K,inc,ruota,tinta){const r=50000*K;if(r<1.5)return;x.save();const al=x.globalAlpha;x.translate(X,Y);x.rotate(ruota);x.scale(1,inc);const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,tinta+'cc');g.addColorStop(.18,tinta+'55');g.addColorStop(1,tinta+'00');x.fillStyle=g;x.beginPath();x.arc(0,0,r,0,7);x.fill();if(r>25){x.fillStyle='#cfe0ff';const d=r>300?1.6:1;for(const p of punti){x.globalAlpha=al*(.2+.5*p[2]);x.fillRect(p[0]*K,p[1]*K,d,d)}}x.restore()}
function viaggio(sec){const l=sec.closest('.lingua').dataset.l,T=SP.testi[l],ui=T.ui,cv=$(sec,'canvas'),vs=$(sec,'input'),vt=$(sec,'.tasti'),let_=$(sec,'.lettura');let sv=0,corsa,ora=-1,zone=[];
 const OG=ORD.filter(k=>!DOPPI[k]).map(k=>({k,d:D[k].dist,l:D[k].l,img:immagine(k),nome:k==='IC1805'?T.foto.IC1805.nome+' + '+T.foto.IC1848.nome:T.foto[k].nome,casa:D[k].dist<1e5})).sort((a,b)=>b.d-a.d);
 function dis(){const t=tela(cv);if(!t)return;const[x,w,h]=t,L=MINL*Math.pow(MAXL/MINL,sv),K=Math.min(w/L,h*1.7/L),MIN=w<600?18:44,f=(a,b)=>Math.max(0,Math.min(1,(L-a)/(b-a))),cx=w/2,cy=h*(.5+.14*(f(50,2000)*(1-f(30000,110000))+f(7e5,3e6)))-26700*K*f(30000,110000),A=([a,b])=>[cx+a*K,cy+b*K];zone=[];
  if(L>5000){x.globalAlpha=f(5000,60000);const c=A([0,26700]);galassia(x,...c,K,1,0,'#ffe2b0');x.globalAlpha=1;if(L>70000&&L<700000)scritta(x,ui.via,c[0],c[1]+4,'#ffe2b0','center',14)}
  [[.000625,ui.plutone],[.000476,''],[.000304,''],[.00015,''],[.0000823,'']].forEach(([r,n])=>{const z=r*K;if(z>4&&z<w*2){x.strokeStyle='#58a6ff88';x.lineWidth=1;x.beginPath();x.arc(cx,cy,z,0,7);x.stroke();if(z>40&&n)scritta(x,n,cx,cy-z-6,'#9cc7ff','center')}});
  for(const[n,d,g]of[[ui.proxima,4.25,313.9],[ui.sirio,8.6,227.2]]){const p=A(dir(d,g)),z=d*K;if(z>28&&z<w){x.fillStyle='#fff';x.beginPath();x.arc(...p,3,0,7);x.fill();scritta(x,n,p[0]+9,p[1]+5)}}
  const vis=OG.map(o=>{const p=A(dir(o.d,o.l));return{...o,p,z:o.d*K}}).filter(o=>o.z<w*1.2),grandi=vis.filter(o=>o.z>MIN&&o.p[0]>-40&&o.p[0]<w+40&&o.p[1]>-40&&o.p[1]<h+40);
  for(const o of vis)if(o.z<=MIN&&o.casa&&L<700000){x.fillStyle='#8fd19e';x.beginPath();x.arc(...o.p,3,0,7);x.fill()}
  for(const o of grandi){x.strokeStyle=o.casa?'#8fd19e66':'#d7aefb66';x.lineWidth=1.5;x.setLineDash([4,5]);x.beginPath();x.moveTo(cx,cy);x.lineTo(...o.p);x.stroke()}x.setLineDash([]);
  const occ=[[cx-8,cy-8,cx+8,cy+8]],lib=(a,b,c,d)=>a>2&&c<w-2&&b>2&&d<h-2&&!occ.some(q=>a<q[2]&&c>q[0]&&b<q[3]&&d>q[1]);
  for(const o of grandi){const v=Math.min(1e9,...grandi.filter(e=>e!==o).map(e=>Math.hypot(e.p[0]-o.p[0],e.p[1]-o.p[1])));o.r=Math.max(7,Math.min(36,o.z*.36,v*.46));occ.push([o.p[0]-o.r,o.p[1]-o.r,o.p[0]+o.r,o.p[1]+o.r])}
  for(const o of grandi){const[X,Y]=o.p,r=o.r;x.save();x.beginPath();x.arc(X,Y,r,0,7);x.clip();if(pronta(o.img)){const W=o.img.naturalWidth,H=o.img.naturalHeight,q=Math.min(W,H)*(o.k==='M45'?.9:.62),i=D[o.k].ico;x.drawImage(o.img,Math.max(0,Math.min(W-q,W*i[0]-q/2)),Math.max(0,Math.min(H-q,H*i[1]-q/2)),q,q,X-r,Y-r,2*r,2*r)}x.restore();x.strokeStyle=o.casa?'#8fd19e':'#d7aefb';x.lineWidth=2;x.beginPath();x.arc(X,Y,r,0,7);x.stroke();zone.push([X,Y,Math.max(r,16),o.k])}
  if(L<700000){const n=L<1?ui.sole:ui.noi;scritta(x,n,cx+10,cy+20,'#ffd84d','left',14);x.font='14px sans-serif';occ.push([cx+8,cy+6,cx+14+x.measureText(n).width,cy+25])}else{x.font='14px sans-serif';const m=x.measureText(ui.qui).width/2;scritta(x,ui.qui,cx,cy+30,'#ffe2b0','center',14);occ.push([cx-m,cy+16,cx+m,cy+35])}
  for(const o of grandi){const[X,Y]=o.p,r=o.r;x.font='14px -apple-system,Segoe UI,Roboto,sans-serif';const m=x.measureText(o.nome).width;for(const[a,b]of[[X-m/2,Y+r+18],[X-m/2,Y-r-9],[X+r+7,Y+5],[X-r-7-m,Y+5]])if(lib(a,b-13,a+m,b+4)){scritta(x,o.nome,a,b,'#fff','left',14);occ.push([a,b-13,a+m,b+4]);break}}
  x.fillStyle='#ffd84d';x.beginPath();x.arc(cx,cy,4,0,7);x.fill();
  let n=0;SCENE.forEach((s,i)=>{if(Math.abs(Math.log(s/L))<Math.abs(Math.log(SCENE[n]/L)))n=i});if(n!==ora){ora=n;let_.innerHTML=`<b>${ui.tappe[n][0]}.</b> ${ui.tappe[n][1]}`;[...vt.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===n))}}
 ui.tappe.forEach((t,i)=>{const b=document.createElement('button');b.textContent=t[0];b.onclick=()=>{if(corsa)corsa.stop=1;const a=quota(SCENE[i]);corsa=anima(sv,a,900+Math.abs(a-sv)*5000,z=>{sv=z;vs.value=z;dis()})};vt.append(b)});
 vs.oninput=()=>{if(corsa)corsa.stop=1;sv=+vs.value;dis()};const tocca=e=>{const b=cv.getBoundingClientRect(),X=e.clientX-b.left,Y=e.clientY-b.top;return zone.find(z=>Math.hypot(X-z[0],Y-z[1])<z[2])};
 cv.onmousemove=e=>cv.style.cursor=tocca(e)?'pointer':'';cv.onclick=e=>{const z=tocca(e);if(z)document.getElementById(l+'-'+z[3]).scrollIntoView({behavior:calma?'auto':'smooth'})};
 OG.forEach(o=>o.img.fatti.push(dis));dis();return dis}
const viaggi={};function lingua(){const s=document.querySelector('.lingua.on');if(!s)return;const l=s.dataset.l;if(viaggi[l])viaggi[l]();else viaggi[l]=viaggio($(s,'.viaggio'));mappe.forEach(m=>m.dis())}
new MutationObserver(lingua).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});addEventListener('resize',lingua);lingua()})();
