import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

const host='127.0.0.1:8790';
const files={'/index.html':'text/html','/app.js':'text/javascript','/model.js':'text/javascript','/samples.js':'text/javascript','/dashboard.css':'text/css','/example.csv':'text/csv'};
export function domainFor(input){
 const u=new URL(input);
 const match=u.pathname.match(/^\/review\/([a-z0-9.-]+\.[a-z]{2,})\/?$/i);
 if(!match||!/^([a-z0-9-]+\.)?trustpilot\.com$/i.test(u.hostname)||u.protocol!=='https:'||u.port||u.username||u.password)throw Error('Enter a Trustpilot review URL such as https://www.trustpilot.com/review/example.com');
 return match[1].toLowerCase();
}
export async function fetchReviews(url,key,request=fetch){
 const domain=domainFor(url);
 async function get(path){
  const r=await request('https://datasolutions.trustpilot.com/v1/business-units'+path,{headers:{apikey:key},redirect:'error',signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error('Trustpilot request failed. Check your Data Solutions access and domain. HTTP '+r.status);
  return r.json();
 }
 const units=(await get('?domain='+encodeURIComponent(domain))).businessUnits;
 const unit=units?.find(b=>b.name?.identifying?.toLowerCase()===domain)||(units?.length===1?units[0]:null);
 if(!unit||!/^[a-z0-9-]+$/i.test(unit.id))throw Error('No unique business found. Check the domain.');
 const result=await get('/'+unit.id+'/reviews/latest');
 const reviews=Array.isArray(result)?result:result.reviews??result.serviceReviews;
 if(!Array.isArray(reviews)||!reviews.length)throw Error('No latest reviews returned.');
 return {domain,rows:reviews.map(r=>[r.stars,r.text||r.title])};
}
export function start(){
 const key=process.env.TRUSTPILOT_API_KEY;
 const model=process.env.OLLAMA_MODEL;
 return createServer(async(req,res)=>{
  const send=(code,body,type='application/json')=>{
   res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY'});
   res.end(type==='application/json'?JSON.stringify(body):body);
  };
  try{
   if(req.headers.host!==host)return send(403,{});
   const path=req.url.split('?')[0]||'/';
   if(req.method==='GET'){
    if(path==='/options')return send(200,{trust:!!key,ai:!!model});
    const file=path==='/'?'/index.html':path;
    if(Object.hasOwn(files,file))return send(200,await readFile(new URL('.'+file,import.meta.url)),files[file]);
    return send(404,{});
   }
   if(req.method!=='POST'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return send(403,{});
   let source='';req.setEncoding('utf8');
   for await(const part of req){source+=part;if(source.length>50000)return send(413,{})}
   const data=JSON.parse(source);
   if(path==='/trustpilot'&&key)return send(200,await fetchReviews(data.url,key));
   if(path==='/ai'&&model){
    const response=await fetch('http://127.0.0.1:11434/api/generate',{method:'POST',headers:{'Content-Type':'application/json'},redirect:'error',signal:AbortSignal.timeout(120000),
     body:JSON.stringify({model,prompt:data.prompt,stream:false,options:{temperature:0,num_predict:1000}})});
    if(!response.ok)return send(502,{error:'Model unavailable'});
    return send(200,{response:(await response.json()).response});
   }
   send(404,{error:'Integration not enabled.'});
  }catch(e){send(502,{error:/^(Trustpilot request|Enter a Trustpilot|No unique|No latest)/.test(e.message)?e.message:'Check the input and local integration settings.'})}
 }).listen(8790,'127.0.0.1',()=>console.log('Open http://'+host));
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)start();
