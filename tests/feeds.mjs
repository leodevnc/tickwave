import assert from 'node:assert/strict'
import worker, {parseTotal,parseDominance,parseFed,parseMarket} from '../worker/index.mjs'
const fixture='<caption>In millions of dollars</caption><series description="Total Assets"><observation index="9-Dec-26" value="6000000.00" /><observation index="16-Dec-26" value="6100000.00" /></series>'
assert.deepEqual(parseFed(fixture),[[Date.UTC(2026,11,9),6],[Date.UTC(2026,11,16),6.1]])
assert.throws(()=>parseFed(fixture.replace('millions','billions')))
const dx={chart:{result:[{meta:{symbol:'DX-Y.NYB'},timestamp:[14,15,16].map(d=>Date.UTC(2026,11,d,5)/1000),indicators:{quote:[{open:[99,null,102],close:[100,null,103],high:[101,null,105],low:[98,null,101]}]}}]}}
assert.equal(parseMarket(dx,'DX-Y.NYB').length,2)
assert.throws(()=>parseMarket(dx,'GC=F'))
const gold=structuredClone(dx)
gold.chart.result[0].meta.symbol='GC=F'
assert.equal(parseMarket(gold,'GC=F').length,2)
const now=Date.now,original=globalThis.fetch
let calls=0,clock=Date.UTC(2026,11,17)
try{
 Date.now=()=>clock
 globalThis.fetch=async()=>{calls++;return calls===1?new Response(fixture):new Response('',{status:503})}
 const feed=s=>worker.fetch(new Request('https://example.org/api/macro/'+s))
 assert.equal((await feed('unknown')).status,404)
 const a=await Promise.all([feed('WALCL'),feed('WALCL')])
 assert.equal(calls,1)
 assert.equal((await a[0].json()).stale,false)
 assert.equal((await feed('WALCL')).status,200)
 assert.equal(calls,1)
 clock+=21600001
 assert.equal((await (await feed('WALCL')).json()).stale,true)
 assert.equal((await feed('DXY')).status,503)
}finally{Date.now=now;globalThis.fetch=original}
console.log('Feed parsing, cache, expiry and failure tests passed.')
const observations=[['00:00',52],['01:00',0],['02:00',54],['03:00',104],['04:00',55]]
 .map(([time,btcDominance])=>({timestamp:'2024-01-01T'+time+':00Z',btcDominance}))
assert.deepEqual(parseDominance(observations,Date.parse('2024-01-01T03:30:00Z')),[[Date.UTC(2024,0,1),54]])
const cap=(hour,usd)=>({timestamp:new Date(Date.UTC(2024,0,1,hour)).toISOString(),quote:[{name:'EUR',totalMarketCap:1},{name:'USD',totalMarketCap:usd}]})
assert.deepEqual(parseTotal([cap(0,1e12),cap(1,1.75e12),cap(2,0),cap(3,null),cap(4,3e12)],Date.UTC(2024,0,1,3)),[[Date.UTC(2024,0,1),1.75]])
