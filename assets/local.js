(function(){
  var d=document, reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.documentElement.classList.add('js');

  /* entrada suave dos blocos */
  var els=d.querySelectorAll('.reveal');
  if('IntersectionObserver' in window && !reduce){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px'});
    els.forEach(function(el){io.observe(el);});
  } else els.forEach(function(el){el.classList.add('in');});

  /* conversa do robô aparecendo mensagem por mensagem */
  d.querySelectorAll('.phone').forEach(function(ph){
    var msgs=ph.querySelectorAll('.msg'), typing=ph.querySelector('.typing');
    if(reduce){msgs.forEach(function(m){m.classList.add('on');});return;}
    var i=0;
    function next(){
      if(i>=msgs.length){setTimeout(function(){msgs.forEach(function(m){m.classList.remove('on');});i=0;setTimeout(next,600);},4200);return;}
      var m=msgs[i], bot=m.classList.contains('b');
      if(bot){typing.classList.add('on');ph.querySelector('.ph-body').appendChild(typing);}
      setTimeout(function(){typing.classList.remove('on');m.classList.add('on');i++;setTimeout(next,bot?1500:1000);},bot?1100:500);
    }
    setTimeout(next,500);
  });

  /* máscara simples de telefone */
  d.querySelectorAll('input[type=tel]').forEach(function(i){
    i.addEventListener('input',function(){
      var v=i.value.replace(/\D/g,'').slice(0,11);
      i.value=v.length>6?'('+v.slice(0,2)+') '+v.slice(2,v.length-4)+'-'+v.slice(-4):v.length>2?'('+v.slice(0,2)+') '+v.slice(2):v;
    });
  });

  /* formulários */
  var WA='5535992012430';
  d.querySelectorAll('form.qf').forEach(function(f){
    var err=f.querySelector('.err');
    f.addEventListener('input',function(e){e.target.classList.remove('invalid');});
    f.addEventListener('submit',function(e){
      e.preventDefault();
      var bad=[];
      f.querySelectorAll('[required]').forEach(function(i){
        var ok=i.value.trim() && (i.type!=='tel' || i.value.replace(/\D/g,'').length>=10);
        if(!ok){i.classList.add('invalid');bad.push(i);}
      });
      if(bad.length){err.textContent='Faltam alguns campos (marcados em vermelho).';bad[0].focus();return;}
      var v=function(n){var i=f.querySelector('[name="'+n+'"]:checked')||f.querySelector('[name="'+n+'"]:not([type=radio])');return i?i.value.trim():'';};
      if(f.dataset.tipo==='briefing'){
        var q=new URLSearchParams();
        ['empresa','responsavel','contato','segmento','cidade'].forEach(function(n){if(v(n))q.set(n,v(n));});
        q.set('origem',f.dataset.origem||location.pathname);
        location.href='/briefing-automacao/?'+q.toString()+'#f';
        return;
      }
      var leg=f.querySelectorAll('legend'), L=function(t,x){return x?'• '+t+': '+x+'\n':'';};
      var t='*ORÇAMENTO: '+f.dataset.servico.toUpperCase()+'*\n_Enviado pelo site da Impulso Digital ('+(f.dataset.origem||location.pathname)+')_\n\n'+
        L('Nome',v('responsavel'))+L('Empresa',v('empresa'))+L('WhatsApp',v('contato'))+L('Cidade',v('cidade'))+L('Ramo',v('segmento'))+
        L(leg[0].textContent,v('q1'))+L(leg[1].textContent,v('q2'))+L('Observações',v('obs'));
      err.textContent='Abrindo o WhatsApp… é só enviar a mensagem.';
      var go=function(){location.href='https://wa.me/'+WA+'?text='+encodeURIComponent(t);};
      if(window.impConv)impConv(go);else go();
    });
  });
})();
