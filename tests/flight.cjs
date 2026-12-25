const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const base='http://127.0.0.1:8431/'
async function test(){
 const chrome=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
 try{
  const errors=[]
  for(const [width,height,locale] of [[1440,900,'ru-RU'],[390,844,'en-US']]){
   const page=await chrome.newPage({viewport:{width,height},locale})
   page.on('pageerror',e=>{errors.push(e.message);console.log(String(e))})
   page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,2000))})
   await page.goto(base)
   await page.waitForLoadState('load')
   await page.waitForFunction(()=>document.querySelector('.hero-model canvas').width!==300||document.documentElement.classList.contains('no3d'),null,{timeout:16000})
   await page.evaluate(()=>document.fonts.ready)
   console.log(width,await page.evaluate(()=>[document.documentElement.lang,document.documentElement.className, document.body.scrollWidth]))
   assert.equal(await page.locator('html').getAttribute('lang'),locale.slice(0,2))
   await page.waitForTimeout(1400)
   for(const p of [0,.318,.538,.75,1]){
    await page.evaluate(x=>window.scrollTo({top:x*(document.querySelector('.hero').offsetHeight-document.querySelector('.flight-window').offsetHeight),behavior:'instant'}),p)
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(r)))))
    const blob=await page.screenshot({path:'render/'+width+'-'+p+'.jpg',type:'jpeg',quality:76})
    console.log('Frame '+p+' '+blob.length)
    const preview=await page.evaluate(async data=>{
     const image=new Image();image.src='data:image/jpeg;base64,'+data;await image.decode()
     const canvas=document.createElement('canvas');canvas.width=Math.min(840,image.width);canvas.height=Math.round(canvas.width*image.height/image.width);
     canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height)
     return canvas.toDataURL('image/jpeg',.68).split(',')[1]
    },blob.toString('base64'))
    console.log('PREVIEW_'+width+'_'+p+'='+preview)
   }
   assert.equal(await page.locator('.cinema').count(),1)
   await page.click('.hero [data-site="3"]')
   await page.click('.hero [data-device="phone"]')
   await page.click('.hero [data-flip]')
   await page.click('.hero [data-zoom]')
   await page.click('[data-view="shot"]')
   assert.match(await page.locator('.realShot img').getAttribute('src'),/m3\.jpg/)
   await page.click('.dismiss')
   assert.equal(await page.locator('#works .exhibit').count(),5)
   assert.equal(await page.locator('[data-print]').count(),5)
   await page.emulateMedia({reducedMotion:'reduce'})
   await page.waitForFunction(()=>!document.documentElement.classList.contains('cinema'))
   await page.close()
  }
  assert.deepEqual(errors,[])
 }finally{await chrome.close()}
}
test().catch(error=>{console.error(error);process.exitCode=1})
