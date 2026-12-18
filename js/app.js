(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = Cons.esc, rs = Cons.rs, app = $("#app");
  var S = { tab: "agenda", cid: null, pid: null, form: null, toastT: null };

  function k(v) { return "R$ " + v.toLocaleString("pt-BR", { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); }
  function toast(m) { var t = $("#toast"); t.textContent = m; t.hidden = false; clearTimeout(S.toastT); S.toastT = setTimeout(function () { t.hidden = true; }, 3500); }
  function marca(tab) { $$("#abas button").forEach(function (b) { if (b.dataset.tab === tab) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); }); }
  function ir(tab) { S.tab = tab; S.cid = S.pid = S.form = null; marca(tab); pinta(); window.scrollTo(0, 0); }
  function topo() { window.scrollTo(0, 0); }
  function pinta() {
    $("#negocio").textContent = Cons.D().cfg.nome || "";
    if (S.form) return S.form.t === "con" ? telaFormCon() : telaFormPac(S.form.id);
    if (S.cid) return telaConsulta(Cons.con(S.cid));
    if (S.pid) return telaPaciente(Cons.pac(S.pid));
    ({ agenda: telaAgenda, pacientes: telaPacientes, ajustes: telaAjustes })[S.tab]();
  }
  function tagSt(c) {
    if (c.st === "feita") return c.valor > 0 ? (c.pago ? '<span class="tag ok">Pago</span>' : '<span class="tag amb">A receber</span>') : '<span class="tag ok">Atendida</span>';
    if (c.st === "faltou") return '<span class="tag red">Faltou</span>';
    if (c.st === "cancelada") return '<span class="tag">Cancelada</span>';
    if (c.data < Cons.hoje()) return '<span class="tag red">Marcar</span>';
    return "";
  }
  function linhaCon(c, quando) {
    var p = Cons.pac(c.pac); if (!p) return "";
    var cls = c.st === "feita" ? " ok" : c.st === "faltou" || c.st === "cancelada" ? " nao" : "";
    var bt = c.st === "agendada" && c.data <= Cons.hoje() ? '<button type="button" class="mini" data-feita="' + c.id + '" aria-label="Marcar consulta de ' + esc(p.nome) + ' como atendida">Atendida</button>' : "";
    return '<div class="row"><button type="button" class="item" data-con="' + c.id + '"><span class="hora' + cls + '">' + c.hora + '</span><span class="tx"><b>' + esc(p.nome) + '</b><small>' + (quando ? Cons.dataCurta(c.data) + " · " : "") + c.dur + " min" + (c.valor > 0 ? " · " + k(c.valor) : "") + '</small></span>' + (bt ? "" : tagSt(c)) + '</button>' + bt + '</div>';
  }

  /* ---------- Agenda ---------- */
  function telaAgenda() {
    var r = Cons.resumo(), h = Cons.deHoje(), pe = Cons.pendentes(), pr = Cons.proximas(6), vazio = !Cons.D().pacs.length;
    app.innerHTML = '<section class="cards"><div class="num"><b>' + r.feitas + "/" + r.hoje + '</b><span>consultas de hoje</span></div><div class="num ' + (r.aReceber ? "bad" : "") + '"><b>' + k(r.aReceber) + '</b><span>a receber</span></div><div class="num"><b>' + r.mes + '</b><span>atendidas no mês</span></div></section>' +
      '<div class="topo2"><h1>Agenda</h1><button type="button" class="btn primary" data-novacon>Nova consulta</button></div>' +
      (pe.length ? '<h2 class="sec bad">Consultas para marcar</h2>' + pe.map(function (c) { return linhaCon(c, true); }).join("") : "") +
      (h.length ? '<h2 class="sec">Hoje</h2>' + h.map(function (c) { return linhaCon(c); }).join("") : (vazio ? "" : '<h2 class="sec">Hoje</h2><div class="vazio"><p>Nenhuma consulta hoje.</p></div>')) +
      (pr.length ? '<h2 class="sec">Próximas</h2>' + pr.map(function (c) { return linhaCon(c, true); }).join("") : "") +
      (vazio ? '<div class="vazio"><b>Comece cadastrando um paciente</b><p>Depois é só agendar as consultas, ou veja o app com exemplos.</p><div class="bt" style="justify-content:center"><button type="button" class="btn primary" data-novopac>Novo paciente</button><button type="button" class="btn" data-demo>Ver com exemplos</button></div></div>' : "");
  }

  /* ---------- Consulta ---------- */
  function telaConsulta(c) {
    if (!c) { S.cid = null; return pinta(); }
    var p = Cons.pac(c.pac), lk = Cons.linkLembrete(c), ac = "";
    if (c.st === "agendada") ac = '<button type="button" class="btn primary" data-st="feita">Consulta atendida</button><button type="button" class="btn" data-st="faltou">Paciente faltou</button>' + (lk ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(lk) + '">Enviar lembrete no WhatsApp</a>' : "");
    else if (c.st === "feita") ac = (c.valor > 0 ? '<button type="button" class="btn ' + (c.pago ? "" : "primary") + '" data-pago="' + (c.pago ? 0 : 1) + '">' + (c.pago ? "Pago (desfazer)" : "Marcar como pago") + '</button>' : "") + '<button type="button" class="btn leve" data-st="agendada">Voltar para agendada</button>';
    else ac = '<button type="button" class="btn" data-st="agendada">Voltar para agendada</button>';
    app.innerHTML = '<div class="bar"><button type="button" class="btn" data-voltar>← Voltar</button></div>' +
      '<section class="bloco cab"><div class="topo2"><h1>' + esc(p.nome) + '</h1>' + tagSt(c) + '</div><p>' + Cons.dataCurta(c.data) + ' · ' + c.hora + ' às ' + Cons.fim(c) + ' (' + c.dur + ' min)</p><p>' + (c.valor > 0 ? "Valor: " + rs(c.valor) : "Sem valor definido") + '</p><button type="button" class="btn leve" style="margin-top:10px" data-pac="' + p.id + '">Ver paciente</button></section>' +
      '<div class="acoes">' + ac + '</div>' +
      (c.st !== "cancelada" ? '<section class="bloco"><h2>Anotações da consulta</h2><form id="fNota" autocomplete="off"><label>Escreva o que for importante<textarea id="n-t" rows="4" maxlength="2000" placeholder="Queixa, conduta, combinados…">' + esc(c.nota) + '</textarea></label><button class="btn block" type="submit">Salvar anotação</button></form></section>' : '') +
      (c.st === "feita" || c.st === "agendada" ? '<section class="bloco"><h2>Marcar retorno</h2><div class="ret"><button type="button" class="btn" data-ret="7">+ 7 dias</button><button type="button" class="btn" data-ret="15">+ 15 dias</button><button type="button" class="btn" data-ret="30">+ 30 dias</button></div><p class="erro" id="erroR" role="alert"></p></section>' : '') +
      '<section class="bloco"><h2>Remarcar</h2><form id="fMov" autocomplete="off"><div class="dupla"><label>Nova data<input id="m-d" type="date" value="' + c.data + '"></label><label>Horário<input id="m-h" type="time" value="' + c.hora + '"></label></div><label>Valor desta consulta (R$)<input id="m-v" inputmode="decimal" value="' + (c.valor ? String(c.valor).replace(".", ",") : "") + '"></label><p class="erro" id="erro" role="alert"></p><button class="btn block" type="submit">Salvar</button></form></section>' +
      '<div class="acoes">' + (c.st !== "cancelada" ? '<button type="button" class="btn perigo" data-st="cancelada">Cancelar consulta</button>' : '') + '<button type="button" class="btn leve perigo" data-delcon>Excluir registro</button></div>';
  }

  /* ---------- Pacientes ---------- */
  function telaPacientes() {
    var l = Cons.D().pacs.slice().sort(function (a, b) { return a.nome.localeCompare(b.nome, "pt-BR"); });
    app.innerHTML = '<div class="topo2"><h1>Pacientes</h1><button type="button" class="btn primary" data-novopac>Novo paciente</button></div>' +
      (l.length ? l.map(function (p) { var v = Cons.deve(p.id); return '<button type="button" class="item" data-pac="' + p.id + '"><span class="tx"><b>' + esc(p.nome) + '</b><small>' + (Cons.ultima(p.id) ? "Última consulta " + Cons.dataCurta(Cons.ultima(p.id)) : "Sem consultas ainda") + '</small></span>' + (v > 0 ? '<span class="tag amb">Deve ' + k(v) + '</span>' : '') + '</button>'; }).join("") : '<div class="vazio"><b>Nenhum paciente cadastrado</b><p>Cadastre o primeiro paciente para agendar consultas.</p><button type="button" class="btn primary" data-novopac>Novo paciente</button></div>');
  }
  function telaPaciente(p) {
    if (!p) { S.pid = null; return pinta(); }
    var v = Cons.deve(p.id), hist = Cons.doPac(p.id).slice(0, 10), kc = Cons.linkCobranca(p), ida = Cons.idade(p);
    app.innerHTML = '<div class="bar"><button type="button" class="btn" data-voltar>← Pacientes</button></div>' +
      '<section class="bloco cab"><div class="topo2"><h1>' + esc(p.nome) + '</h1><button type="button" class="btn leve" data-edpac>Editar</button></div>' + (ida != null ? '<p>' + ida + ' anos</p>' : '') + (p.tel ? '<p>' + esc(Cons.maskFone(p.tel)) + '</p>' : '') + (p.valor ? '<p>Consulta: ' + rs(p.valor) + '</p>' : '') + (p.obs ? '<p>' + esc(p.obs) + '</p>' : '') + (v > 0 ? '<p class="sal">A receber: ' + rs(v) + '</p>' : '') + '</section>' +
      '<div class="acoes"><button type="button" class="btn primary" data-novacon="' + p.id + '">Agendar consulta</button>' + (kc ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(kc) + '">Cobrar no WhatsApp</a>' : '') + (v > 0 ? '<button type="button" class="btn" data-quitar>Marcar tudo como pago</button>' : '') + '</div>' +
      '<section class="bloco"><h2>Histórico</h2>' + (hist.length ? '<ul class="its">' + hist.map(function (c) { return '<li><span><button type="button" class="mini" style="margin-right:8px" data-con="' + c.id + '">' + Cons.dataCurta(c.data) + '</button>' + c.hora + (c.nota ? '<small class="nt">' + esc(c.nota) + '</small>' : '') + '</span>' + tagSt(c) + '</li>'; }).join("") + '</ul>' : '<p class="dica">Nenhuma consulta ainda.</p>') + '</section>';
  }

  /* ---------- Formulários ---------- */
  function telaFormPac(id) {
    var p = id ? Cons.pac(id) : { nome: "", tel: "", nasc: "", valor: "", obs: "" };
    app.innerHTML = '<form id="fPac" novalidate autocomplete="off"><div class="bar"><button type="button" class="btn" data-cancel>← Cancelar</button></div><section class="bloco"><h2>' + (id ? "Editar paciente" : "Novo paciente") + '</h2>' +
      '<label>Nome<input id="p-n" maxlength="80" value="' + esc(p.nome) + '"></label><label>WhatsApp<input id="p-t" inputmode="tel" value="' + esc(Cons.maskFone(p.tel)) + '" placeholder="(12) 99999-9999"></label>' +
      '<div class="dupla"><label>Nascimento<input id="p-d" type="date" value="' + esc(p.nasc) + '"></label><label>Valor da consulta (R$)<input id="p-v" inputmode="decimal" value="' + (p.valor ? String(p.valor).replace(".", ",") : "") + '"></label></div>' +
      '<label>Observações (alergias, preferências…)<textarea id="p-o" rows="2" maxlength="300">' + esc(p.obs) + '</textarea></label><p class="erro" id="erro" role="alert"></p><button class="btn primary block" type="submit">Salvar paciente</button>' + (id ? '<button type="button" class="btn leve perigo block" data-delpac>Excluir paciente</button>' : '') + '</section></form>';
  }
  function telaFormCon() {
    var ps = Cons.D().pacs;
    if (!ps.length) { app.innerHTML = '<div class="bar"><button type="button" class="btn" data-cancel>← Voltar</button></div><div class="vazio"><b>Cadastre um paciente primeiro</b><p>Para agendar uma consulta, o app precisa saber quem é.</p><button type="button" class="btn primary" data-novopac>Novo paciente</button></div>'; return; }
    app.innerHTML = '<form id="fCon" novalidate autocomplete="off"><div class="bar"><button type="button" class="btn" data-cancel>← Cancelar</button></div><section class="bloco"><h2>Nova consulta</h2><label>Paciente<select id="c-p">' + ps.map(function (p) { return '<option value="' + p.id + '"' + (S.form.pac === p.id ? " selected" : "") + '>' + esc(p.nome) + '</option>'; }).join("") + '</select></label>' +
      '<div class="dupla"><label>Data<input id="c-d" type="date" value="' + Cons.hoje() + '"></label><label>Horário<input id="c-h" type="time" value="09:00"></label></div>' +
      '<div class="dupla"><label>Duração<select id="c-u"><option value="30">30 min</option><option value="45">45 min</option><option value="50" selected>50 min</option><option value="60">60 min</option><option value="90">90 min</option></select></label><label>Repetir<select id="c-s"><option value="1">Não repete</option><option value="4">Toda semana (4x)</option><option value="8">Toda semana (8x)</option><option value="12">Toda semana (12x)</option></select></label></div>' +
      '<p class="erro" id="erro" role="alert"></p><button class="btn primary block" type="submit">Agendar</button></section></form>';
  }
  function telaAjustes() {
    var c = Cons.D().cfg;
    app.innerHTML = '<section class="bloco"><h2>Seus dados</h2><form id="fCfg" autocomplete="off"><label>Seu nome ou do consultório (assina as mensagens)<input id="c-n" value="' + esc(c.nome) + '" placeholder="Ex.: Dra. Camila Torres"></label><label>WhatsApp<input id="c-t" inputmode="tel" value="' + esc(Cons.maskFone(c.tel)) + '" placeholder="(12) 99999-9999"></label><button class="btn primary block" type="submit">Salvar</button></form></section>' +
      '<section class="bloco"><h2>Dados</h2><div class="grupo"><button type="button" class="btn" data-demo>Carregar exemplos</button><button type="button" class="btn" data-exp>Baixar cópia</button><label class="btn" tabindex="0">Restaurar cópia<input type="file" id="imp" accept="application/json" hidden></label></div><p class="dica">Os dados ficam só neste aparelho, sem enviar nada para a internet. Baixe uma cópia de vez em quando e guarde em local seguro. As anotações são para o seu controle e não substituem o prontuário exigido pelo seu conselho profissional.</p></section>';
  }

  /* ---------- Eventos ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("button, a"); if (!b || b.disabled) return; var d = b.dataset;
    if (d.tab) return ir(d.tab);
    if (d.novacon !== undefined) { S.form = { t: "con", pac: d.novacon || null }; S.cid = S.pid = null; pinta(); return topo(); }
    if (d.novopac !== undefined) { S.form = { t: "pac" }; pinta(); return topo(); }
    if (d.edpac !== undefined) { S.form = { t: "pac", id: S.pid }; pinta(); return topo(); }
    if (d.cancel !== undefined) { S.form = null; return pinta(); }
    if (d.voltar !== undefined) { S.cid = null; if (S.pid && S.tab === "agenda") S.pid = null; else if (S.pid) S.pid = null; return pinta(); }
    if (d.con) { S.cid = d.con; S.pid = null; pinta(); return topo(); }
    if (d.pac) { S.pid = d.pac; S.cid = null; S.tab = "pacientes"; marca("pacientes"); pinta(); return topo(); }
    if (d.feita) { Cons.conSt(d.feita, "feita"); pinta(); return toast("Consulta marcada como atendida."); }
    if (d.st) { if (d.st === "cancelada" && !confirm("Cancelar esta consulta?")) return; if (!Cons.conSt(S.cid, d.st)) return toast("Horário ocupado por outra consulta."); pinta(); return toast(d.st === "feita" ? "Consulta marcada como atendida." : d.st === "faltou" ? "Falta registrada." : d.st === "cancelada" ? "Consulta cancelada." : "Consulta voltou para agendada."); }
    if (d.pago !== undefined) { Cons.conPago(S.cid, d.pago === "1"); pinta(); return toast(d.pago === "1" ? "Pagamento registrado." : "Pagamento desfeito."); }
    if (d.ret) { var c = Cons.con(S.cid), r = Cons.conAdd({ pac: c.pac, data: Cons.addDias(c.data, parseInt(d.ret, 10)), hora: c.hora, dur: c.dur, valor: c.valor }); if (r.erro) { $("#erroR").textContent = r.erro; return; } toast("Retorno agendado para " + Cons.dataBr(Cons.addDias(c.data, parseInt(d.ret, 10))) + "."); S.cid = null; S.tab = "agenda"; marca("agenda"); return pinta(); }
    if (d.quitar !== undefined) { Cons.doPac(S.pid).forEach(function (c) { if (c.st === "feita" && !c.pago) Cons.conPago(c.id, true); }); pinta(); return toast("Tudo marcado como pago."); }
    if (d.delcon !== undefined) { if (confirm("Excluir o registro desta consulta? Não dá para desfazer.")) { Cons.conDel(S.cid); S.cid = null; pinta(); toast("Consulta excluída."); } return; }
    if (d.delpac !== undefined) { var p = Cons.pac(S.form.id); if (confirm("Excluir " + p.nome + " e todo o histórico de consultas? Não dá para desfazer.")) { Cons.pacDel(p.id); S.form = null; S.pid = null; pinta(); toast("Paciente excluído."); } return; }
    if (d.demo !== undefined) { Cons.demo(); toast("Exemplos carregados."); S.tab = "agenda"; marca("agenda"); S.cid = S.pid = S.form = null; return pinta(); }
    if (d.exp !== undefined) { var x = document.createElement("a"); x.href = URL.createObjectURL(new Blob([Cons.exportar()], { type: "application/json" })); x.download = "consulta-facil-copia.json"; document.body.appendChild(x); x.click(); setTimeout(function () { URL.revokeObjectURL(x.href); x.remove(); }, 500); }
  });
  document.addEventListener("submit", function (e) {
    e.preventDefault(); var id = e.target.id, er = $("#erro");
    if (id === "fCon") { var r = Cons.conAdd({ pac: $("#c-p").value, data: $("#c-d").value, hora: $("#c-h").value, dur: $("#c-u").value, sem: $("#c-s").value }); if (r.erro) { er.textContent = r.erro; return; } S.form = null; S.cid = null; S.pid = null; S.tab = "agenda"; marca("agenda"); pinta(); toast(r.n === 1 ? "Consulta agendada." : r.n + " consultas agendadas."); }
    else if (id === "fPac") {
      var dd = { nome: $("#p-n").value, tel: $("#p-t").value, nasc: $("#p-d").value, valor: $("#p-v").value, obs: $("#p-o").value }, fid = S.form.id;
      if (String(dd.nome).trim().length < 2) { er.textContent = "Digite o nome do paciente."; return; }
      if (fid) Cons.pacUpd(fid, dd); else Cons.pacAdd(dd);
      S.form = null; if (fid) S.pid = fid; else { S.tab = "pacientes"; marca("pacientes"); } pinta(); toast("Paciente salvo.");
    }
    else if (id === "fNota") { Cons.conNota(S.cid, $("#n-t").value); toast("Anotação salva."); }
    else if (id === "fMov") { var m = Cons.conMove(S.cid, $("#m-d").value, $("#m-h").value); if (m.erro) { er.textContent = m.erro; return; } Cons.conValor(S.cid, $("#m-v").value); pinta(); toast("Consulta atualizada."); }
    else if (id === "fCfg") { var c = Cons.D().cfg; c.nome = $("#c-n").value.trim(); c.tel = Cons.dig($("#c-t").value); Cons.salvar(); pinta(); toast("Salvo."); }
  });
  document.addEventListener("input", function (e) { var t = e.target; if (t.id === "p-t" || t.id === "c-t") t.value = Cons.maskFone(t.value); });
  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t.id === "imp" && t.files[0]) { var r = new FileReader(); r.onload = function () { try { Cons.importar(r.result); toast("Cópia restaurada."); pinta(); } catch (err) { toast("Arquivo inválido."); } }; r.readAsText(t.files[0]); }
  });
  ir("agenda");
})();
