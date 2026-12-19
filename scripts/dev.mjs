import {createServer} from 'node:http'
import worker from '../dist/server/index.js'
const args=process.argv.slice(2)
function option(key, fallback){
 const index=args.indexOf('--'+key)
 return index===-1 ? fallback : args[index+1]
}
const port=Number(option('port',process.env.PORT||8000))
createServer(async(req,res)=>{
 try{
  const request=new Request(new URL(req.url,'http://localhost'),{method:req.method})
  const result=await worker.fetch(request)
  res.writeHead(result.status,Object.fromEntries(result.headers))
  res.end(Buffer.from(await result.arrayBuffer()))
 }catch{res.writeHead(500);res.end()}
}).listen(port,option('host','127.0.0.1'),()=>console.log('Tickwave listening on port '+port))
