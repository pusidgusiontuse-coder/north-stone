const fs=require('node:fs/promises')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const base='https://pusidgusiontuse-coder.github.io/north-stone/'
const targets=[
 ['', 'index.html'],['?lang=ru','index.html'],['index.html?lang=ru','index.html'],['en/', 'en/index.html'],['en/index.html','en/index.html'],
 ...['main.js','shop.js','shop.css','styles.css','studio.css','flight.css','models.js'].map(x=>[x+'?v=ns-5',x])
]
async function check(){
 for(const file of await fs.readdir('assets')){
  if(!file.endsWith('.txt'))targets.push(['assets/'+file,'assets/'+file])
 }
 const pending=targets.slice()
 async function verify(){
  while(pending.length){
   const [url,path]=pending.shift()
   const raw=await fs.readFile(path)
   let ok=false
   for(let i=0;i<3;i++){
    const response=await fetch(base+url+(i?((url.includes('?')?'&':'?')+'check=flight'+i):''))
    const body=Buffer.from(await response.arrayBuffer())
    ok=response.ok&&body.equals(raw)
    if(ok){console.log('OK',url||'root',i?'(fresh request)':'');break}
    console.log('Retry',url,response.status,body.length)
    await new Promise(r=>setTimeout(r,1500))
   }
   assert.ok(ok,'Mismatch '+url)
  }
 }
 await Promise.all([verify(),verify(),verify(),verify()])
 console.log('Release comparison passed for '+targets.length+' URLs')
 const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  for(const [language,expected] of [['fr-FR','en'],['ru-RU','ru']]){
   const page=await browser.newPage({locale:language,viewport:{width:1080,height:780}})
   const errors=[]
   page.on('pageerror',err=>errors.push(err.message))
   await page.goto(base+'#showcase')
   await page.waitForSelector('html.cinema .hero .devices [data-device="both"][aria-pressed="true"]',{timeout:26000})
   await page.waitForFunction(()=>document.querySelector('.hero-model canvas').width>300)
   assert.equal(await page.locator('html').getAttribute('lang'),expected)
   await page.click('[data-site="2"]')
   await page.click('.hero .zoom')
   await page.click('.viewer [data-device="phone"]')
   await page.click('[data-view="shot"]')
   assert.match(await page.getAttribute('.realShot img','src'),/m2\.jpg/)
   await page.click('.dismiss')
   assert.deepEqual(errors,[])
   console.log(language,'Live camera and gallery passed',page.url())
   await page.close()
  }
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
