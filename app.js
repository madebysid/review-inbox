const sample="product,rating,body\nLinen shirt,2,\"Ordered my usual size, but the sleeves are too short.\"\nLinen shirt,3,The shoulders fit but the waist is tight.\nCanvas tote,1,The zipper broke after two days.\nLinen shirt,2,The sizing chart is wrong. Go up one size.\nCanvas tote,2,Tracking never updated and my parcel arrived late.\nCanvas tote,1,The stitching fell apart on the first outing.\nLinen shirt,3,Too large even after washing.\nLinen shirt,1,Still waiting for a refund from support.\nCanvas tote,3,Delivery took three weeks.\nCanvas tote,5,Love the fabric.\nLinen shirt,5,Perfect.\nLinen shirt,4,Great color and arrived early.";
const $=s=>document.querySelector(s);
const node=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el};
let dataset,source,selected,page=0,filtered,edited=0;
const product=$('#product');
function load(data,label,parser=parse){
 const next=parser(data);
 if(edited&&!confirm('Replace the current data and discard topic edits? Download the CSV first if you need to keep them.'))return false;
 dataset=next;
 source=label;
 edited=0;
 const names=[...new Set(dataset.items.map(r=>r.product))].sort();
 product.replaceChildren(new Option('All products',''),...names.map(n=>new Option(n,n)));
 product.value='';
 reset();
 $('#error').textContent='';
 return true;
}
function reset(){page=0;selected=null;render()}
function render(){
 filtered=dataset.items.filter(r=>!product.value||r.product===product.value);
 const list=groups(filtered);
 const active=list.find(g=>g.id===selected)||list[0];
 selected=active?.id;
 const count=list.reduce((sum,g)=>sum+g.rows.length,0);
 product.hidden=!!dataset.unrated;
 $('#status').dataset.example=String(source==='Sample store');
 $('#status').textContent=source+' · '+(dataset.unrated?count+' unrated complaints':count+' of '+filtered.length+' rated 1–3 stars')+(dataset.skipped?' · '+dataset.skipped+' invalid rows skipped':'')+(edited?' · '+edited+' edits':'');
 $('#scope').textContent=source==='Sample store'?'You’re viewing fictional reviews. Try Delivery to see two complaints, or choose an import option above to replace this example.':dataset.unrated?'Every nonempty line is included. No star ratings were assigned.':'Only reviews rated 1–3 stars are grouped. Choose a product to narrow the results.';
 $('#topics').replaceChildren();
 for(const group of list){
  const button=node('button',group.name);
  button.append(node('span',group.rows.length));
  button.setAttribute('aria-pressed',group===active);
  button.onclick=()=>{selected=group.id;page=0;render()};
  $('#topics').append(button);
 }
 $('h2').textContent=active?.name||'No low ratings';
 $('#task').textContent=active?.task||'No 1–3 star reviews in this selection.';
 $('#task').classList.toggle('empty',!active);
 const rows=active?.rows||[];
 $('#reviews').replaceChildren();
 const pages=Math.ceil(rows.length/6);
 page=Math.max(0,Math.min(page,pages-1));
 for(const r of rows.slice(page*6,page*6+6)){
  const item=node('article','');
  const row=node('div','');row.className='row';
  const select=node('select','');select.setAttribute('aria-label','Reassign review of '+r.product);
  topics.forEach(([name],i)=>select.add(new Option(name,i)));
  select.value=r.topic;
  select.onchange=()=>{r.topic=Number(select.value);edited++;render()};
  const label=node('label','Topic');label.append(select);
  row.append(node('small',dataset.unrated?'Unrated complaint':r.rating+'/5 · '+r.product),label);
  item.append(row,node('p',r.text));$('#reviews').append(item);
 }
 $('#export').disabled=!count;
 $('#prev').disabled=page===0;
 $('#next').disabled=page+1>=pages;
 $('#page').textContent=pages?'Page '+(page+1)+' of '+pages:'';
}
$('#prev').onclick=()=>{page--;render()};
$('#next').onclick=()=>{page++;render()};
product.onchange=reset;
const box=$('#pasteBox'),paste=$('#paste');
let unrated=false;
function showPaste(messages){
 unrated=messages;
 box.hidden=false;
 $('#error').textContent='';
 $('#prompt').textContent=messages?'Paste one complaint per line. Omit signatures, contact information and order numbers.':'Paste cells including the rating and body headers. The product column is optional.';
 paste.placeholder=messages?'The zipper broke after two days.\nMy order arrived late.':'product\trating\tbody\nShirt\t2\tThe sleeves are too short.';
 paste.focus();
}
function closePaste(){
 box.hidden=true;
 paste.value='';
 $('#error').textContent='';
}
function showResults(){
 closePaste();
 $('#guide').scrollIntoView({block:'start'});
}
$('#sheet').onclick=()=>showPaste(false);
$('#messages').onclick=()=>showPaste(true);
$('#cancel').onclick=closePaste;
$('#analyze').onclick=()=>{
 try{
  if(load(paste.value,unrated?'Pasted messages':'Your spreadsheet',unrated?complaints:parse))showResults();
 }catch(err){$('#error').textContent=err.message+' Previous results are still displayed.'}
};
$('#sample').onclick=e=>{
 e.preventDefault();
 if(load(sample,'Sample store'))showResults();
};
$('#upload').onclick=()=>$('input').click();
$('input').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 try{
  if(file.size>3000000)throw Error('The file exceeds 3 MB.');
  if(/\.xls[xmb]?$/i.test(file.name))throw Error('Choose Paste spreadsheet and copy the cells from Excel, or save as CSV UTF-8.');
  if(load(await file.text(),'Your CSV · '+file.name))showResults();
 }catch(err){$('#error').textContent=err.message+' Previous results are still displayed.'}
 finally{e.target.value=''}
};
$('#export').onclick=()=>{
 const link=node('a','');
 link.href=URL.createObjectURL(new Blob(['\uFEFF',csv(filtered)],{type:'text/csv;charset=utf-8'}));
 link.download='review-issues.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1500);
};
load(sample,'Sample store');
