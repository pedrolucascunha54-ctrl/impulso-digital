/* Quiz de orçamento: cada página define window.QUIZ = { servico, titulo, perguntas:[{id, q, op:[...]}] } */
(function () {
  var WA = '5535992012430';
  var C = window.QUIZ;
  var NEG = { id: 'negocio', q: 'Qual é o seu tipo de negócio?', op: ['Loja ou comércio', 'Saúde ou clínica', 'Beleza ou estética', 'Restaurante ou comida', 'Prestação de serviço', 'Outro'] };
  var FIM = { id: 'contato', q: 'Pra eu te mandar o valor certinho:', form: true };
  var passos = [NEG].concat(C.perguntas, [FIM]);
  var resp = {}, i = 0;

  var el = document.createElement('div');
  el.className = 'quiz';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.innerHTML = '<div class="qtop"><button class="qback" aria-label="Voltar"><svg width="26" height="26" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="qbar"><i></i></div><button class="qx" aria-label="Fechar"><svg width="26" height="26" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button></div><div class="qbody"></div>';
  document.body.appendChild(el);
  var body = el.querySelector('.qbody'), bar = el.querySelector('.qbar i'), back = el.querySelector('.qback');

  function track(ev, extra) { try { if (window.fbq) fbq('track', ev, extra || {}); } catch (e) {} }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function abrir() { el.classList.add('on'); document.body.style.overflow = 'hidden'; if (i === 0) track('ViewContent', { content_name: 'quiz ' + C.servico }); render(); }
  function fechar() { el.classList.remove('on'); document.body.style.overflow = ''; }

  function render() {
    back.disabled = i === 0;
    bar.style.width = Math.round((i / passos.length) * 100) + '%';
    if (i >= passos.length) return final();
    var p = passos[i], h = '<div class="qstep"><div class="qn">Pergunta ' + (i + 1) + ' de ' + passos.length + '</div><h3>' + esc(p.q) + '</h3>';
    if (p.form) {
      h += '<input class="qin" id="qnome" placeholder="Seu nome" autocomplete="given-name" value="' + esc(resp.nome || '') + '">' +
           '<input class="qin" id="qemp" placeholder="Nome da empresa (se tiver)" autocomplete="organization" value="' + esc(resp.empresa || '') + '">' +
           '<input class="qin" id="qcid" placeholder="Sua cidade" autocomplete="address-level2" value="' + esc(resp.cidade || '') + '">' +
           '<button class="btn qnext" id="qgo" disabled>Ver meu resumo</button>';
    } else {
      p.op.forEach(function (o) { h += '<button class="qopt' + (resp[p.id] === o ? ' sel' : '') + '">' + esc(o) + '</button>'; });
      if (p.id === 'negocio') h += '<input class="qin" id="qoutro" placeholder="Qual? (ex.: pet shop, academia)" style="display:' + (resp.negocio === 'Outro' ? 'block' : 'none') + '" value="' + esc(resp.negocioOutro || '') + '"><button class="btn qnext" id="qok" style="display:' + (resp.negocio === 'Outro' ? 'flex' : 'none') + '">Continuar</button>';
    }
    body.innerHTML = h + '</div>';
    body.scrollTop = 0;
    if (p.form) {
      var n = document.getElementById('qnome'), go = document.getElementById('qgo');
      var chk = function () { go.disabled = n.value.trim().length < 2; };
      n.addEventListener('input', chk); chk(); n.focus();
      go.onclick = function () {
        resp.nome = n.value.trim(); resp.empresa = document.getElementById('qemp').value.trim(); resp.cidade = document.getElementById('qcid').value.trim();
        i++; render();
      };
      return;
    }
    body.querySelectorAll('.qopt').forEach(function (b) {
      b.onclick = function () {
        resp[p.id] = b.textContent;
        body.querySelectorAll('.qopt').forEach(function (x) { x.classList.toggle('sel', x === b); });
        if (p.id === 'negocio' && b.textContent === 'Outro') {
          var o = document.getElementById('qoutro'); o.style.display = 'block'; document.getElementById('qok').style.display = 'flex'; o.focus(); return;
        }
        setTimeout(function () { i++; render(); }, 220);
      };
    });
    var ok = document.getElementById('qok');
    if (ok) ok.onclick = function () { resp.negocioOutro = document.getElementById('qoutro').value.trim(); i++; render(); };
  }

  function texto() {
    var neg = resp.negocio === 'Outro' && resp.negocioOutro ? resp.negocioOutro : resp.negocio;
    var l = ['Oi, Pedro! Vim pelo anúncio de ' + C.titulo + ' e quero um orçamento.', '', 'Nome: ' + resp.nome];
    if (resp.empresa) l.push('Empresa: ' + resp.empresa);
    if (resp.cidade) l.push('Cidade: ' + resp.cidade);
    l.push('Negócio: ' + neg);
    C.perguntas.forEach(function (p) { if (resp[p.id]) l.push((p.rot || p.q) + ': ' + resp[p.id]); });
    return l.join('\n');
  }

  function final() {
    bar.style.width = '100%';
    var t = texto();
    body.innerHTML = '<div class="qstep qend"><div class="ok"><svg width="54" height="54" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></div><h3>Pronto, ' + esc(resp.nome.split(' ')[0]) + '!</h3><p style="color:var(--dim);margin:-10px 0 22px">Toca no botão e me manda isso no WhatsApp. Eu te respondo com o valor.</p><div class="qsum">' + esc(t) + '</div><a class="btn wa qnext" id="qwa" href="https://wa.me/' + WA + '?text=' + encodeURIComponent(t) + '" target="_blank" rel="noopener"><svg width="26" height="26" viewBox="0 0 24 24"><path d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5z" fill="#fff"/></svg>Mandar no WhatsApp</a></div>';
    document.getElementById('qwa').addEventListener('click', function () { track('Lead', { content_name: C.servico }); track('Contact'); });
  }

  back.onclick = function () { if (i > 0) { i--; render(); } };
  el.querySelector('.qx').onclick = fechar;
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') fechar(); });
  document.querySelectorAll('[data-quiz]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); abrir(); }); });
  var st = document.querySelector('.sticky');
  if (st) { var tog = function () { st.style.display = window.innerWidth <= 760 && window.scrollY > window.innerHeight * .8 ? 'block' : 'none'; }; addEventListener('scroll', tog, { passive: true }); addEventListener('resize', tog); tog(); }
})();
