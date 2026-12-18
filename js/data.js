/* Consulta Fácil | dados e regras (salvos no navegador). */
var Cons = (function () {
  var K = "consulta-facil-v1", D, DIA = 86400000;
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function novo() { return { cfg: { nome: "", tel: "" }, pacs: [], cons: [] }; }
  function carregar() { try { var x = JSON.parse(localStorage.getItem(K)); if (x && x.cfg && Array.isArray(x.pacs) && Array.isArray(x.cons)) return x; } catch (e) {} return novo(); }
  function salvar() { try { localStorage.setItem(K, JSON.stringify(D)); return true; } catch (e) { return false; } }
  D = carregar();
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return String(n).padStart(2, "0"); }
  function iso(ts) { var d = new Date(ts); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function hoje() { return iso(Date.now()); }
  function dt(s) { return new Date(s + "T12:00:00"); }
  function addDias(s, n) { return iso(dt(s).getTime() + n * DIA); }
  function difDias(a, b) { return Math.round((dt(b) - dt(a)) / DIA); }
  function valida(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || "") && iso(dt(s)) === s; }
  function hvalida(h) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(h || ""); }
  var SEM = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  function dataCurta(s) { if (!valida(s)) return ""; var d = difDias(hoje(), s); if (d === 0) return "hoje"; if (d === 1) return "amanhã"; if (d === -1) return "ontem"; return SEM[dt(s).getDay()].slice(0, 3) + " " + s.slice(8) + "/" + s.slice(5, 7); }
  function dataBr(s) { return valida(s) ? s.slice(8) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : ""; }
  function dig(t) { return String(t || "").replace(/\D/g, ""); }
  function maskFone(v) { var d = dig(v).slice(0, 11), o = ""; if (d.length > 0) o = "(" + d.slice(0, 2); if (d.length >= 3) o += ") " + d.slice(2, d.length > 10 ? 7 : 6); var c = d.length > 10 ? 7 : 6; if (d.length > c) o += "-" + d.slice(c); return o; }
  function num(v) { var t = String(v == null ? "" : v).trim(); if (t.indexOf(",") >= 0) t = t.replace(/\./g, "").replace(",", "."); var n = parseFloat(t); return isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : 0; }
  function rs(v) { return "R$ " + (Math.round(v * 100) / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function r2(v) { return Math.round(v * 100) / 100; }
  function min(h) { return parseInt(h.slice(0, 2), 10) * 60 + parseInt(h.slice(3), 10); }
  function hm(m) { return pad(Math.floor(m / 60) % 24) + ":" + pad(m % 60); }
  function fim(c) { return hm(min(c.hora) + c.dur); }
  function pac(id) { return D.pacs.find(function (p) { return p.id === id; }); }
  function con(id) { return D.cons.find(function (c) { return c.id === id; }); }
  function idade(p) { if (!valida(p.nasc)) return null; var h = dt(hoje()), n = dt(p.nasc), a = h.getFullYear() - n.getFullYear(); if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) a--; return a >= 0 && a < 130 ? a : null; }

  function pacAdd(d) { var n = String(d.nome || "").trim(); if (n.length < 2) return null; var p = { id: uid(), nome: n, tel: dig(d.tel), nasc: valida(d.nasc) ? d.nasc : "", valor: num(d.valor), obs: String(d.obs || "").trim() }; D.pacs.push(p); salvar(); return p; }
  function pacUpd(id, d) { var p = pac(id), n = String(d.nome || "").trim(); if (!p || n.length < 2) return false; p.nome = n; p.tel = dig(d.tel); p.nasc = valida(d.nasc) ? d.nasc : ""; p.valor = num(d.valor); p.obs = String(d.obs || "").trim(); salvar(); return true; }
  function pacDel(id) { D.pacs = D.pacs.filter(function (p) { return p.id !== id; }); D.cons = D.cons.filter(function (c) { return c.pac !== id; }); salvar(); }
  function ocupa(c) { return c.st === "agendada" || c.st === "feita"; }
  function conflito(data, hora, dur, ignora) {
    var a = min(hora), b = a + dur;
    return D.cons.find(function (c) { return c.id !== ignora && ocupa(c) && c.data === data && min(c.hora) < b && a < min(c.hora) + c.dur; });
  }
  function conAdd(d) {
    var p = pac(d.pac), dur = parseInt(d.dur, 10) || 50, n = Math.min(12, Math.max(1, parseInt(d.sem, 10) || 1));
    if (!p) return { erro: "Escolha o paciente." }; if (!valida(d.data)) return { erro: "Escolha a data." }; if (!hvalida(d.hora)) return { erro: "Escolha o horário." };
    if (min(d.hora) + dur > 24 * 60) return { erro: "A consulta passa da meia-noite." };
    var v = d.valor === "" || d.valor == null ? p.valor : num(d.valor), i, datas = [];
    for (i = 0; i < n; i++) datas.push(addDias(d.data, i * 7));
    for (i = 0; i < datas.length; i++) { var x = conflito(datas[i], d.hora, dur); if (x) { var o = pac(x.pac); return { erro: "Horário ocupado em " + dataBr(datas[i]) + ": " + (o ? o.nome : "outra consulta") + " (" + x.hora + " às " + fim(x) + ")." }; } }
    var base = Date.now(); datas.forEach(function (dd, k) { D.cons.push({ id: uid(), pac: p.id, data: dd, hora: d.hora, dur: dur, st: "agendada", valor: v, pago: false, nota: "", ts: base + k }); });
    salvar(); return { n: datas.length };
  }
  function conSt(id, st) { var c = con(id); if (!c || ["agendada", "feita", "faltou", "cancelada"].indexOf(st) < 0) return false; if (st === "agendada" || st === "feita") { var x = conflito(c.data, c.hora, c.dur, c.id); if (x && !ocupa(c)) return false; } c.st = st; if (st !== "feita") c.pago = false; salvar(); return true; }
  function conMove(id, data, hora) { var c = con(id); if (!c) return { erro: "Consulta não encontrada." }; if (!valida(data)) return { erro: "Escolha a data." }; if (!hvalida(hora)) return { erro: "Escolha o horário." }; var x = conflito(data, hora, c.dur, c.id); if (x) return { erro: "Horário ocupado (" + x.hora + " às " + fim(x) + ")." }; c.data = data; c.hora = hora; if (c.st === "faltou" || c.st === "cancelada") c.st = "agendada"; salvar(); return { ok: true }; }
  function conNota(id, t) { var c = con(id); if (!c) return false; c.nota = String(t || "").trim().slice(0, 2000); salvar(); return true; }
  function conPago(id, v) { var c = con(id); if (!c || c.st !== "feita") return false; c.pago = !!v; salvar(); return true; }
  function conValor(id, v) { var c = con(id); if (!c) return false; c.valor = num(v); if (!(c.valor > 0)) c.pago = false; salvar(); return true; }
  function conDel(id) { D.cons = D.cons.filter(function (c) { return c.id !== id; }); salvar(); }
  function ord(l) { return l.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : a.hora < b.hora ? -1 : a.hora > b.hora ? 1 : 0; }); }
  function deHoje() { var h = hoje(); return ord(D.cons.filter(function (c) { return c.data === h && c.st !== "cancelada"; })); }
  function proximas(n) { var h = hoje(); return ord(D.cons.filter(function (c) { return c.data > h && c.st === "agendada"; })).slice(0, n || 6); }
  function pendentes() { var h = hoje(); return ord(D.cons.filter(function (c) { return c.data < h && c.st === "agendada"; })); }
  function doPac(id) { return D.cons.filter(function (c) { return c.pac === id; }).sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : a.hora < b.hora ? 1 : -1; }); }
  function deve(id) { var s = 0; D.cons.forEach(function (c) { if (c.pac === id && c.st === "feita" && !c.pago) s += c.valor; }); return r2(s); }
  function aReceber() { var s = 0; D.cons.forEach(function (c) { if (c.st === "feita" && !c.pago) s += c.valor; }); return r2(s); }
  function devedores() { return D.pacs.map(function (p) { return { p: p, v: deve(p.id) }; }).filter(function (x) { return x.v > 0; }).sort(function (a, b) { return b.v - a.v; }); }
  function resumo() { var h = hoje(), mes = h.slice(0, 7), l = deHoje(), feitas = 0, mesF = 0, rec = 0; l.forEach(function (c) { if (c.st === "feita") feitas++; }); D.cons.forEach(function (c) { if (c.st === "feita" && c.data.slice(0, 7) === mes) { mesF++; if (c.pago) rec += c.valor; } }); return { hoje: l.length, feitas: feitas, aReceber: aReceber(), mes: mesF, recebidoMes: r2(rec) }; }
  function ultima(id) { var l = doPac(id).filter(function (c) { return c.st === "feita"; }); return l.length ? l[0].data : null; }
  function wa(p, t) { var n = dig(p.tel); if (!n) return ""; if (n.length <= 11) n = "55" + n; return "https://wa.me/" + n + "?text=" + encodeURIComponent(t); }
  function assin() { return D.cfg.nome ? "\n" + D.cfg.nome : ""; }
  function pn(p) { return p.nome.split(" ")[0]; }
  function linkLembrete(c) { var p = pac(c.pac); if (!p) return ""; return wa(p, "Olá, " + pn(p) + "! Lembrando da sua consulta " + dataCurta(c.data) + " (" + dataBr(c.data) + ") às " + c.hora + ". Se precisar remarcar, é só me avisar. Até lá!" + assin()); }
  function linkCobranca(p) { var v = deve(p.id); if (v <= 0) return ""; return wa(p, "Olá, " + pn(p) + "! Tudo bem? Passando para lembrar do valor de " + rs(v) + " referente às consultas realizadas. Qualquer dúvida é só falar. Obrigado!" + assin()); }
  function demo() {
    D.cfg.nome = D.cfg.nome || "Dra. Camila Torres"; D.cfg.tel = D.cfg.tel || "12992498702";
    var h = hoje();
    function P(n, t, nasc, v, obs) { return pacAdd({ nome: n, tel: t, nasc: nasc, valor: v, obs: obs }); }
    var a = P("Mariana Alves", "12991110061", "1991-04-12", 180, "Prefere horários de manhã"), b = P("Rafael Mendes", "12991110062", "1985-09-03", 180, ""), c = P("Beatriz Campos", "12991110063", "2002-01-27", 150, "Pagamento via Pix"), d = P("Carlos Nogueira", "12991110064", "1978-11-30", 180, "Alérgico a látex"), e = P("Lúcia Ferraz", "12991110065", "1969-06-18", 200, "");
    function C(p, dias, hora, st, pago, nota, dur) { D.cons.push({ id: uid(), pac: p.id, data: addDias(h, dias), hora: hora, dur: dur || 50, st: st, valor: p.valor, pago: !!pago, nota: nota || "", ts: Date.now() + D.cons.length }); }
    C(a, -14, "09:00", "feita", true, "Primeira sessão. Queixa principal: ansiedade no trabalho."); C(a, -7, "09:00", "feita", true, "Boa evolução. Combinado exercício de respiração diário."); C(a, 0, "09:00", "feita", true, "Relata melhora no sono.");
    C(b, -7, "10:00", "feita", true, "Retorno. Sem queixas novas."); C(b, 0, "10:00", "feita", false, "Revisão do plano. Próximo retorno em 15 dias.");
    C(c, -1, "15:00", "agendada", false); C(c, 0, "14:00", "agendada", false);
    C(d, -10, "16:00", "feita", false, "Avaliação inicial."); C(d, 0, "16:30", "agendada", false);
    C(e, 1, "11:00", "agendada", false); C(e, 3, "09:30", "agendada", false); C(a, 7, "09:00", "agendada", false); C(b, 14, "10:00", "agendada", false);
    salvar();
  }
  return { D: function () { return D; }, salvar: salvar, esc: esc, hoje: hoje, addDias: addDias, dataCurta: dataCurta, dataBr: dataBr, valida: valida, dig: dig, maskFone: maskFone, num: num, rs: rs, fim: fim, pac: pac, con: con, idade: idade, pacAdd: pacAdd, pacUpd: pacUpd, pacDel: pacDel, conAdd: conAdd, conSt: conSt, conMove: conMove, conNota: conNota, conPago: conPago, conValor: conValor, conDel: conDel, deHoje: deHoje, proximas: proximas, pendentes: pendentes, doPac: doPac, deve: deve, aReceber: aReceber, devedores: devedores, resumo: resumo, ultima: ultima, linkLembrete: linkLembrete, linkCobranca: linkCobranca, demo: demo,
    exportar: function () { return JSON.stringify(D); },
    importar: function (t) { var x = JSON.parse(t); if (!x || !x.cfg || !Array.isArray(x.pacs) || !Array.isArray(x.cons)) throw new Error("arquivo inválido"); D = x; salvar(); } };
})();
