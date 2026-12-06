const acsArt = require('./acs-art.json');
const assistenteSocialArt = require('./assistente-social-art.json');
const psicologiaSemusaArt = require('./psicologia-semusa-art');
const policiaPenalArt = require('./policia-penal-art');
const professorSemedArt = require('./professor-semed-art.json');
const cuidadorArt = require('./cuidador-social-art.json');
const secretariaArt = require('./secretaria-escolar-art.json');

function esc(value){
  return String(value||'').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]});
}

function fallbackArt(title, tag){
  const t=esc(title||'Preparatório');
  const k=esc(tag||'JR Aprova');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="960" viewBox="0 0 640 960">'+
    '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#101827"/><stop offset=".54" stop-color="#070b13"/><stop offset="1" stop-color="#2b090d"/></linearGradient><radialGradient id="r" cx=".75" cy=".18" r=".55"><stop offset="0" stop-color="#ef4444" stop-opacity=".38"/><stop offset="1" stop-color="#ef4444" stop-opacity="0"/></radialGradient></defs>'+
    '<rect width="640" height="960" fill="url(#g)"/><rect width="640" height="960" fill="url(#r)"/>'+
    '<rect x="28" y="28" width="584" height="904" rx="32" fill="none" stroke="#ef4444" stroke-width="4" stroke-opacity=".72"/>'+
    '<circle cx="320" cy="325" r="135" fill="#ef4444" fill-opacity=".10" stroke="#ef4444" stroke-opacity=".38" stroke-width="3"/>'+
    '<path d="M258 325h124M320 263v124" stroke="#fff" stroke-width="26" stroke-linecap="round" opacity=".94"/>'+
    '<text x="320" y="545" text-anchor="middle" fill="#fca5a5" font-family="Arial,Helvetica,sans-serif" font-size="23" font-weight="800">'+k+'</text>'+
    '<foreignObject x="58" y="590" width="524" height="220"><div xmlns="http://www.w3.org/1999/xhtml" style="font-family:Arial,Helvetica,sans-serif;color:white;font-size:42px;line-height:1.08;font-weight:900;text-align:center;display:flex;align-items:center;justify-content:center;height:220px;">'+t+'</div></foreignObject>'+
    '<text x="320" y="880" text-anchor="middle" fill="#fff" fill-opacity=".72" font-family="Arial,Helvetica,sans-serif" font-size="20" font-weight="700">PLATAFORMA PREMIUM</text>'+
  '</svg>';
  return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
}

// Injeta as duas artes Base64 no HTML da resposta, inclusive em iPhone/PWA.
function restoreCardImage(html, cardKey, source, title){
  const marker='data-jr-card="'+cardKey+'"';
  const pos=html.indexOf(marker);
  if(pos<0)return html;
  const close=html.indexOf('</a>',pos);
  const card=html.indexOf('<div class="especifica-card',pos);
  if(close<0||card<0||card>close)return html;
  const tagEnd=html.indexOf('>',card);
  if(tagEnd<0||tagEnd>close)return html;
  const img='<img class="jr-front-art" src="'+source+'" alt="'+title+'" width="640" height="960" loading="eager" decoding="async">';
  const inner=html.slice(tagEnd+1,close);
  const fixed=/<img\b[^>]*>/i.test(inner) ? inner.replace(/<img\b[^>]*>/i,img) : img+inner;
  return html.slice(0,tagEnd+1)+fixed+html.slice(close);
}

function applyFrontHotfix(html){
  // Auditoria de 28/10/2026: playlist removida e video tornado privado.
  // Aplicar antes da renderizacao tambem corrige as rodadas de revisao.
  html = html
    .split('https://www.youtube.com/playlist?list=PLUjDRr1N48MAq3FTVBot-GN5pPccdWRfk')
    .join('https://www.youtube.com/watch?v=1KpAGmZwJv4')
    .split('RLM IDECAN completo').join('RLM IDECAN — questões resolvidas')
    .split('VI-hK1sx1vs').join('O-e_7gIKL5c')
    .split('Aula 1 — SESAU-AL | CEBRASPE | CONSTITUIÇÃO DO ESTADO DE ALAGOAS')
    .join('Aula 1 — Constituição do Estado de Alagoas — Profª Marcimilia Santana');
  html=String(html||'')
    .replace(/<button\b[^>]*id=["']jrPwaInstallBtn["'][^>]*>[\s\S]*?<\/button>/gi,'')
    .replace(/<script\b[^>]*id=["']jr-pwa-runtime["'][^>]*>[\s\S]*?<\/script>/gi,'')
    .replace(/Agente de Saúde e Fiscal Sanitário/g,'Agente Comunitário de Saúde (ACS)')
    .replace(/alt="Agente de Saúde e Fiscal Sanitário"/g,'alt="Agente Comunitário de Saúde (ACS)"');

  html=restoreCardImage(html,'psicologia-semusa',psicologiaSemusaArt,'Psicologia • SEMUSA');
  html=restoreCardImage(html,'policia-penal-ro',policiaPenalArt,'Polícia Penal Rondônia');

  // Reuse the existing teacher card and retain the area-entry access controls.
  html=html.replace(/<a\b[^>]*class="especifica-card-link"[^>]*>[\s\S]*?<\/a>/g, function(card){
    if(!/alt="Pedagogia"|data-jr-card="pedagogia"/.test(card))return card;
    return card.replace(/href="[^"]*"/, 'href="/api/area-entry?area=pedagogia"').replace('<a ', '<a data-jr-card="pedagogia" data-jr-area="pedagogia" ').replace(/<img\b[^>]*>/, '<img src="'+professorSemedArt+'" alt="Professor SEMED — Séries Iniciais • Porto Velho" width="640" height="960" loading="lazy" decoding="async">');
  });
  html=restoreCardImage(html,'cuidadorsocial',cuidadorArt,'Cuidador Social');
  html=restoreCardImage(html,'secretariaescolar',secretariaArt,'Agente de Secretaria Escolar');

  const css=`<style id="jr-front-hotfix-v1">
    #especificas .especifica-card-link{
      display:block!important;
      min-width:0!important;
      text-decoration:none!important;
    }
    #especificas .especifica-card{
      position:relative!important;
      overflow:hidden!important;
      width:100%!important;
      height:auto!important;
      min-height:0!important;
      aspect-ratio:2/3!important;
      border-radius:20px!important;
      border:1px solid rgba(239,68,68,.30)!important;
      background:#050609!important;
      box-shadow:0 12px 30px rgba(0,0,0,.28)!important;
      transform:none!important;
      isolation:isolate!important;
    }
    #especificas .especifica-card:hover{transform:translateY(-2px)!important}
    #especificas .especifica-card>img,
    #especificas .especifica-card>.jr-front-art{
      position:absolute!important;
      inset:0!important;
      display:block!important;
      width:100%!important;
      height:100%!important;
      object-fit:cover!important;
      object-position:center!important;
      transform:none!important;
      background:#050609!important;
      border-radius:0!important;
    }
    #especificas .jr-specific-visual,
    #especificas .especifica-admin-shade,
    #especificas .especifica-admin-body,
    #especificas .jr-uniform-access-btn,
    #especificas .jr-new-card-access,
    #especificas .jr-image-card-body,
    #especificas .jr-access-btn{
      display:none!important;
    }
    #especificas .jr-front-access{
      position:absolute!important;
      z-index:8!important;
      left:12px!important;
      right:12px!important;
      bottom:12px!important;
      display:flex!important;
      align-items:center!important;
      justify-content:center!important;
      min-height:46px!important;
      padding:10px 12px!important;
      border-radius:13px!important;
      color:#fff!important;
      background:linear-gradient(135deg,#ef2f36,#bd1219)!important;
      border:1px solid rgba(255,255,255,.18)!important;
      box-shadow:0 9px 22px rgba(220,38,38,.32)!important;
      font-size:14px!important;
      line-height:1!important;
      font-weight:900!important;
      text-align:center!important;
      text-transform:none!important;
      pointer-events:none!important;
    }
    #especificas .jr-front-art-shade{
      position:absolute!important;
      inset:0!important;
      z-index:6!important;
      pointer-events:none!important;
      background:linear-gradient(180deg,transparent 66%,rgba(0,0,0,.42) 100%)!important;
    }
    @media(max-width:760px){
      #especificas .especifica-card{border-radius:16px!important}
      #especificas .jr-front-access{left:9px!important;right:9px!important;bottom:9px!important;min-height:42px!important;font-size:13px!important;border-radius:11px!important}
    }
    @media(max-width:430px){
      #especificas .especifica-card-link{min-width:0!important}
    }
    [data-jr-install-hidden="1"]{display:none!important}
  </style>`;

  const script=`<script id="jr-front-hotfix-script-v1">
  (function(){
    var realArtByCard={
      'assistente-social':'${assistenteSocialArt}',
      'acsfiscal':'${acsArt}',
      'psicologia-semusa':'${psicologiaSemusaArt}',
      'policia-penal-ro':'${policiaPenalArt}',
      'pedagogia':'${professorSemedArt}',
      'cuidadorsocial':'${cuidadorArt}',
      'secretariaescolar':'${secretariaArt}'
    };
    var titlesByCard={
      'quimica-seduc-pa':'Professor de Química',
      'prf-administrativo':'Agente Administrativo PRF',
      'agente-endemias':'Agente de Endemias',
      'sefin-ro':'SEFIN/RO',
      'psicologia-semusa':'Psicologia • SEMUSA',
      'administrativo':'Área Administrativa',
      'assistente-social':'Assistente Social',
      'motorista':'Motorista',
      'servicosgerais':'Serviços Gerais',
      'terapiaocupacional':'Terapia Ocupacional',
      'pediatria':'Médico Pediatra',
      'pedagogia':'Professor SEMED — Séries Iniciais',
      'cuidadorsocial':'Cuidador Social',
      'secretariaescolar':'Agente de Secretaria Escolar'
    };
    var titlesByArea={
      radiologia:'Técnico em Radiologia',
      enfermagem:'Enfermagem',
      tecnico:'Técnico em Enfermagem',
      fisioterapia:'Fisioterapia',
      farmaceutico:'Farmácia',
      laboratorio:'Técnico de Laboratório',
      nutricao:'Nutrição',
      biomedicina:'Biomedicina',
      odontologia:'Odontologia',
      psicologia:'Psicologia',
      acsfiscal:'Agente Comunitário de Saúde (ACS)',
      endemias:'Agente de Endemias',
      administrativo:'Área Administrativa',
      motorista:'Motorista',
      servicosgerais:'Serviços Gerais',
      clinico:'Médico Clínico Geral',
      terapiaocupacional:'Terapia Ocupacional',
      pediatria:'Médico Pediatra'
    };
    function svgArt(title,tag){
      var safe=String(title||'Preparatório').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]});
      var safeTag=String(tag||'JR Aprova').replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]});
      var svg='<svg xmlns="http://www.w3.org/2000/svg" width="640" height="960" viewBox="0 0 640 960">'+
      '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#101827"/><stop offset=".54" stop-color="#070b13"/><stop offset="1" stop-color="#2b090d"/></linearGradient></defs>'+
      '<rect width="640" height="960" fill="url(#g)"/><rect x="28" y="28" width="584" height="904" rx="32" fill="none" stroke="#ef4444" stroke-width="4" stroke-opacity=".72"/>'+
      '<circle cx="320" cy="325" r="135" fill="#ef4444" fill-opacity=".10" stroke="#ef4444" stroke-opacity=".38" stroke-width="3"/>'+
      '<path d="M258 325h124M320 263v124" stroke="#fff" stroke-width="26" stroke-linecap="round"/>'+
      '<text x="320" y="545" text-anchor="middle" fill="#fca5a5" font-family="Arial,Helvetica,sans-serif" font-size="23" font-weight="800">'+safeTag+'</text>'+
      '<foreignObject x="58" y="590" width="524" height="220"><div xmlns="http://www.w3.org/1999/xhtml" style="font-family:Arial,Helvetica,sans-serif;color:white;font-size:42px;line-height:1.08;font-weight:900;text-align:center;display:flex;align-items:center;justify-content:center;height:220px;">'+safe+'</div></foreignObject>'+
      '<text x="320" y="880" text-anchor="middle" fill="#fff" fill-opacity=".72" font-family="Arial,Helvetica,sans-serif" font-size="20" font-weight="700">PLATAFORMA PREMIUM</text></svg>';
      return 'data:image/svg+xml;charset=UTF-8,'+encodeURIComponent(svg);
    }
    function infer(link,card){
      var cardKey=String(link.getAttribute('data-jr-card')||'').trim();
      var area=String(link.getAttribute('data-jr-area')||'').trim();
      if(!area){
        var href=String(link.getAttribute('href')||'');
        var m=href.match(/[?&]area=([^&#]+)/);if(m)area=decodeURIComponent(m[1]);
      }
      var img=card.querySelector('img');
      var alt=img?String(img.alt||'').replace(/^SEMUSA e SESAU\s*[—-]\s*/i,'').replace(/^SESAU e SEMUSA\s*[—-]\s*/i,'').trim():'';
      var aria=String(link.getAttribute('aria-label')||'').replace(/^Acessar\s+/i,'').replace(/\s+(SEMUSA|SESAU).*$/i,'').trim();
      var h3=card.querySelector('h3');
      var h=h3?String(h3.textContent||'').trim():'';
      return {title:titlesByCard[cardKey]||titlesByArea[area]||h||alt||aria||'Preparatório',area:area,cardKey:cardKey};
    }
    function ensureAdminCard(){
      var candidates=Array.from(document.querySelectorAll('#especificas a.especifica-card-link')).filter(function(link){
        return link.getAttribute('data-jr-card')==='administrativo'||
          link.getAttribute('data-jr-area')==='administrativo'||
          link.getAttribute('data-card-area')==='administrativo'||
          /[?&]area=administrativo(?:[&#]|$)/.test(String(link.getAttribute('href')||''));
      });
      var preferred=candidates.find(function(link){return link.getAttribute('data-jr-card')==='administrativo'})||
        candidates.find(function(link){return /[?&]area=administrativo(?:[&#]|$)/.test(String(link.getAttribute('href')||''))})||
        candidates[0];
      if(preferred){
        var targetCard=preferred.querySelector('.especifica-card');
        var targetImg=targetCard&&targetCard.querySelector(':scope > img');
        var sourceImg=null;
        candidates.some(function(link){
          if(link===preferred)return false;
          var found=link.querySelector('.especifica-card > img');
          if(found&&String(found.src||'').indexOf('data:image/jpeg;base64,')===0){sourceImg=found;return true}
          return false;
        });
        if(sourceImg&&targetCard&&(!targetImg||String(targetImg.src||'').indexOf('image/svg+xml')>=0)){
          if(!targetImg){targetImg=document.createElement('img');targetImg.className='jr-front-art';targetCard.insertBefore(targetImg,targetCard.firstChild)}
          targetImg.src=sourceImg.src;targetImg.alt='Área Administrativa';targetImg.loading='lazy';targetImg.decoding='async';
        }
        preferred.setAttribute('data-jr-area','administrativo');
        preferred.setAttribute('data-jr-card','administrativo');
        preferred.setAttribute('aria-label','Acessar Área Administrativa');
        preferred.setAttribute('href','/api/area-entry?area=administrativo');
        preferred.setAttribute('target','_blank');
        preferred.setAttribute('rel','noopener');
        candidates.forEach(function(link){if(link!==preferred)link.remove()});
        return preferred;
      }
      var grid=document.querySelector('#especificas .especificas-grid');
      if(!grid)return null;
      var link=document.createElement('a');
      link.className='especifica-card-link';
      link.setAttribute('data-jr-card','administrativo');
      link.setAttribute('data-jr-area','administrativo');
      link.href='/api/area-entry?area=administrativo';
      link.target='_blank';
      link.rel='noopener';
      link.setAttribute('aria-label','Acessar Área Administrativa');
      var card=document.createElement('div');
      card.className='especifica-card jr-administrativo-recovered';
      link.appendChild(card);
      grid.appendChild(link);
      return link;
    }
    function ensureCard(link){
      var card=link.querySelector('.especifica-card');if(!card)return;
      var meta=infer(link,card);
      var img=card.querySelector(':scope > img');
      if(img&&(meta.cardKey==='psicologia-semusa'||meta.cardKey==='policia-penal-ro')){img.loading='eager';img.decoding='sync';}
      function useFallback(force){
        if(force||!img){
          if(!img){img=document.createElement('img');img.className='jr-front-art';card.insertBefore(img,card.firstChild);}
          img.src=svgArt(meta.title,meta.area==='acsfiscal'?'SEMUSA Porto Velho • ACS':'JR Aprova');
          img.alt=meta.title;
          img.loading='lazy';img.decoding='async';img.dataset.jrFallback='1';
        }
      }
      var realArt=realArtByCard[meta.cardKey]||(meta.area==='acsfiscal'?realArtByCard.acsfiscal:'');
      if(realArt){
        if(!img){img=document.createElement('img');img.className='jr-front-art';card.insertBefore(img,card.firstChild);}
        img.src=realArt;img.alt=meta.title;img.loading='lazy';img.decoding='async';img.dataset.jrRealArt='1';
      }
      else if(!img)useFallback(true);
      else {
        img.addEventListener('error',function(){useFallback(true)},{once:true});
        if(img.complete&&img.naturalWidth===0 && meta.cardKey!=='psicologia-semusa' && meta.cardKey!=='policia-penal-ro')useFallback(true);
        if(!img.alt)img.alt=meta.title;
      }
      card.querySelectorAll('.jr-front-access,.jr-front-art-shade').forEach(function(n){n.remove()});
      var shade=document.createElement('span');shade.className='jr-front-art-shade';shade.setAttribute('aria-hidden','true');card.appendChild(shade);
      var btn=document.createElement('span');btn.className='jr-front-access';btn.textContent='Acessar';card.appendChild(btn);
      link.setAttribute('aria-label','Acessar '+meta.title);
    }
    function run(){
      ensureAdminCard();
      document.querySelectorAll('#especificas a.especifica-card-link').forEach(ensureCard);
    }
    if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
    setTimeout(run,300);setTimeout(run,1200);
    window.addEventListener('pageshow',run);
  })();
  <\/script>`;

  if(!html.includes('id="jr-front-hotfix-v1"')) html=html.replace('</head>',css+'</head>');
  if(!html.includes('id="jr-front-hotfix-script-v1"')) html=html.replace('</body>',script+'</body>');
  const mediciBlock = `<section id="presidente-medici" class="container" aria-labelledby="medici-title">
    <div class="section-head">
      <small>Preparação geral pré-edital</small>
      <h2 id="medici-title">Prefeitura de Presidente Médici · RO</h2>
      <p>Comece por Português e Raciocínio Lógico. Informática e conhecimentos de Rondônia complementam o estudo enquanto aguardamos o conteúdo oficial.</p>
    </div>
    <div id="medici-materias"></div>
    <div id="medici-video" hidden>
      <h3 id="medici-aula"></h3>
      <div class="video-frame"><iframe id="medici-player" title="Videoaula" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>
      <a class="btn btn-outline btn-small" id="medici-youtube" target="_blank" rel="noopener">Abrir no YouTube</a>
    </div>
    <p><a class="btn btn-outline btn-small" href="/portugues-mapa-mental.pdf" target="_blank" rel="noopener">Mapa mental de Português</a>
    <a class="btn btn-outline btn-small" href="/raciocinio-logico-simulados.pdf" target="_blank" rel="noopener">Simulado de Raciocínio Lógico</a></p>
  </section>`;
  html = html.replace('<section id="disciplinas">', mediciBlock + '<section id="disciplinas">');
  function renderMediciLessons() {
    const list = document.getElementById('medici-materias');
    for (const [id, title] of [['portugues','Português'], ['rlm','Raciocínio Lógico'], ['informatica','Informática'], ['rondonia','História e Geografia de Rondônia']]) {
      const group = document.createElement('details');
      const heading = document.createElement('summary');
      heading.textContent = title;
      group.open = id === 'portugues';
      group.append(heading);
      const seen = new Set();
      for (const lesson of data.find(subject => subject.id === id).lessons) {
        const embed = getEmbedSrc(lesson.url);
        if (seen.has(embed)) continue;
        seen.add(embed);
        const button = document.createElement('button');
        button.className = 'material-link';
        button.type = 'button';
        button.textContent = lesson.title;
        button.onclick = () => {
          const panel = document.getElementById('medici-video');
          const player = document.getElementById('medici-player');
          player.title = title + ' · ' + lesson.title;
          document.getElementById('medici-aula').textContent = player.title;
          document.getElementById('medici-youtube').href = lesson.url;
          player.src = embed + '&autoplay=1';
          panel.hidden = false;
          panel.scrollIntoView({block:'center'});
        };
        group.append(button);
      }
      list.append(group);
    }
  }
  html = html.replace('jrModulesRendered = true;', '(' + renderMediciLessons.toString() + ')(); jrModulesRendered = true;');
  html = html.replace('</head>', '<style>#presidente-medici details{padding:12px 0;border-bottom:1px solid var(--line)}#presidente-medici summary{cursor:pointer;font-size:1.1rem;font-weight:700;padding:8px 0}#medici-materias button{width:100%;text-align:left;margin-top:6px;color:inherit}#medici-video,#presidente-medici>p{margin:16px 0}</style></head>');
  return html;
}

module.exports={applyFrontHotfix,fallbackArt};
