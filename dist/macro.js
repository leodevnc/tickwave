const macro={
 TOTAL:{name:'전체 시가총액',alias:'마켓캡 암호화폐 전체 시총 시가총액 MARKET CAP MARKETCAP CRYPTO TOTAL',unit:'조 달러',period:'1d',source:'CoinMarketCap · Total Market Cap',url:'https://coinmarketcap.com/charts/',color:'#49ddc2',scalar:true},
 'BTC.D':{name:'BTC 도미넌스',alias:'비트코인 도미넌스 BTC DOMINANCE BTCD 점유율',unit:'%',period:'1d',source:'CoinMarketCap · BTC Dominance',url:'https://coinmarketcap.com/charts/bitcoin-dominance/',color:'#f6aa39',scalar:true},
 WALCL:{scalar:true,name:'연준 총자산',alias:'FED BALANCE SHEET 연준 대차대조표',unit:'조 달러',period:'1w',source:'연준 H.4.1',url:'https://www.federalreserve.gov/releases/h41/',color:'#77b5ff'},
 GOLD:{name:'금 선물',alias:'GOLD GC=F COMEX 금선물',unit:'USD/oz',period:'1d',source:'Yahoo Finance · GC=F',url:'https://finance.yahoo.com/quote/GC%3DF/',color:'#eac466'},
 DXY:{name:'달러 인덱스',alias:'DOLLAR INDEX 달러지수 미국 달러 지수',unit:'pt',period:'1d',source:'Yahoo Finance · DX-Y.NYB',url:'https://finance.yahoo.com/quote/DX-Y.NYB/',color:'#43e4bf'}
}
const macroData={},macroCache={}
const iso=t=>new Date(t).toISOString().slice(0,10)
function quarterStart(t){
 const d=new Date(t)
 return Date.UTC(d.getUTCFullYear(),3*Math.floor(d.getUTCMonth()/3),1)
}
function quarterLabel(t){
 const d=new Date(t)
 return d.getUTCFullYear()+' Q'+(1+Math.floor(d.getUTCMonth()/3))
}
function quarterly(rows,scalar=false){
 const out=[]
 for(const row of rows){
  const start=quarterStart(row[0]),last=out.at(-1)
  if(!last||last[0]!==start){
   const v=row[1]
   out.push(scalar?[start,v,v,v,v,0]:[start,...row.slice(1,6)])
  }else if(scalar){
   last.fill(row[1],1,5)
  }else{
   last[2]=Math.max(last[2],row[2])
   last[3]=Math.min(last[3],row[3])
   last[4]=row[4]
   last[5]+=row[5]
  }
 }
 return out
}
function macroBars(s,tf){
 const key=s+tf
 if(macroCache[key])return macroCache[key]
 if(tf==='3M')return macroCache[key]=quarterly(macroData[s],macro[s].scalar)
 let out=[],previous
 for(const row of macroData[s]){
  let t=row[0],val=row[1],scalar=macro[s].scalar
  let bar=scalar?[t,val,val,val,val,0]:row.slice()
  let bucket=tf==='1M'?monthLabel(t):tf==='1w'?Math.floor((t+259200000)/604800000):t
  if(previous!==bucket){out.push(bar);previous=bucket}
  else{
   let v=out.at(-1)
   if(scalar)out[out.length-1]=bar
   else {v[2]=Math.max(v[2],bar[2]);v[3]=Math.min(v[3],bar[3]);v[4]=bar[4]}
  }
 }
 return macroCache[key]=out
}
// Interpolate between actual observations to preserve drawing dates across holidays.
function observationScale(rows){
 const n=rows.length
 function time(i){let j=Math.max(0,Math.min(n-2,Math.floor(i)));return rows[j][0]+(i-j)*(rows[j+1][0]-rows[j][0])}
 function index(t){let a=0,b=n-1;while(b-a>1){let m=(a+b)>>1;if(rows[m][0]<=t)a=m;else b=m}
 return a+(t-rows[a][0])/(rows[b][0]-rows[a][0])}
 return {time,index}
}
function pointChange(value){
 return (value>0?'+':'')+value.toFixed(2)+'%p'
}
function macroList(){
 let list=$('#macroList');list.innerHTML=''
 for(let s of Object.keys(macro)){
 let m=macro[s],rows=macroData[s],title=badge(s)+'<span style="text-align:left">'+m.name+'<br><small>'+s+'</small></span>'
 let b=btn(list,m.name,title+'<i></i>',()=>choose(s));b.className='macroRow'+(s===coin?' active':'')
 if(!rows){b.innerHTML+='<small>'+(feedState[s]||'불러오는 중')+'</small>';continue}
 let a=macroBars(s,m.period),last=a.at(-1),p=last[4],delta=(p/a.at(-2)[4]-1)*100
 let vs=a.slice(-42).map(v=>v[4]),lo=Math.min(...vs),hi=Math.max(...vs)
 b.querySelector('small').append(' · '+iso(last[0]).slice(5));b.title=m.name+' · '+iso(last[0])+' 기준';let pts=vs.map((v,i)=>i*1.3+','+(23-20*(v-lo)/(hi-lo||1))).join(' ')
 b.innerHTML+='<svg viewBox="0 0 55 26" style="width:55px;height:26px"><polyline points="'+pts+'" fill="none" stroke="'+m.color+'" stroke-width="1.6"/></svg><span style="text-align:right">'+fmt(p,s)+' '+m.unit+'<br><small class="'+color(delta)+'">'+(s==='WALCL'?'주간 ':'일간 ')+(s==='BTC.D'?pointChange(p-a.at(-2)[4]):pct(delta))+'</small></span>'
 if(coin===s)$('#stats').innerHTML='<div class=row>'+badge(s)+'<b>'+m.name+'</b><small>'+s+'</small></div><p style="font-size:24px">'+fmt(p,s)+' <small>'+m.unit+'</small></p><p class=muted>'+iso(last[0])+' 기준 · '+(s==='TOTAL'?'암호화폐 전체 시가총액':s==='BTC.D'?'BTC 시가총액 ÷ 전체 암호화폐 시가총액':s==='WALCL'?'수요일 관측값':s==='GOLD'?'GC=F · 트로이온스당 달러':'거래일 종가')+'</p><p class=muted>'+(feedState[s]||'확인 중')+' · '+(s==='WALCL'?'6시간':'15분')+'마다 확인</p><a href="'+m.url+'" target="_blank" rel="noopener">'+m.source+' ↗</a>'
 }
}
const feedState={}, busyFeeds=new Set(), nextCheck={}
function mergeMacro(s,rows){
 const old=macroData[s]||[]
 if(!Array.isArray(rows)||rows.length<2||rows.at(-1)[0]<(old.at(-1)?.[0]||0))return false
 const byTime=new Map(old.map(row=>[row[0],row]))
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==(macro[s].scalar?2:6)||!row.every(Number.isFinite)||row[1]<=0||(s==='BTC.D'&&row[1]>100))return false
  byTime.set(row[0],row)
 }
 macroData[s]=[...byTime.values()].sort((a,b)=>a[0]-b[0])
 for(const tf of ['1d','1w','1M','3M'])delete macroCache[s+tf]
 return true
}
function presentMacro(s){
 macroList()
 if(coin===s)showMacro()
}
async function initMacro(s){
 try{
  const r=await fetch(s+'.json')
  if(r.ok)mergeMacro(s,await r.json())
 }catch{}
 try{
  const cached=read('macro-'+s,null)
  if(cached)mergeMacro(s,cached)
 }catch{}
 feedState[s]='확인 중'
 presentMacro(s)
 await updateMacro(s)
}
async function updateMacro(s){
 if(busyFeeds.has(s)||document.hidden||drag||Date.now()<(nextCheck[s]||0))return
 busyFeeds.add(s)
 try{
  const r=await fetch('/api/macro/'+s,{cache:'no-store',signal:AbortSignal.timeout(18000)})
  if(!r.ok)throw Error()
  const payload=await r.json()
  if(!mergeMacro(s,payload.rows))throw Error()
  try{save('macro-'+s,macroData[s])}catch{}
  if(payload.stale||payload.expires<=Date.now())throw Error()
  feedState[s]='확인 '+stamp(payload.checked).slice(-5)
  nextCheck[s]=payload.expires
 }catch{
  feedState[s]=macroData[s]?'갱신 지연':'연결 실패'
  nextCheck[s]=Date.now()+300000
 }finally{
  busyFeeds.delete(s)
  presentMacro(s)
 }
}
function checkFeeds(){for(const s of Object.keys(macro))if(feedState[s])updateMacro(s)}
document.addEventListener('visibilitychange',checkFeeds)
window.addEventListener('online',()=>{for(const s in nextCheck)nextCheck[s]=0;checkFeeds()})
setInterval(checkFeeds,30000)
function showMacro(){
 const s=coin,info=feedState[s]||'확인 중'
 $('#state').className=info.startsWith('확인 ' )&&info!=='확인 중'?'live':''
 if(!macroData[s]){$('#state').textContent=info;return}
 const previous=data.at(-1)?.[0]
 data=macroBars(s,tf)
 if(offset&&previous&&data.at(-1)[0]>previous)offset+=data.filter(r=>r[0]>previous).length
 $('#state').textContent=info+' · '+iso(macroData[s].at(-1)[0])
 render()
}
function periodAllowed(s,k){return !macro[s]||k==='1w'||k==='1M'||k==='3M'||(macro[s]?.period==='1d'&&k==='1d')}
function macroLegend(j){
 let [t,o,h,l,c]=data[j],m=macro[coin],prev=data[j-1]?.[4]
 let delta=prev?c/prev-1:0
 return '<div class=row>'+badge(coin)+'<b>'+m.name+'</b> · '+periods[tf]+' · '+m.unit+'</div><div>'+(tf==='3M'?quarterLabel(t):tf==='1M'?monthLabel(t):iso(t))+'　<strong style="color:'+m.color+'">'+fmt(c)+'</strong>　<span class="'+color(delta)+'">'+(prev?(coin==='BTC.D'?pointChange(c-prev):pct(100*delta)):'')+'</span></div><div>'+(coin==='TOTAL'?'CoinMarketCap · 전체 암호화폐':coin==='BTC.D'?'CoinMarketCap · BTC 시가총액 비중':coin==='WALCL'?'연준 H.4.1 · '+(tf==='3M'?'분기별 마지막 관측값':tf==='1M'?'월별 마지막 관측값':'수요일 기준'):'시 '+fmt(o)+'　고 '+fmt(h)+'　저 '+fmt(l))+'</div>'
}
