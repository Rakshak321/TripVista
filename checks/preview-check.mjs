import {chromium} from 'playwright'
const b=await chromium.launch({channel:'chrome',args:['--no-sandbox','--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:1440,height:960}})
p.on('pageerror',e=>console.log('PAGE',e.message))
p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,260))})
await p.route('https://**/*',r=>r.abort())
await p.goto('http://127.0.0.1:5173',{waitUntil:'domcontentloaded'})
await p.locator('.engine').waitFor({timeout:15000})
await p.waitForTimeout(1800)
const shot=async name=>p.screenshot({path:name+'.jpg',quality:86,timeout:15000})
await shot('intro')
await p.waitForTimeout(4500)
await shot('desk')
console.log(await p.evaluate(()=>[document.body.innerText.slice(0,200),...Array.from(document.querySelectorAll('video'),v=>[v.readyState,v.currentTime]),document.querySelectorAll('canvas').length]))
await p.setViewportSize({width:390,height:844})
await p.waitForTimeout(1100);await shot('mobile')
}finally{await b.close()}