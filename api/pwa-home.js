const {sessionFromRequest,createToken,setSessionCookie}=require('./_auth');
const {HEALTH_AREAS,hasEntitlement}=require('./_entitlement');
const MAX_AGE=30*24*60*60;
const PRODUCTS=new Set(['sesau-ro-completo','semusa-pvh-2026']);
const NAMES={radiologia:'Radiologia',enfermagem:'Enfermagem',tecnico:'Técnico em Enfermagem',fisioterapia:'Fisioterapia',farmaceutico:'Farmácia',laboratorio:'Técnico de Laboratório',nutricao:'Nutrição',biomedicina:'Biomedicina',odontologia:'Odontologia',psicologia:'Psicologia',acsfiscal:'Agente de Saúde / Fiscal Sanitário',endemias:'Agente de Endemias',administrativo:'Administrativo',prf:'PRF — Administrativo',penal:'Polícia Penal',motorista:'Motorista',servicosgerais:'Serviços Gerais',clinico:'Clínico Geral',pediatria:'Médico Pediatra',terapiaocupacional:'Terapia Ocupacional',cuidadorsocial:'Cuidador Social',secretariaescolar:'Agente de Secretaria Escolar'};
const VARIANTS={assistentesocial:'Assistente Social',agentesaude:'Agente Comunitário de Saúde',fiscalsanitario:'Fiscal Sanitário'};
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function page(body){
 const css='*{box-sizing:border-box}body{margin:0;background:#071923;color:#eef8ff;font:16px/1.6 system-ui,-apple-system,sans-serif}main{width:min(94%,760px);margin:0 auto;padding:35px 0 65px}.brand{color:#58d5ad;font-weight:900;letter-spacing:.09em}h1{font-size:clamp(27px,5vw,39px);line-height:1.2;margin:20px 0}h2{font-size:22px;line-height:1.3;margin:7px 0 16px}p{color:#c0d4df}.card{margin:18px 0;padding:22px;border:1px solid #315466;border-radius:17px;background:#112d3b}.actions{display:grid;grid-template-columns:1fr 1fr;gap:10px}.btn{display:block;padding:14px 15px;border-radius:11px;border:0;background:#58d5ad;color:#071923;font:800 15px/1.4 system-ui;text-align:center;text-decoration:none;cursor:pointer}.btn.alt{background:#1a4251;border:1px solid #56808f;color:#e6f8ff}.small{font-size:14px}.how{margin-top:16px;padding-top:14px;border-top:1px solid #355369}a:focus-visible,button:focus-visible{outline:3px solid #fff;outline-offset:3px}@media(max-width:570px){.actions{grid-template-columns:1fr}}';
 const js="<script>(function(){var button=document.getElementById('jr-install-btn'),how=document.getElementById('jr-install-how'),prompt=null;if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(function(){});var standalone=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;if(standalone&&button)button.hidden=true;window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();prompt=e;});window.addEventListener('appinstalled',function(){prompt=null;if(button)button.hidden=true;});if(button)button.addEventListener('click',async function(){if(prompt){var p=prompt;prompt=null;try{await p.prompt();}catch(e){}return;}if(how){how.hidden=false;how.scrollIntoView({behavior:'smooth',block:'nearest'});}});})();</script>";
 return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#071923"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="JR A Prova"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><title>Meu Aplicativo • JR A Prova</title><style>'+css+'</style></head><body><main>'+body+'</main>'+js+'</body></html>';
}
function recovery(res){
 res.statusCode=302;
 res.setHeader('Location','/');
 return res.end();
}
module.exports=async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store, max-age=0');
 res.setHeader('Pragma','no-cache');res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Type','text/html; charset=utf-8');
 if(req.method!=='GET'){res.setHeader('Allow','GET');return res.status(405).end('Método não permitido.');}
 let session;try{session=sessionFromRequest(req);}catch{return recovery(res);}
 const area=String(session?.purchasedArea||'').trim().toLowerCase(),product=String(session?.purchasedProduct||''),variant=String(session?.purchasedVariant||'');
 const email=String(session?.email||'').trim().toLowerCase();
 if(session?.accessMode!=='payment'||!HEALTH_AREAS.has(area)||!PRODUCTS.has(product)||!/^\S+@\S+\.\S+$/.test(email))return recovery(res);
 try{
   if(!(await hasEntitlement(email,area,req,product)))return res.status(403).end(page('<div class="brand">JR A PROVA</div><h1>Pagamento não confirmado</h1><p>Não encontramos uma compra aprovada para este cargo. Verifique seu pagamento e recupere o acesso na landing page.</p><a class="btn" href="/api/pwa-home">Tentar novamente</a>'));
   // Renova por até 30 dias apenas depois de verificar novamente o direito no servidor.
   setSessionCookie(res,createToken(email,MAX_AGE,area,product,variant,'payment'),MAX_AGE);
   const name=VARIANTS[variant]||NAMES[area]||area;
   const url='/api/area-entry?area='+encodeURIComponent(area)+(variant?'&variant='+encodeURIComponent(variant):'');
   const html='<div class="brand">JR A PROVA • MEU APLICATIVO</div><h1>Meu preparatório</h1><p>Este aplicativo mostra somente o cargo vinculado à sua compra. A validação é feita no servidor; não armazenamos senhas nem comprovantes no celular.</p><div class="card"><small style="color:#72dbab;font-weight:900">MINHA ÁREA</small><h2>'+escapeHtml(name)+'</h2><p class="small">'+(product==='semusa-pvh-2026'?'SEMUSA Porto Velho':'SESAU Rondônia')+'</p><div class="actions"><a class="btn" href="'+escapeHtml(url)+'">Abrir meu cargo</a><a class="btn alt" href="/#disciplinas">Matérias gerais</a></div></div><div class="card"><h2>Instalar aplicativo</h2><p>Tenha o ícone JR A Prova na tela inicial do seu celular e volte diretamente ao seu preparatório.</p><button type="button" class="btn" id="jr-install-btn">Instalar aplicativo JR A Prova</button><div class="how" id="jr-install-how" hidden><p><strong>iPhone:</strong> abra esta página no Safari, toque em Compartilhar, depois <strong>Adicionar à Tela de Início</strong> e confirme.</p><p><strong>Android:</strong> no Chrome, abra o menu ⋮ e toque em Instalar aplicativo ou Adicionar à tela inicial.</p><p class="small">Se o acesso expirar, será necessário recuperar o pagamento. O aplicativo não libera outras áreas automaticamente.</p></div></div>';
   return res.status(200).end(page(html));
 }catch(err){console.error('PWA acesso:',err?.message||err);return res.status(503).end(page('<h1>Não foi possível verificar seu acesso</h1><p>Seu pagamento e sua área continuam salvos no servidor. Tente novamente.</p><a class="btn" href="/api/pwa-home">Tentar novamente</a>'));}
};