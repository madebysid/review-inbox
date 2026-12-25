const {parse,groups,csv,classify,complaints}=require('./model');
const assert=require('node:assert/strict');
const html=require('node:fs').readFileSync('index.html','utf8');
const policy=html.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
assert.match(policy,/(?:^|;\s*)style-src\s+'self'(?:;|$)/,'The browser must allow the dashboard stylesheet');
const stylesheet=html.match(/rel="stylesheet" href="([^"?]+)/)[1];
assert.match(require('node:fs').readFileSync(stylesheet,'utf8'),/\.summary/);
const {items}=parse(require('node:fs').readFileSync('example.csv','utf8'));
assert.equal(items.length,12);
assert.equal(groups(items)[0].rows.length,4);
assert.equal(groups(items).flatMap(g=>g.rows).length,9);
const parsed=parse('stars,review_body,product_handle\r\n2,"late, ""again""\nvery late",s\r\n7,invalid,x');
assert.equal(parsed.items[0].text,'late, "again"\nvery late');
assert.equal(parsed.skipped,1);
assert.equal(classify('completely unexpected'),6);
assert.throws(()=>parse('bad,format\n1,2'));
assert.throws(()=>parse('rating,body\n2,"no'));
assert.equal(groups(parse('rating,body\n5,Great').items).length,0);
items[0].topic=6;
assert.equal(groups(items)[0].rows.length,3);
assert.ok(csv(parse('rating,body\n2,=1+1').items).includes("'=1+1"));
const sheet=parse('Rating\tReview body\tProduct\r\n2\t"Late, again\nand broken"\tShirt\r\n5\tGreat!\t');
assert.equal(sheet.items.length,2);
assert.equal(sheet.items[0].text,'Late, again\nand broken');
assert.equal(groups(sheet.items).length,1);
const inbox=complaints(' Zipper broke\r\n\nShipping was late, again.\n');
assert.equal(inbox.items.length,2);
assert.equal(inbox.items[0].rating,null);
assert.equal(groups(inbox.items).length,2);
assert.ok(csv(inbox.items).includes('"Unspecified","","Zipper broke"'));
assert.throws(()=>complaints('   '));
assert.throws(()=>complaints('message\n'.repeat(10001)));
assert.throws(()=>complaints('a'.repeat(3000001)));
assert.throws(()=>parse('no headers'));
const {model,topics,cleanThemes,clusters}=require('./model');
assert.equal(model([80,45,50,200]).net,1600);
assert.equal(model([80,45,50,200]).breakEven,5);
assert.equal(model([2,14,50,30]).net,-16);
for(const bad of [[0,0,101,0],[1,'',5,5],[0,-1,1,2],[0.25,100,50,0],undefined])assert.equal(model(bad),null);
for(const [text,expected] of [
 ['The battery will not charge','Battery & charging'],
 ['Coffee tasted stale','Taste & freshness'],
 ['This serum irritated my skin','Skin reaction'],
 ['I was billed twice','Billing & pricing'],
 ['The candle scent was too weak','Scent & longevity'],
 ['The cap came loose and oil spilled everywhere.','Packaging']
])assert.equal(topics[classify(text)][0],expected);
assert.equal(clusters([{id:1,text:'The cap leaks'},{id:2,text:'Bottle leaked'}])[0].name,'leak');
const theme={name:'Test',action:'Inspect',ids:[1]};
assert.equal(cleanThemes(JSON.stringify([theme]),1).length,1);
assert.throws(()=>cleanThemes(JSON.stringify([theme,theme]),1));
assert.throws(()=>cleanThemes(JSON.stringify([theme]),0));
assert.equal(parse('rating,body,product_handle\n2,Disappointed,coffee-beans').items[0].product,'coffee-beans');
(async()=>{
 const {domainFor,fetchReviews}=await import('./server.mjs');
 assert.throws(()=>domainFor('https://example.org/review/company.com'));
 const mock=async url=>({ok:true,json:async()=>url.endsWith('/latest')?
   {reviews:[{stars:2,text:'Late',consumer:{displayName:'Ignore'}}]}:{businessUnits:[{id:'example'}]}});
 const result=await fetchReviews('https://www.trustpilot.com/review/example.com','test',mock);
 assert.deepEqual(result.rows,[[2,'Late']]);
 console.log('Customer Revenue Intelligence tests passed');
})().catch(error=>{console.error(error);process.exitCode=1});
