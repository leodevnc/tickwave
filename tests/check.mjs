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
const { macroData, macroBars, observationScale } = runInNewContext(
  read('macro.js') + '\n;({macroData, macroBars, observationScale})',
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
const files = ['WALCL','DXY','GOLD']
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
    assert.equal(row.length, name === 'WALCL' ? 2 : 6, label)
    if (name !== 'WALCL') {
      assert(low > 0 && low <= Math.min(open,close) && high >= Math.max(open,close) && volume >= 0, label)
    }
    last = time
  }
}
console.log('Checked both scripts and ' + checked + ' time series.')
