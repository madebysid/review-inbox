const topics = [
 ['Delivery','late delayed slow delivery shipping shipped tracking courier arrived missing package weeks waiting never delivered transit parcel lost','Check the carrier scans and compare actual delivery dates with checkout estimates.'],
 ['Fit & sizing','size sizes sizing fit fits small tight too large big short loose narrow chart sleeves waistband shrank','Measure the affected variants and check the measurements against the size guide.'],
 ['Product quality','broke broken defective cracked stopped working damaged faulty poor quality ripped leaking leaked torn hole flimsy fell apart seams stitching scratched zipper','Inspect returned items by batch and send the failure pattern to the supplier.'],
 ['Wrong item','received incorrect wrong item different color colour pictured description missing parts ordered instead mismatch','Compare order records with pick lists, SKU labels and listing photos.'],
 ['Service & returns','refund returns return exchange support service emails contact response reply replied customer unanswered unhelpful','Check the oldest unresolved tickets and refund processing times.'],
 ['Packaging','packaging box crushed packing seal wrap opened dented bubble envelope','Inspect packing materials and test protection during transit.'],
 ['Needs review','','Read the comments and assign an owner before acting.']
];
const tokens=s=>new Set(s.toLowerCase().match(/[a-z']{3,}/g)||[]);
const vocabulary=topics.map(t=>tokens(t[1]));
// Binary term frequency and inverse document frequency over the seed topics.
function classify(text){
 const terms=tokens(text);
 let best=topics.length-1, score=0;
 vocabulary.forEach((v,i)=>{
   let sum=0;
   for(const word of v)if(terms.has(word))sum+=Math.log(topics.length/vocabulary.filter(t=>t.has(word)).length);
   const similarity=sum/Math.sqrt(v.size||1);
   if(similarity>score){score=similarity;best=i}
 });
 return best;
}
function parse(source){
 const data=source.replace(/^\uFEFF/,'').replace(/[\r\n]+$/,'');
 if(new TextEncoder().encode(data).length>3000000)throw Error('Use up to 3 MB at a time.');
 const delimiter=data.split(/[\r\n]/,1)[0].includes('\t')?'\t':',';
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
 const body=find('body','reviewbody','reviewcontent','reviewtext','content','comment','comments','review','text','message');
 const rating=find('rating','stars','score','reviewrating','starrating');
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
function csv(items){
 const quote=v=>'"'+String(v??'').replace(/^(\s*[=+\-@\t\r])/,"'$1").replace(/"/g,'""')+'"';
 return [['Topic','Total in topic','Suggested check','Product','Rating','Review'],...groups(items).flatMap(g=>g.rows.map(r=>[g.name,g.rows.length,g.task,r.product,r.rating,r.text]))].map(row=>row.map(quote).join(',')).join('\r\n');
}
if(typeof module!=='undefined')module.exports={parse,complaints,groups,csv,classify};

