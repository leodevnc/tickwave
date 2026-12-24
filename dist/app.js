const $=q=>document.querySelector(q),cv=$('canvas'),ctx=cv.getContext('2d'),panel=$('section'),dlg=$('dialog'),mobile=()=>innerWidth<=930
const C=ctx
const paths={cursor:'M12 2v8m0 4v8M2 12h8m4 0h8',trend:'M5 18L18 5M2 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M17 5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',horizontal:'M2 12h8m4 0h8M10 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',box:'M4 5h16v14H4z',pen:'M3 17L16 4q4 -4 5 1L7 19l-5 2zM14 6l4 4',fib:'M3 4h18M3 9h13M3 14h16M3 20h18M4 20L20 4',trash:'M3 6h18M9 3h6M6 6l1 15h10l1-15M10 10v7m4-7v7',eye:'M2 12Q12 -3 22 12Q12 27 2 12M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0',undo:'M9 5L3 11l6 6M3 11h12q6 0 6 8',redo:'M15 5l6 6-6 6M21 11H9q-6 0-6 8',camera:'M2 7h5l2-3h6l2 3h5v13H2zM8 13a4 4 0 1 0 8 0a4 4 0 1 0-8 0',watch:'M3 4h18v16H3zM14 4v16M17 8h1m-1 4h1',expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',candle:'M7 2v5m-3 0h6v9H4zM7 16v4M17 5v5m-3 0h6v8h-6zM17 18v4',ind:'M3 20V4m0 16h18M6 15l5-6 4 3 6-8',search:'M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0M15 15l6 6'}
function icon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'}
function btn(parent,label,k,fn){let b=document.createElement('button');b.title=label;b.setAttribute('aria-label',label);b.innerHTML=paths[k]?icon(k):k;b.onclick=fn;parent.append(b);return b}
const coins={BTC:['비트코인','₿','f79b21'],ETH:['이더리움','♦','637dea'],SOL:['솔라나','≋','853df0'],XRP:['리플','X','313945'],BNB:['바이낸스 코인','◈','efb521'],DOGE:['도지코인','Ð','b89b46'],ADA:['카르다노','✣','2269df'],LINK:['체인링크','⬡','3058e8'],AVAX:['아발란체','▲','e8414a'],WLD:['월드코인','◎','343c4a'],ZEC:['지캐시','ⓩ','bc8724'],TRX:['트론','▽','e93644']}
const all=Object.keys(coins),read=(k,d)=>JSON.parse(localStorage.getItem(k)||'null')??d,save=(k,v)=>localStorage.setItem(k,JSON.stringify(v)),periods={'15m':'15분','1h':'1시간','4h':'4시간','1d':'1일','1w':'1주','1M':'1개월','3M':'3개월'},color=v=>v>=0?'up':'down',up='#29c7a6',down='#f35b74',fmt=(n,s=coin)=>s==='BTC.D'?n.toFixed(2):s==='TOTAL'?(Math.abs(n)<0.1?n.toFixed(6):n.toFixed(4)):s==='WALCL'?n.toFixed(4):s==='DXY'?n.toFixed(3):n.toLocaleString('en-US',{minimumFractionDigits:coins[s]&&['DOGE','ADA','TRX','XRP','WLD'].includes(s)?4:2,maximumFractionDigits:4}),pct=n=>(n>=0?'+':'')+n.toFixed(2)+'%',badge=s=>'<span class=coin style="background:#'+coins[s][2]+'">'+coins[s][1]+'</span>'
Object.assign(coins,{TOTAL:['전체 시가총액','Σ','2b8e85'],'BTC.D':['BTC 도미넌스','₿','d68922'],GOLD:['금 선물','Au','ba8927'],WALCL:['연준 총자산','▥','38669b'],DXY:['달러 인덱스','$','168876']})
const requested=new URLSearchParams(location.search).get('symbol')
const requestedTf=new URLSearchParams(location.search).get('tf')
const longPeriod=k=>k==='1M'||k==='3M'
let coin=[...all,...Object.keys(macro)].includes(requested)?requested:'BTC',tf=longPeriod(requestedTf)?requestedTf:macro[coin]?.period||'1h',watch=read('watch',all.slice(0,8)),data=[],quotes={},mode='cursor',drawings=read('drawings',{}),past=[],future=[],active=null,hidden=false,line=false,log=false,flags=read('ma',[true,true,true]),count=innerWidth<650?57:143,offset=0,drag=null,hover=null,geom,version=0
const preferredCounts=new Map()
const defaultCount=()=>macro[coin]?(longPeriod(tf)?600:260):innerWidth<650?57:143
const zoomKey=()=> (macro[coin]?'macro':'crypto')+tf
function restoreCount(){count=preferredCounts.get(zoomKey())??defaultCount()}
function setCount(n){count=Math.max(12,n);preferredCounts.set(zoomKey(),count)}
restoreCount()
if(!read('wldAdded',false)){
 if(!watch.includes('WLD'))watch.push('WLD')
 save('watch',watch)
 save('wldAdded',true)
}
if(!read('zecAdded',false)){
 if(!watch.includes('ZEC'))watch.push('ZEC')
 save('watch',watch)
 save('zecAdded',true)
}
panel.hidden=mobile()
const actions=$('#actions')
btn(actions,'차트 이미지 저장','camera',()=>{hover=null;render();let a=document.createElement('a');a.download=coin+(macro[coin]?'-':'USDT-')+tf+'.png';a.href=cv.toDataURL();a.click()})
btn(actions,'차트 집중 모드','expand',()=>{panel.hidden=true;document.querySelector('aside').style.display=$('aside').style.display?'':'none'})
btn(actions,'관심종목','watch',()=>panel.hidden=!panel.hidden)
$('#watchClose').onclick=()=>panel.hidden=true
function modal(title){dlg.innerHTML='<div class=row><b>'+title+'</b><i></i><button onclick="this.closest(\'dialog\').close()">✕</button></div>';dlg.showModal()}
dlg.onclick=e=>{if(e.target===dlg)dlg.close()}
function picker(edit){modal(edit?'관심종목 편집':'종목 검색');let input=document.createElement('input');input.type='search';input.placeholder='종목명 또는 심볼 검색';dlg.append(input);let box=document.createElement('div');dlg.append(box)
function filter(){box.innerHTML='';for(let s of (edit?all:[...Object.keys(macro),...all]).filter(s=>(s+(macro[s]?.alias||(s==='ZEC'?'USDT ZCASH 제트캐시':'USDT'))+coins[s][0]).includes(input.value.toUpperCase()))){let b=btn(box,s,badge(s)+s+' <small>'+coins[s][0]+'</small><i></i>'+(edit?(watch.includes(s)?'✓':'＋'):(macro[s]?.unit||'USDT')),()=>{if(edit){watch=watch.includes(s)?watch.filter(x=>x!==s):watch.concat(s);save('watch',watch);filter();sidebar()}else choose(s)});b.style.width='100%'}if(!box.children.length)box.textContent='검색 결과 없음'}
input.oninput=filter;filter();if(matchMedia('(hover:hover) and (pointer:fine)').matches)input.focus({preventScroll:true})}
$('#sym').onclick=()=>picker(false);$('#add').onclick=()=>picker(true)
function choose(s){dlg.querySelector('input')?.blur();dlg.close();if(mobile())panel.hidden=true;if(s===coin)return;if(!periodAllowed(s,tf)||(!macro[s]&&macro[coin]&&!longPeriod(tf)))tf=macro[s]?.period||'1h'
coin=s;restoreCount();let url=new URL(location.href);url.searchParams.set('symbol',s);if(!longPeriod(tf))url.searchParams.delete('tf');history.replaceState(null,'',url);past=[];future=[];load()}
for(let k in periods)btn($('#times'),periods[k],periods[k],()=>{tf=k;restoreCount();let url=new URL(location.href);if(longPeriod(k))url.searchParams.set('tf',k);else url.searchParams.delete('tf');history.replaceState(null,'',url);load()}).dataset.tf=k
$('#type').innerHTML=icon('candle')+'<span class=desk>캔들</span>';$('#type').onclick=()=>{line=!line;$('#type').innerHTML=icon(line?'ind':'candle')+'<span class=desk>'+(line?'라인':'캔들')+'</span>';render()}
$('#ind').innerHTML=icon('ind')+'지표';$('#ind').onclick=()=>{modal('보조지표');['단순 이동평균 (20)','단순 이동평균 (60)','거래량'].forEach((t,i)=>{if(macro[coin]&&i===2)return;let l=document.createElement('label');l.innerHTML='<input type=checkbox '+(flags[i]?'checked':'')+'> '+t;l.firstChild.onchange=()=>{flags[i]=!flags[i];save('ma',flags);render()};dlg.append(l)})}
function items(){return drawings[coin]??=[]}
function commit(next){past.push(items());future=[];drawings[coin]=next;save('drawings',drawings);render()}
for(let id of ['undo','redo']){let b=$('#'+id);b.title=id==='undo'?'실행 취소':'다시 실행';b.innerHTML=icon(id);b.onclick=()=>{let [a,z]=id==='undo'?[past,future]:[future,past];if(a.length){z.push(items());drawings[coin]=a.pop();save('drawings',drawings);render()}}}
const rail=$('aside'),modes={cursor:'차트 이동',trend:'추세선',horizontal:'수평선',box:'사각형',fib:'피보나치 되돌림',pen:'자유 그리기',erase:'그림 선택 삭제'}
function tool(k){mode=k;active=null;document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('on',b.dataset.mode===k));$('#hint').hidden=k==='cursor';$('#hint').textContent=modes[k]+(['erase','horizontal'].includes(k)?' · 클릭':' · 드래그');if(k!=='cursor')hidden=false;render()}
for(let k in modes)btn(rail,modes[k],k==='erase'?'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" fill="none"><path d="M3 14L14 3L21 10L10 21H9ZM7 10L14 17M9 21H22"/></svg>':k,()=>tool(k)).dataset.mode=k
rail.insertAdjacentHTML('beforeend','<hr><input id=ink title="선 색상" type=color value="#54a3ff"><hr>')
btn(rail,'그림 숨기기 / 표시','eye',()=>{hidden=!hidden;render()})
btn(rail,'이 종목 그림 모두 삭제','trash',()=>{if(items().length){modal('이 종목의 그림을 모두 지울까요?');btn(dlg,'삭제','모두 삭제',()=>{commit([]);dlg.close()})}})
tool('cursor')
document.onkeydown=e=>{if(dlg.open)return;if(e.key==='Escape'){drag=null;tool('cursor')}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click()}}
function monthStart(i){return Date.UTC(Math.floor(i/12),i%12,1)}
function monthIndex(t){
 const d=new Date(t),i=d.getUTCFullYear()*12+d.getUTCMonth()
 return i+(t-monthStart(i))/(monthStart(i+1)-monthStart(i))
}
function monthTime(x){
 const i=Math.floor(x)
 return Math.round(monthStart(i)+(x-i)*(monthStart(i+1)-monthStart(i)))
}
function monthLabel(t){return new Date(t).toISOString().slice(0,7)}
function stamp(t){return new Date(t+32400000).toISOString().slice(5,16).replace('T',' ')}
function clock(){$('#clock').textContent=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Seoul'})+' KST'}clock();setInterval(clock,1000)
async function fetchBars(s,t,live){let r=await fetch(live?'https://data-api.binance.vision/api/v3/klines?symbol='+s+'USDT&interval='+t+'&limit=500':s+t+'.json',{signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error();let a=await r.json();if(!a.length)throw Error();return a.map(v=>v.slice(0,6).map(Number))}
async function quotesLoad(first){await Promise.all(all.map(async s=>{for(let live of first?[false,true]:[true])try{let a=(await fetchBars(s,'1h',live)).slice(-25);if(live&&Date.now()-a.at(-1)[0]>3900000)continue;quotes[s]={a,live};sidebar()}catch{}}))}
function sidebar(){macroList();let l=$('#list');l.innerHTML='';for(let s of [...new Set([...watch,coin])]){if(!quotes[s])continue;let {a,live}=quotes[s],v=a.map(x=>x[4]),p=v.at(-1),d=(p/v[0]-1)*100,hi=Math.max(...v),lo=Math.min(...v),pts=v.map((x,i)=>i*2.2+','+(24-22*(x-lo)/(hi-lo||1))).join(' ')
if(watch.includes(s)){let b=btn(l,s,'<span class=row>'+badge(s)+'<b>'+s+'</b></span><svg viewBox="0 0 54 26" class='+color(d)+'><polyline points="'+pts+'" fill="none" stroke="currentColor" stroke-width="1.45"/></svg><span>'+fmt(p,s)+'</span><span class='+color(d)+'>'+pct(d)+'</span>',()=>choose(s));b.className='asset'+(s===coin?' active':'');b.title=(live?'갱신':'저장')+' · '+stamp(a.at(-1)[0])+' KST 봉'}
if(s===coin){let low=Math.min(...a.slice(1).map(x=>x[3])),high=Math.max(...a.slice(1).map(x=>x[2]));$('#stats').innerHTML='<div class=row>'+badge(s)+'<b>'+coins[s][0]+'</b><small>'+s+'USDT</small></div><div style="font-size:26px;margin:13px 0 5px">'+fmt(p)+' <small>USDT</small></div><div class='+color(d)+'>'+fmt(p-v[0])+' ('+pct(d)+') · 24h</div><p class="row muted">저가<i></i>고가</p><div style="height:4px;background:linear-gradient(90deg,#ed6175,#31d6ae);border-radius:4px"><div style="position:relative;top:-3px;width:4px;height:10px;background:white;left:'+100*(p-low)/(high-low||1)+'%"></div></div><p class=row>'+fmt(low)+'<i></i>'+fmt(high)+'</p><small>Binance · '+(live?'갱신':'저장')+' · '+stamp(a.at(-1)[0])+' KST 봉</small>'}}}
async function load(refresh=false){if(refresh&&macro[coin])return
let id=++version;$('#sym').innerHTML=icon('search')+coin+(macro[coin]?'':'USDT')
$('#type').hidden=!!macro[coin]?.scalar
$('#info').classList.toggle('macro',!!macro[coin])
document.querySelectorAll('[data-tf]').forEach(b=>{b.hidden=!periodAllowed(coin,b.dataset.tf);b.classList.toggle('on',tf===b.dataset.tf)})
if(!refresh){offset=0;data=[];hover=drag=null;tool('cursor');sidebar()}
if(macro[coin])return showMacro()
let ok=false;for(let live of refresh?[true]:[false,true])try{const sourceTf=tf==='3M'?'1M':tf;let a=await fetchBars(coin,sourceTf,live);if(id!==version)return;let end=sourceTf==='1M'?monthStart(Math.floor(monthIndex(a.at(-1)[0]))+1):a.at(-1)[0]+a[1][0]-a[0][0];if(live&&Date.now()>end+60000)continue;data=tf==='3M'?quarterly(a):a;ok=true;$('#state').textContent=live?'갱신 '+stamp(Date.now()).slice(-5):'저장 시세 '+stamp(a.at(-1)[0])+' 봉';$('#state').className=live?'live':'';render()}catch{}
if(!ok&&id===version&&(!data.length||$("#state").className==="live")){$('#state').className='';$('#state').textContent=data.length?'갱신 지연':'시세 연결 실패'}}
function stroke(pts,col,w=1,dash=[]){C.beginPath();C.strokeStyle=col;C.lineWidth=w;C.setLineDash(dash);pts.forEach(([x,y],i)=>i?C.lineTo(x,y):C.moveTo(x,y));C.stroke();C.setLineDash([])}
function txt(str,x,y,col='#8d98a9',align='left'){C.fillStyle=col;C.textAlign=align;C.fillText(str,x,y)}
function rect(x,y,w,h,col){C.fillStyle=col;C.fillRect(x,y,w,h)}
function shape(o,hit){let {X,Y,w}=geom,pts=o.pts.map(([t,p])=>[X(t),Y(p)]),[[x,y],[u,v]=[x,y]]=pts,found=false
function path(a){if(hit){for(let i=1;i<a.length;i++){let [l,m]=a[i-1],dx=a[i][0]-l,dy=a[i][1]-m,k=Math.max(0,Math.min(1,((hit[0]-l)*dx+(hit[1]-m)*dy)/(dx*dx+dy*dy||1)));if(Math.hypot(hit[0]-l-k*dx,hit[1]-m-k*dy)<10)found=true}}else stroke(a,o.col,1.8)}
if(o.k==='horizontal')path([[0,y],[w,y]])
else if(o.k==='box'){if(!hit)rect(x,y,u-x,v-y,o.col+'22');path([[x,y],[u,y],[u,v],[x,v],[x,y]])}
else if(o.k==='fib'){for(let r of [0,.236,.382,.5,.618,.786,1]){let p=o.pts[0][1]+r*(o.pts.at(-1)[1]-o.pts[0][1]),z=Y(p);path([[x,z],[u,z]]);if(!hit)txt(r+'  '+fmt(p),Math.min(x,u)+4,z-8,o.col)}}
else path(pts);return found}
function render(){
let W=$('#plot').clientWidth,H=$('#plot').clientHeight,d=devicePixelRatio
cv.style.width=W+'px';cv.style.height=H+'px';cv.width=W*d;cv.height=H*d;C.scale(d,d);rect(0,0,W,H,'#0d1015');C.font='12px Arial';C.textBaseline='middle'
if(!data.length){$('#info').innerHTML='';return}
let scaleTime=(macro[coin]||tf==='3M')?observationScale(data):null,volume=flags[2]&&!macro[coin],asLine=line||!!macro[coin]?.scalar
let w=W-(W<550?69:85),h=H-29,n=data.length,dt=data[1][0]-data[0][0],t0=data[0][0]
count=Math.max(12,Math.min(n,count));offset=Math.max(0,Math.min(n-count,offset))
let end=n-offset,start=end-count,part=data.slice(start,end),dx=w/(count+Math.max(3,count*.055)),base=monthIndex(t0),X=t=>((scaleTime?scaleTime.index(t):tf==='1M'?monthIndex(t)-base:(t-t0)/dt)-start+.5)*dx,T=x=>scaleTime?scaleTime.time(x/dx+start-.5):tf==='1M'?monthTime(base+x/dx+start-.5):t0+(x/dx+start-.5)*dt,F=log?Math.log:v=>v,G=log?Math.exp:v=>v
let ma=data.ma??= [20,60].map(m=>{let sum=0;return data.map((v,i)=>{sum+=v[4];if(i>=m)sum-=data[i-m][4];return i<m-1?null:sum/m})})
let vals=part.flatMap(v=>[v[2],v[3]]);ma.forEach((a,i)=>{if(flags[i])vals.push(...a.slice(start,end).filter(Boolean))})
let hi=F(Math.max(...vals)),lo=F(Math.min(...vals)),top=Math.min(h*.23,W<600?90:106),bottom=h*(volume?.78:.94),scale=(bottom-top)/(hi-lo||1),Y=p=>top+(hi-F(p))*scale,P=y=>G(hi-(y-top)/scale)
geom={X,Y,w,h,T,P,dx}
let raw=(P(0)-P(h))/Math.max(3,h/62),unit=10**Math.floor(Math.log10(raw)),step=[1,2,2.5,5,10].find(v=>v*unit>=raw)*unit
for(let p=Math.ceil(P(h)/step)*step;p<=P(0)&&step>0;p+=step){let y=Y(p);stroke([[0,y],[w,y]],'#1d222b');txt(fmt(p)+(coin==='BTC.D'?'%':''),w+8,y)}
let stride=Math.ceil(85/dx)
for(let j=start;j<end;j++){let x=X(data[j][0]);if(j%stride===0&&x>25){stroke([[x,0],[x,h]],'#1d222b');txt(tf==='3M'?quarterLabel(data[j][0]):macro[coin]?(stride*dt>2678400000?monthLabel(data[j][0]):iso(data[j][0])):tf==='1M'?monthLabel(data[j][0]):stamp(data[j][0]).slice(0,stride*dt<86400000?11:5),x,h+15,undefined,'center')}}
stroke([[w,0],[w,h],[0,h]],'#272d37')
let vm=Math.max(...part.map(v=>v[5])),bw=Math.max(1,dx*.71)
part.forEach(([t,o,a,b,c,v])=>{let x=X(t),col=c>=o?up:down
if(!asLine){stroke([[x,Y(a)],[x,Y(b)]],col,1.15);rect(x-bw/2,Math.min(Y(o),Y(c)),bw,Math.max(1,Math.abs(Y(o)-Y(c))),col)}
if(volume)rect(x-bw/2,h-1,bw,-v/vm*h*.14,col+'85')})
if(asLine)stroke(part.map(a=>[X(a[0]),Y(a[4])]),macro[coin]?.color||up,2)
let colors=['#f6b858','#9983ff']
ma.forEach((a,i)=>{if(flags[i])stroke(part.map(([t],j)=>[X(t),a[start+j]]).filter(v=>v[1]).map(([x,p])=>[x,Y(p)]),colors[i],1.6)})
C.save();C.beginPath();C.rect(0,0,w,h);C.clip();if(!hidden)items().forEach(o=>shape(o));if(active)shape(active);C.restore()
function tag(p,col){let y=Y(p);if(y<0||y>h)return;rect(w,y-11,W-w,22,col);txt(fmt(p)+(coin==='BTC.D'?'%':''),w+(W-w)/2,y,'white','center')}
let last=data.at(-1),col=last[4]>=(macro[coin]?.scalar?data.at(-2)[4]:last[1])?'#149e87':'#e24b64'
if(Y(last[4])<h&&Y(last[4])>0){stroke([[0,Y(last[4])],[w,Y(last[4])]],col,1,[4,4]);tag(last[4],col)}
let j=end-1
if(hover&&hover[0]<w&&hover[1]<h){let [x,y]=hover;j=Math.min(end-1,start+Math.floor(x/dx));x=X(data[j][0]);for(let a of [[[x,0],[x,h]],[[0,y],[w,y]]])stroke(a,'#717985',1,[4,4]);tag(P(y),'#465365');x=Math.min(w-55,Math.max(55,x));rect(x-55,h,110,26,'#37404e');txt(tf==='3M'?quarterLabel(data[j][0]):macro[coin]?iso(data[j][0]):tf==='1M'?monthLabel(data[j][0]):stamp(data[j][0]),x,h+13,'white','center')}
let [t,o,a,b,c,v]=data[j],delta=c-o
$('#info').innerHTML=(macro[coin]?macroLegend(j):'<div class=row>'+badge(coin)+'<b>'+coins[coin][0]+' / USDT</b> · '+periods[tf]+(tf==='3M'?' · '+quarterLabel(t):'')+' · Binance</div><div class="'+color(delta)+'"><span class=muted>시 </span>'+fmt(o)+' <span class=muted>고 </span>'+fmt(a)+' <span class=muted>저 </span>'+fmt(b)+' <span class=muted>종 </span>'+fmt(c)+' <span class=desk>'+pct(delta/o*100)+'</span></div>')+ma.map((arr,i)=>flags[i]?'<span style="color:'+colors[i]+'">MA '+[20,60][i]+'　'+(arr[j]?fmt(+arr[j].toFixed(arr[j]>100?2:4)):'–')+'</span>　':'').join('')
if(volume)txt('거래량  '+v.toLocaleString('en-US',{maximumFractionDigits:2})+' '+coin,13,h*.825,'#a8b2c1')
}
function point(e){let r=cv.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function coord([x,y]){return [geom.T(x),geom.P(y)]}
cv.onpointerdown=e=>{if(!data.length||drag)return;let p=point(e);if(p[0]>geom.w||p[1]>geom.h)return
cv.setPointerCapture(e.pointerId);drag={id:e.pointerId,p,offset};if(mode==='erase'){let idx=items().findLastIndex(o=>shape(o,p));if(idx>=0)commit(items().filter((o,i)=>i!==idx))}
else if(mode!=='cursor'){active={k:mode,col:$('#ink').value,pts:[coord(p)]};render()}}
cv.onpointermove=e=>{if(!data.length||drag&&drag.id!==e.pointerId)return;hover=point(e);if(drag){if(active){if(active.k==='pen')active.pts.push(coord(hover));else if(active.k!=='horizontal')active.pts[1]=coord(hover)}
else if(mode==='cursor')offset=drag.offset+Math.round((hover[0]-drag.p[0])/geom.dx)}render()}
cv.onpointerup=e=>{if(drag?.id!==e.pointerId)return;drag=null;if(active&&(active.pts.length>1||active.k==='horizontal'))commit(items().concat(active));active=null;if(e.pointerType==='touch')hover=null;render()}
cv.onpointercancel=()=>{drag=active=hover=null;render()};cv.onpointerleave=()=>{hover=null;render()}
cv.onwheel=e=>{e.preventDefault();if(drag||!geom)return;let next=Math.max(12,Math.min(data.length,Math.round(count*(e.deltaY>0?1.15:.87))));offset+=Math.round((count-next)*(1-point(e)[0]/geom.w));setCount(next);render()}
for(let [label,k] of [['−',1.3],['＋',.75],['50봉',50],['100봉',100],['전체',500]])btn($('#ranges'),label,label,()=>{setCount(k===500?Number.MAX_SAFE_INTEGER:k<2?Math.round(count*k):k);if(k>=2)offset=0;render()})
$('#log').onclick=()=>{$('#log').classList.toggle('on',log=!log);render()}
$('#reset').onclick=()=>{offset=0;preferredCounts.delete(zoomKey());restoreCount();tool('cursor')}
new ResizeObserver(render).observe($('#plot'));load();Object.keys(macro).forEach(initMacro);quotesLoad(true);setInterval(()=>{if(!document.hidden&&!drag){load(true);quotesLoad(false)}},60000)
