import {chromium} from 'playwright'
const browser=await chromium.launch({channel:'chrome',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:1440,height:970}})
p.on('pageerror',e=>console.log(e.message))
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,130))})
p.setDefaultTimeout(20000)
await p.route("https://**/*",r=>r.abort())
await p.addInitScript(()=>{localStorage.setItem('tv.quality','"Lite"');localStorage.setItem('tv.pause','yes')})
await p.goto('http://127.0.0.1:5173/',{waitUntil:'domcontentloaded'})
await p.waitForTimeout(1200)
const shot=async title=>{await p.waitForTimeout(350);await p.screenshot({path:'checks/view-'+title+'.jpg',quality:84})}
await shot('home')
console.log((await p.locator('body').innerText()).slice(0,180))
for(const k of ['aerial','sea','resort','night','stars']){
 await p.locator('.zone-'+k).scrollIntoViewIfNeeded()
 await shot(k)
}
await p.evaluate(()=>window.scrollTo(0,0))
await p.setViewportSize({width:390,height:844})
await shot('small')
await p.locator('.to>button').click()
await shot('popup')
}finally{await browser.close()}