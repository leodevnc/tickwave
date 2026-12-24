// The build embeds only the whitelisted public chart files.
const assets = /* BUNDLED_ASSETS */ {}
const cmcFeed=['https://api.coinmarketcap.com/data-api/v3/global-metrics/quotes/historical?format=chart_crypto_details',900000]
const feeds = {
  'BTC.D':cmcFeed,
  TOTAL:cmcFeed,
  WALCL: ['https://www.federalreserve.gov/releases/h41/data.xml', 21600000],
  GOLD: ['https://query1.finance.yahoo.com/v8/finance/chart/GC=F?interval=1d&range=1y', 900000],
  DXY: ['https://query1.finance.yahoo.com/v8/finance/chart/DX-Y.NYB?interval=1d&range=1y', 900000]
}
const cache = new Map()
const pending = new Map()

export function parseFed(xml) {
  const series = xml.match(/<series\b[^>]*description="Total Assets"[^>]*>([\s\S]*?)<\/series>/i)?.[1]
  if (!series || !/in millions of dollars/i.test(xml)) throw Error('Unexpected H.4.1 format')
  const rows = []
  for (const [, day, mon, year, value] of series.matchAll(/index="(\d+)-(\w+)-(\d+)"\s+value="([\d.]+)"/g)) {
    const month = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').indexOf(mon)
    const t = Date.UTC(year.length===2 ? 2000+Number(year) : Number(year),month,Number(day))
    if(month<0 || new Date(t).getUTCDay()!==3 || !(Number(value)>0)) throw Error('Invalid Fed observation')
    rows.push([t, Number(value)/1e6])
  }
  return rows
}

export function parseMarket(payload,expected) {
  const series=payload.chart.result[0]
  if(series.meta.symbol!==expected) throw Error('Unexpected market symbol')
  const q=series.indicators.quote[0], days=new Map()
  for(const [i,t] of series.timestamp.entries()){
    const values=[q.open[i],q.high[i],q.low[i],q.close[i]]
    if(!values.every(v=>Number.isFinite(v)&&v>0))continue
    const [o,h,l,c]=values.map(v=>Number(v.toFixed(3)))
    const date=Math.floor(t/86400)*86400000
    if([0,6].includes(new Date(date).getUTCDay()))continue
    days.set(date,[date,o,Math.max(o,h,c),Math.min(o,l,c),c,0])
  }
  return [...days.values()]
}

export function parseDominance(quotes,now=Date.now()){
  return dailyValues(quotes,now,q=>q.btcDominance<=100?q.btcDominance:null)
}

export function parseTotal(quotes,now=Date.now()){
  return dailyValues(quotes,now,q=>{
    const usd=q.quote?.find(item=>item.name==='USD')?.totalMarketCap
    return Number.isFinite(usd)?usd/1e12:null
  })
}

function dailyValues(quotes,now,read){
  const days=new Map()
  for(const q of quotes){
    const timestamp=q.timestamp,value=read(q)
    const time=Date.parse(timestamp)
    if(!Number.isFinite(time)||time>now||!Number.isFinite(value)||value<=0)continue
    const key=Math.floor(time/86400000)*86400000
    if(!days.has(key)||days.get(key).time<time)days.set(key,{time,value})
  }
  return [...days].sort(([a],[b])=>a-b).map(([day,v])=>[day,v.value])
}

let cmcRequest
async function marketQuotes(base,options){
  const end=Math.floor(Date.now()/1000),today=end-end%86400
  async function query(interval,start){
    const r=await fetch(base+'&interval='+interval+'&timeStart='+start+'&timeEnd='+end,options)
    if(!r.ok)throw Error('Market feed unavailable')
    return (await r.json()).data.quotes
  }
  const [daily,recent]=await Promise.all([query('1d',today-365*86400),query('5m',end-7200)])
  return [...daily,...recent.filter(q=>Date.parse(q.timestamp)>=today*1000)]
}

async function refresh(symbol) {
  const [url,ttl]=feeds[symbol]
  const options={headers:{'User-Agent':'Mozilla/5.0 (compatible; Tickwave/1.0)'},signal:AbortSignal.timeout(12000)}
  let rows
  if(feeds[symbol]===cmcFeed){
    cmcRequest??=marketQuotes(url,options).finally(()=>{cmcRequest=null})
    const quotes=await cmcRequest
    rows=symbol==='TOTAL'?parseTotal(quotes):parseDominance(quotes)
  }
  else {
    const res=await fetch(url,options)
    if(!res.ok)throw Error('Feed unavailable')
    rows=symbol==='WALCL'?parseFed(await res.text()):parseMarket(await res.json(),symbol==='GOLD'?'GC=F':'DX-Y.NYB')
  }
  const checked=Date.now()
  if(rows.length<2 || !rows.every(([t],i)=>Number.isFinite(t)&&t<=checked&&(!i||t>rows[i-1][0])))throw Error('Invalid time series')
  if(checked-rows.at(-1)[0]>(feeds[symbol]===cmcFeed?1:symbol==='WALCL'?12:7)*86400000)throw Error('Stale feed')
  const entry={rows,checked,expires:checked+ttl}
  cache.set(symbol,entry)
  return entry
}

export default {
  async fetch(request) {
    const path=new URL(request.url).pathname
    if(request.method!=='GET'&&request.method!=='HEAD')return new Response(null,{status:405})
    const symbol=path.match(/^\/api\/macro\/(TOTAL|WALCL|DXY|GOLD|BTC\.D)$/)?.[1]
    if(symbol){
      let entry=cache.get(symbol)
      try{
        if(!entry||entry.expires<=Date.now()){
          if(!pending.has(symbol))pending.set(symbol,refresh(symbol).finally(()=>pending.delete(symbol)))
          entry=await pending.get(symbol)
        }
      }catch{
        if(!entry)return Response.json({error:'Feed unavailable'},{status:503,headers:{'Cache-Control':'no-store'}})
      }
      return Response.json({...entry,stale:entry.expires<=Date.now()},{headers:{'Cache-Control':'private, no-store'}})
    }
    const key=path==='/'?'index.html':path.slice(1)
    if(!Object.hasOwn(assets,key))return new Response('Not found',{status:404})
    const type=key.endsWith('.html')?'text/html':key.endsWith('.js')?'text/javascript':'application/json'
    return new Response(assets[key],{headers:{'Content-Type':type+'; charset=utf-8','Cache-Control':'private, no-cache'}})
  }
}
