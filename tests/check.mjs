import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { Script, runInNewContext } from 'node:vm'
const file = name => new URL('../dist/' + name, import.meta.url)
const read = name => readFileSync(file(name), 'utf8')
const html = read('index.html')
for (const name of ['macro.js', 'app.js']) {
  new Script(read(name), { filename: name })
  assert(html.includes('src="' + name + '"'))
}
assert(html.indexOf('src="macro.js"') < html.indexOf('src="app.js"'))

// Synthetic observations keep a fresh checkout testable offline.
const { macroData, macroBars, observationScale, quarterly, quarterLabel, periodAllowed } = runInNewContext(
  read('macro.js') + '\n;({macroData, macroBars, observationScale, quarterly, quarterLabel, periodAllowed})',
  { window:{addEventListener(){}}, document:{addEventListener(){}}, setInterval(){}, monthLabel: t => new Date(t).toISOString().slice(0, 7) }
)
const day = n => Date.UTC(2024, 0, n)
macroData.WALCL = [[day(24), 6], [day(31), 7], [day(38), 8]]
assert.deepEqual(Array.from(macroBars('WALCL', '1M'), row => row[4]), [7, 8])
macroData.DXY = [
  [day(4), 100, 103, 99, 102, 0],
  [day(5), 102, 105, 101, 104, 0],
  [day(8), 103, 104, 98, 100, 0]
]
const weekly = macroBars('DXY', '1w')
assert.equal(weekly.length, 2)
assert.deepEqual([...weekly[0]], [day(4), 100, 105, 99, 104, 0])
const scale = observationScale(macroData.DXY)
for (const n of [4, 5, 6, 7, 8]) assert.equal(scale.time(scale.index(day(n))), day(n))

macroData.GOLD = macroData.DXY.map(row=>[...row])
assert.deepEqual([...macroBars('GOLD','1M')[0]],[day(4),100,105,98,100,0])
macroData['BTC.D']=[[day(1),50],[day(2),51],[day(38),52]]
assert.equal(macroBars('BTC.D','1M')[0][4],51)
assert.equal(macroBars('BTC.D','3M')[0][4],52)
macroData.TOTAL=[[day(1),1.23],[day(2),1.45],[day(38),1.51]]
assert.equal(macroBars('TOTAL','1M')[0][4],1.45)
assert.equal(macroBars('TOTAL','3M')[0][4],1.51)
for(const k of ['1d','1w','1M','3M'])assert(periodAllowed('TOTAL',k))
const scalarSeries=name=>['TOTAL','BTC.D','WALCL'].includes(name)
const files = ['TOTAL','BTC.D','WALCL','DXY','GOLD']
for (const symbol of 'BTC ETH SOL XRP BNB DOGE ADA LINK AVAX WLD ZEC TRX'.split(' ')) {
  for (const interval of ['15m','1h','4h','1d','1w','1M']) files.push(symbol + interval)
}
let checked = 0
for (const name of files) {
  if (!existsSync(file(name + ".json")) && !process.argv.includes("--full")) continue
  checked++
  const series = JSON.parse(read(name + '.json'))
  assert(series.length > 1, name)
  let last = 0
  for (const row of series) {
    const [time, open, high, low, close, volume] = row
    const label = name + ' @ ' + time
    assert(row.every(Number.isFinite) && time > last && open > 0, label)
    assert.equal(row.length, scalarSeries(name) ? 2 : 6, label)
    if(name==='BTC.D')assert(open<=100,label)
    if (!scalarSeries(name)) {
      assert(low > 0 && low <= Math.min(open,close) && high >= Math.max(open,close) && volume >= 0, label)
    }
    last = time
  }
}
console.log('Checked both scripts and ' + checked + ' time series.')

// UTC year rollover, leap day, partial quarters, volume and period-end Fed observations.
const candles=[
 [Date.UTC(2023,11,1),9,11,8,10,7],
 [day(1),10,12,9,11,10],
 [Date.UTC(2024,1,29),11,16,8,15,20],
 [Date.UTC(2024,2,31,23,59),15,15,7,8,30],
 [Date.UTC(2024,3,1),8,9,6,7,40]
]
const q=quarterly(candles)
assert.deepEqual(Array.from(q,r=>quarterLabel(r[0])),['2023 Q4','2024 Q1','2024 Q2'])
assert.deepEqual([...q[1]],[day(1),10,16,7,8,60])
assert.equal(candles[1][2],12)
assert.equal(macroBars('WALCL','3M')[0][4],8)
assert.deepEqual([...macroBars('GOLD','3M')[0]],[day(1),100,105,98,100,0])
for(const sym of ['WALCL','DXY','GOLD','WLD','BTC'])assert(periodAllowed(sym,'3M'))
for(const name of files.filter(k=>k.endsWith('1M')||['GOLD','WALCL','DXY','BTC.D','TOTAL'].includes(k))){
 if(!existsSync(file(name+'.json')))continue
 const rows=JSON.parse(read(name+'.json'))
 const bars=quarterly(rows,scalarSeries(name))
 const groups=Map.groupBy(rows,r=>quarterLabel(r[0]))
 assert.equal(bars.length,groups.size)
 for(const [t,o,h,l,c,v] of bars){
  const part=groups.get(quarterLabel(t))
  if(scalarSeries(name)){assert.equal(c,part.at(-1)[1]);continue}
  assert.equal(o,part[0][1])
  assert.equal(h,Math.max(...part.map(r=>r[2])))
  assert.equal(l,Math.min(...part.map(r=>r[3])))
  assert.equal(c,part.at(-1)[4])
  assert.equal(v,part.reduce((sum,r)=>sum+r[5],0))
 }
}
