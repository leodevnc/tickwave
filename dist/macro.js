const macro={
 WALCL:{name:'연준 총자산',alias:'FED BALANCE SHEET 연준 대차대조표',unit:'조 달러',period:'1w',source:'연준 H.4.1',url:'https://www.federalreserve.gov/releases/h41/',color:'#77b5ff'},
 DXY:{name:'달러 인덱스',alias:'DOLLAR INDEX 달러지수 미국 달러 지수',unit:'pt',period:'1d',source:'Yahoo Finance · DX-Y.NYB',url:'https://finance.yahoo.com/quote/DX-Y.NYB/',color:'#43e4bf'}
}
const macroData={},macroCache={}
const iso=t=>new Date(t).toISOString().slice(0,10)
function macroBars(s,tf){
 const key=s+tf
 if(macroCache[key])return macroCache[key]
 let out=[],previous
 for(const row of macroData[s]){
  let t=row[0],val=row[1],fed=s==='WALCL'
  let bar=fed?[t,val,val,val,val,0]:row.slice()
  let bucket=tf==='1M'?monthLabel(t):tf==='1w'?Math.floor((t+259200000)/604800000):t
  if(previous!==bucket){out.push(bar);previous=bucket}
  else{
   let v=out.at(-1)
   if(fed)out[out.length-1]=bar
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
function macroList(){
 let list=$('#macroList');list.innerHTML=''
 for(let s of Object.keys(macro)){
 let m=macro[s],rows=macroData[s],title=badge(s)+'<span style="text-align:left">'+m.name+'<br><small>'+s+'</small></span>'
 let b=btn(list,m.name,title+'<i></i>',()=>choose(s));b.className='macroRow'+(s===coin?' active':'')
 if(!rows){b.innerHTML+='<small>불러오는 중</small>';continue}
 let a=macroBars(s,m.period),last=a.at(-1),p=last[4],delta=(p/a.at(-2)[4]-1)*100
 let vs=a.slice(-42).map(v=>v[4]),lo=Math.min(...vs),hi=Math.max(...vs)
 b.title=m.name+' · '+iso(last[0])+' 기준';let pts=vs.map((v,i)=>i*1.3+','+(23-20*(v-lo)/(hi-lo||1))).join(' ')
 b.innerHTML+='<svg viewBox="0 0 55 26" style="width:55px;height:26px"><polyline points="'+pts+'" fill="none" stroke="'+m.color+'" stroke-width="1.6"/></svg><span style="text-align:right">'+fmt(p,s)+' '+m.unit+'<br><small class="'+color(delta)+'">'+(s==='WALCL'?'주간 ':'일간 ')+pct(delta)+'</small></span>'
 if(coin===s)$('#stats').innerHTML='<div class=row>'+badge(s)+'<b>'+m.name+'</b><small>'+s+'</small></div><p style="font-size:24px">'+fmt(p,s)+' <small>'+m.unit+'</small></p><p class=muted>'+iso(last[0])+' 기준 · '+(s==='WALCL'?'수요일 관측값':'거래일 종가')+'</p><a href="'+m.url+'" target="_blank" rel="noopener">'+m.source+' ↗</a>'
 }
}
async function initMacro(s){
 try{let response=await fetch(s+'.json');if(!response.ok)throw Error();macroData[s]=await response.json();macroList();if(coin===s)load()}
 catch{if(coin===s)$('#state').textContent='데이터 연결 실패'}
}
function showMacro(){
 let s=coin,m=macro[s];$('#state').className=''
 if(!macroData[s]){$('#state').textContent='불러오는 중';return}
 data=macroBars(s,tf)
 $('#state').textContent='저장 자료 · '+iso(macroData[s].at(-1)[0])
 render()
}
function periodAllowed(s,k){return !macro[s]||k==='1w'||k==='1M'||(s==='DXY'&&k==='1d')}
function macroLegend(j){
 let [t,o,h,l,c]=data[j],m=macro[coin],prev=data[j-1]?.[4]
 let delta=prev?c/prev-1:0
 return '<div class=row>'+badge(coin)+'<b>'+m.name+'</b> · '+periods[tf]+' · '+m.unit+'</div><div>'+(tf==='1M'?monthLabel(t):iso(t))+'　<strong style="color:'+m.color+'">'+fmt(c)+'</strong>　<span class="'+color(delta)+'">'+(prev?pct(100*delta):'')+'</span></div><div>'+(coin==='WALCL'?'연준 H.4.1 · '+(tf==='1M'?'월별 마지막 관측값':'수요일 기준'):'시 '+fmt(o)+'　고 '+fmt(h)+'　저 '+fmt(l))+'</div>'
}
