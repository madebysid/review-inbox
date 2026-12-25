const topics = [
 ['Delivery','late delayed slow delivery shipping shipped tracking courier arrived package weeks waiting delivered transit parcel lost','Check the carrier scans and compare actual delivery dates with checkout estimates.'],
 ['Fit & sizing','size sizes sizing fit fits small tight large big short loose narrow chart sleeves waistband shrank','Measure the affected variants and check the measurements against the size guide.'],
 ['Product quality','broke broken defective cracked stopped working damaged faulty poor quality ripped torn hole flimsy fell apart seams stitching scratched zipper','Inspect returned items by batch and send the failure pattern to the supplier.'],
 ['Wrong item','received incorrect wrong item different color colour pictured description missing parts ordered instead mismatch','Compare order records with pick lists, SKU labels and listing photos.'],
 ['Service & returns','refund returns return exchange support service emails contact response reply replied customer unanswered unhelpful','Check the oldest unresolved tickets and refund processing times.'],
 ['Packaging','packaging box crushed packing seal wrap opened dented bubble envelope leaking leaks leaked leak leaky leakage spilled pump cap bottle','Inspect seals and packing materials. Test a small shipment with the proposed change and compare damage rates.'],
 ['Needs review','','Read the comments and assign an owner before acting.']
];
topics.push(
 ['Battery & charging','battery batteries charge charging charger drains drained power overheating overheats','Compare failure reports by model and firmware. Test charging and runtime on returned devices.'],
 ['Skin reaction','rash skin irritation irritated burning redness breakout itchy itching reaction allergy','Route reported reactions for safety review and record the affected product and batch.'],
 ['Scent & longevity','scent perfume fragrance aroma smell smells weak longevity fades faded lasting','Compare batches and test whether the description sets realistic expectations for scent and duration.'],
 ['Taste & freshness','stale bitter spoiled flavour flavor taste tasted sour rancid expired freshness mould mold','Compare packing dates, seals and storage conditions across affected batches.'],
 ['Billing & pricing','billed twice billing charged overcharged duplicate invoice pricing subscription expensive payment fees','Reconcile charges with orders. Check renewals and retry logic for duplicate payments.'],
 ['Setup & reliability','login install installation setup app crash crashes freezes errors pairing bluetooth wifi disconnects syncing','Reproduce the failed step on the reported device and version. Track completion after the fix.'],
 ['Assembly & dimensions','assembly assemble screws dimensions measurements instructions manual width height','Check dimensions, instructions and included components against the listing.'],
 ['Service delays','queue appointment booking reservation waiter staff checkin wait','Compare wait times by shift and test a change to scheduling.']
);
const defaultCount=topics.length;
const tokens=s=>new Set(s.toLowerCase().match(/[a-z']{3,}/g)||[]);
const vocabulary=topics.map(t=>tokens(t[1]));
// Binary term frequency and inverse document frequency over the seed topics.
function classify(text){
 const terms=tokens(text.replace(/(?:delivery|shipping|packaging|size) (?:was |is )?(?:fine|great|perfect|good|ok)\b/gi,''));
 const phrases=[[/\b(charged twice|double charged|duplicate charge)\b/i,11],[/\b(wrong (item|product|color|colour)|missing parts)\b/i,3],[/\b(too (big|small|tight|loose)|size chart)\b/i,1]];
 for(const [pattern,id] of phrases)if(pattern.test(text))return id;
 let best=6, score=0;
 vocabulary.forEach((v,i)=>{
   let sum=0;
   for(const word of v)if(terms.has(word))sum+=Math.log(vocabulary.length/vocabulary.filter(t=>t.has(word)).length);
   const similarity=sum/Math.sqrt(v.size||1);
   if(similarity>score){score=similarity;best=i}
 });
 return best;
}
function parse(source){
 const data=source.replace(/^\uFEFF/,'').replace(/[\r\n]+$/,'');
 if(new TextEncoder().encode(data).length>3000000)throw Error('Use up to 3 MB at a time.');
 const header=data.split(/[\r\n]/,1)[0];
 const delimiter=header.includes('\t')?'\t':header.includes(';')&&!header.includes(',')?';':',';
 const rows=[];
 let row=[],cell='',quoted=false;
 for(let n=0;n<data.length;n++){
   const c=data[n];
   if(c==='"'&&quoted&&data[n+1]==='"'){cell+='"';n++}
   else if(c==='"'&&(quoted||!cell))quoted=!quoted;
   else if(!quoted&&c===delimiter){row.push(cell);cell=''}
   else if(!quoted&&/[\r\n]/.test(c)){
     if(row.length||cell.trim())rows.push([...row,cell]);
     row=[];cell='';
   }else cell+=c;
 }
 if(quoted)throw Error('Unclosed quote in the table. Check the last row you copied.');
 if(row.length||cell.trim())rows.push([...row,cell]);
 const cols=(rows.shift()||[]).map(c=>c.toLowerCase().replace(/[^a-z]/g,''));
 const find=(...keys)=>keys.map(k=>cols.indexOf(k)).find(i=>i>=0);
 const body=find('body','reviewbody','reviewcontent','reviewtext','reviewcontenttext','content','comment','comments','review','text','message');
 const rating=find('rating','stars','score','reviewrating','starrating','reviewstars');
 const product=find('producttitle','productname','producthandle','product','sku','productid');
 if(body===undefined||rating===undefined)throw Error('Include the header row with rating and body columns. For messages without ratings, choose Paste complaints.');
 if(rows.length>10000)throw Error('Use at most 10,000 rows at a time.');
 const items=[];
 for(const r of rows){
   const text=r[body]?.trim(), value=Number(r[rating]);
   if(!text||!Number.isInteger(value)||value<1||value>5||r.length!==cols.length)continue;
   items.push({text,rating:value,product:r[product]?.trim()||'Unspecified',topic:value<=3?classify(text):null});
 }
 if(!items.length)throw Error('No valid reviews. Check ratings, empty text and quoted commas.');
 return {items,skipped:rows.length-items.length};
}
function complaints(source){
 if(new TextEncoder().encode(source).length>3000000)throw Error('Use up to 3 MB at a time.');
 const lines=source.split(/\r\n?|\n/).map(line=>line.trim()).filter(Boolean);
 if(!lines.length)throw Error('Paste at least one complaint, one per line.');
 if(lines.length>10000)throw Error('Use at most 10,000 complaints at a time.');
 return {unrated:true,skipped:0,items:lines.map(text=>({
  text,rating:null,product:'Unspecified',topic:classify(text)
 }))};
}
function groups(items){
 return topics.map(([name,,task],id)=>({id,name,task,rows:items.filter(r=>r.topic===id)}))
 .filter(g=>g.rows.length).sort((a,b)=>b.rows.length-a.rows.length||a.id-b.id);
}
function csvTable(rows){
 const quote=v=>'"'+String(v??'').replace(/^(\s*[=+\-@\t\r])/,"'$1").replace(/"/g,'""')+'"';
 return rows.map(row=>row.map(quote).join(',')).join('\r\n');
}
function csv(items){
 return csvTable([['Topic','Total in topic','Suggested check','Product','Rating','Review'],...groups(items).flatMap(g=>g.rows.map(r=>[g.name,g.rows.length,g.task,r.product,r.rating,r.text]))]);
}
// Monthly counts come from the merchant's records, never from the number of reviews.
function model(inputs){
 if(!inputs||inputs.length!==4||inputs.some(x=>x==null||String(x).trim()===''||!Number.isFinite(+x)||+x<0||+x>1e8))return null;
 const [cases,cost,percent,spend]=inputs.map(Number);
 if(percent>100||!Number.isInteger(cases))return null;
 const gross=cases*cost*percent/100;
 return {gross,net:Math.round((gross-spend)*100)/100,breakEven:cost?Math.ceil(spend/cost):null};
}
function cleanThemes(raw,limit){
 const body=JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
 if(!Array.isArray(body)||!body.length||body.length>10)throw Error('Invalid themes');
 const seen=new Set();
 return body.map(t=>{
  if(typeof t.name!=='string'||!t.name.trim()||t.name.length>65||typeof t.action!=='string'||!t.action.trim()||t.action.length>300||!Array.isArray(t.ids)||!t.ids.length)throw Error('Incomplete theme');
  for(const id of t.ids){
   if(!Number.isInteger(id)||id<1||id>limit||seen.has(id))throw Error('Invalid reference');
   seen.add(id);
  }
  return {name:t.name.trim(),action:t.action.trim(),ids:t.ids};
 });
}
// Greedy TF-IDF nearest-neighbour clustering over short complaints.
// Shared terms supply the labels, keeping this fallback independent of a model download.
function clusters(excerpts){
 const ignore=new Set('the this that these those with from was were too for but and just have after had has when first does did very they their still than are all not yet every only our its into again before would there what been really also more out one your you didn never about even'.split(' '));
 const docs=excerpts.map(({text})=>new Set([...tokens(text)].filter(w=>!ignore.has(w)).map(w=>w.replace(/^(leak|charge|deliver|break|ship|refund|pump|delay|bottle)(ed|s|ing)$/,'$1'))));
 const df=new Map();
 docs.forEach(words=>words.forEach(w=>df.set(w,(df.get(w)||0)+1)));
 const weight=w=>Math.pow(1+Math.log((1+docs.length)/(1+df.get(w))),2);
 const sum=words=>[...words].reduce((n,w)=>n+weight(w),0);
 const candidates=[];
 docs.forEach((a,i)=>{
  docs.slice(i+1).forEach((b,j)=>{
   const common=[...a].filter(w=>b.has(w)).sort((x,y)=>weight(y)-weight(x));
   const similarity=sum(common)/Math.sqrt(sum(a)*sum(b));
   if(common.length&&similarity>=0.09)candidates.push({i,j:i+1+j,similarity,common});
  });
 });
 const used=new Set(),result=[];
 for(const {i,j,common} of candidates.sort((a,b)=>b.similarity-a.similarity)){
  if(used.has(i)||used.has(j))continue;
  const ids=[];
  docs.forEach((doc,n)=>{
   if(!used.has(n)&&common.every(w=>doc.has(w))){ids.push(excerpts[n].id);used.add(n)}
  });
  result.push({name:common.slice(0,3).join(' / '),ids});
 }
 return result.sort((a,b)=>b.ids.length-a.ids.length).slice(0,6);
}
if(typeof module!=='undefined')module.exports={parse,complaints,groups,csv,classify,topics,model,cleanThemes,clusters};
