import {existsSync,readFileSync,readdirSync,mkdirSync,writeFileSync,copyFileSync} from 'node:fs'
const dir=existsSync('public/index.html')?'public':'dist'
const assets={}
for(const file of readdirSync(dir)){
 if(/^(index\.html|(?:macro|app)\.js|(?:TOTAL|BTC\.D|GOLD|DXY|WALCL|(?:BTC|ETH|SOL|XRP|BNB|DOGE|ADA|LINK|AVAX|WLD|ZEC|TRX)(?:15m|1h|4h|1d|1w|1M))\.json)$/.test(file))assets[file]=readFileSync(dir+'/'+file,'utf8')
}
if(!assets['index.html']||!assets['app.js']||!assets['macro.js'])throw Error('Missing client')
const src=readFileSync('worker/index.mjs','utf8')
mkdirSync('dist/server',{recursive:true})
writeFileSync('dist/server/index.js',src.replace('/* BUNDLED_ASSETS */ {}',()=>JSON.stringify(assets)))
if(existsSync('.openai/hosting.json')){
 mkdirSync('dist/.openai',{recursive:true})
 copyFileSync('.openai/hosting.json','dist/.openai/hosting.json')
}
