const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.TEST_BASE_URL || 'http://127.0.0.1:5194';
(async()=>{const browser=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? {executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE} : {})});try{
 for(const test of [
  {name:'utm',query:'?ref=0023&utm_source=hotmart&utm_medium=referral&utm_campaign=cmp-123&cpf=52998224725',referer:'https://example.invalid/other',want:'hotmart'},
  {name:'dominio',query:'?ref=0023&cpf=52998224725',referer:'https://go.hotmart.com/privado?email=teste%40example.invalid',want:'hotmart'},
  {name:'dominio_falso',query:'?ref=0023',referer:'https://go.hotmart.com.evil.invalid/',want:'externo'}]){
 const ctx=await browser.newContext();let gtm=0;const others=[];
 await ctx.route('**/*',async route=>{const req=route.request(),u=new URL(req.url());if(u.origin===base)return route.continue();
 if(u.hostname==='n8n.saintsolution.com.br'&&u.pathname.endsWith('resolver-referencia-publica')){const body=req.postDataJSON();return route.fulfill({json:{encontrado:true,cod_colab:body.cod_colab||'0023'},headers:{'access-control-allow-origin':'*'}})}
 if(u.hostname==='www.googletagmanager.com'&&u.pathname==='/gtm.js'){gtm++;return route.fulfill({contentType:'application/javascript',body:'window.mockGtm=true;'})}
 others.push(u.hostname);return route.abort();});
 const p=await ctx.newPage();await p.goto(base+'/'+test.query,{referer:test.referer,waitUntil:'domcontentloaded'});assert.equal(gtm,0);
 await p.getByRole('button',{name:'Aceitar análise'}).click();await p.waitForFunction(()=>window.dataLayer?.some(x=>x.event==='ct_page_view'));
 const data=await p.evaluate(()=>window.dataLayer.filter(x=>x.event?.startsWith('ct_')));const event=data.find(x=>x.event==='ct_page_view');
 assert.equal(event.campaign_source,test.want);assert.equal(event.campaign_medium,'referral');assert.equal(event.acquisition_channel,'referencia');
 const encoded=JSON.stringify(data);for(const val of ['0023','52998224725','example.invalid','/privado'])assert.ok(!encoded.includes(val),val);
 const cookies=await p.evaluate(()=>document.cookie);for(const name of ['indicador_consultoque','indicador_colab','referenciador_id'])assert.match(cookies,new RegExp('(?:^|; )'+name+'=0023(?:;|$)'));
 await p.locator('[data-cta="home_hero_contratar_individual"]').click();await p.waitForURL(u=>u.pathname==='/contratar');assert.equal(new URL(p.url()).searchParams.get('ref'),'0023');
 await p.locator('#collective-form').waitFor();assert.equal(await p.evaluate(()=>!!window.dataLayer),false);
 console.log(JSON.stringify({cenario:test.name,source:event.campaign_source,medium:event.campaign_medium,ref:'0023',dados_sensiveis:false,gtm_solicitacoes:gtm}));await ctx.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
