// Sistema da hamburgueria: Garçom, Chapeiro, Caixa e Gestor.
// Lê e muda os mesmos pedidos que o cliente acompanha no site (../../comum/loja.js).
(() => {
  const url = new URLSearchParams(location.search), nome = (url.get("nome") || CONFIG.nome).replace(/\s+/g, " ").trim().slice(0, 40), $ = (s) => document.querySelector(s);
  Loja.abre(nome); $("#casa").textContent = nome; document.title = `Sistema | ${nome}`;
  const el = (tag, props = {}, ...filhos) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k === "classe" ? "class" : k, v === true ? "" : v); }
    n.append(...filhos.flat(3).filter((f) => f != null && f !== false && f !== "")); return n;
  };
  const MIN = 6e4, fmt = (v) => (v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }), r2 = (v) => Math.round(v * 100) / 100;
  const expediente = (t) => new Date(t - 300 * MIN).toDateString(), hoje = (t) => expediente(t) === expediente(Date.now()); // o dia vira às 5 da manhã
  const soma = (l, f) => l.reduce((s, x) => s + f(x), 0), plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const bt = (txt, onclick, classe = "", extra = {}) => el("button", { type: "button", classe: `bt ${classe}`, onclick, ...extra }, txt);
  const lanche = (id) => LANCHES.find((l) => l.id === id), acomp = (id) => ACOMP.find((l) => l.id === id), beb = (id) => BEBIDAS.find((l) => l.id === id);

  // ---------- regras do pedido ----------
  const limite = (o) => { const m = (o.tempo || "").match(/\d+/g); return o.criado + (o.mesa ? 25 : m ? +(m[1] || m[0]) : 45) * MIN; };
  const atrasado = (o) => Loja.aberto(o) && o.status !== "pagar" && Date.now() > limite(o);
  const idade = (o) => Math.max(0, Math.round((Date.now() - o.criado) / MIN));
  const pago = (o) => o.status !== "cancelado" && !!o.recebido;
  const tipo = (o) => (o.mesa ? `Mesa ${o.mesa}` : o.retirada ? "Retirada" : "Entrega");
  const troco = (o) => { const m = (o.pag || "").match(/troco para R\$ ?([\d.,]+)/); const v = m ? +m[1].replace(/\./g, "").replace(",", ".") - o.total : 0; return v > 0 ? v : 0; };
  const quando = (o) => atrasado(o) ? el("span", { classe: "atraso" }, `Atrasado, era até ${Loja.hora(limite(o))}`) : el("small", {}, `Feito às ${Loja.hora(o.criado)}, há ${idade(o)} min`);
  const muda = (o, s) => () => { if (s === "cancelado" && !confirm(`Cancelar o pedido nº ${o.num}? O cliente vai ver que foi cancelado.`)) return; Loja.mudar(o.num, s); };
  const dinheiro = (o) => pago(o) ? el("p", { classe: "dinheiro ok" }, el("b", {}, "Pago"), " ", o.forma)
    : o.mesa ? el("p", { classe: "dinheiro" }, el("b", {}, "Na conta da mesa"), " paga ao fechar")
    : el("p", { classe: "dinheiro cobra" }, el("b", {}, `Receber ${o.retirada ? "no balcão" : "na entrega"}`), ` ${o.pag.replace(/ na (entrega|retirada)/, "")}`, troco(o) > 0 && ` · levar ${fmt(troco(o))} de troco`);

  // ---------- janelas ----------
  const jan = $("#janela"); jan.addEventListener("click", (e) => { if (e.target === jan) jan.close(); });
  const abre = (titulo, ...corpo) => { jan.replaceChildren(el("div", { classe: "corpo" }, el("div", { classe: "topo" }, el("h2", {}, titulo), bt("Fechar", () => jan.close(), "mini")), ...corpo.filter(Boolean))); if (!jan.open) jan.showModal(); jan.scrollTop = 0; };
  const campo = (rot, name, props = {}, ops) => el("label", { classe: "campo" }, rot, ops ? el("select", { name, ...props }, ops.map(([v, t]) => el("option", { value: v, selected: String(props.value) === String(v) }, t))) : el("input", { name, required: true, maxlength: "60", autocomplete: "off", ...props }));
  const formulario = (titulo, campos, botao, fn) => abre(titulo, el("form", { classe: "corpo", style: "padding:0", onsubmit: (e) => { e.preventDefault(); const d = Object.fromEntries(new FormData(e.target)); jan.close(); fn(d); } }, campos, el("button", { classe: "bt vai", type: "submit" }, botao)));
  const FORMAS = [["Pix", "Pix"], ["Cartão", "Cartão"], ["Dinheiro", "Dinheiro"]];
  const avisoEl = $("#aviso"); let tAv; const avisar = (t) => { avisoEl.textContent = t; avisoEl.classList.add("on"); clearTimeout(tAv); tAv = setTimeout(() => avisoEl.classList.remove("on"), 2600); };

  // ---------- itens do pedido com dados fiscais ----------
  const linhaDe = (c) => {
    const f = c.k === "l" ? lanche(c.id) : c.k === "a" ? acomp(c.id) : beb(c.id), unit = f.preco + (c.duplo ? DUPLO : 0);
    return { q: c.q, nome: f.nome, info: [c.duplo && "carne dupla", c.ponto && `carne ${c.ponto}`, c.obs].filter(Boolean).join(", "), valor: r2(c.q * unit), grupo: c.k === "l" ? "Lanches" : c.k === "a" ? "Acompanhamentos" : "Bebidas", preparadoNaCasa: f.preparadoNaCasa, bebidaAlcoolica: f.bebidaAlcoolica, aliquota: aliquota(f) };
  };
  const criar = (extra, car) => { const itens = car.map(linhaDe); return Loja.novo({ nome: "", tel: "", retirada: true, end: "", ref: "", tempo: "20 a 35 min", itens, desconto: 0, motivo: "", taxa: 0, textoTaxa: "", gorjeta: 0, total: r2(soma(itens, (i) => i.valor)), online: false, pag: "Pagar na retirada", ...extra }); };

  // ---------- mesas ----------
  const mesas = () => Loja.casa().mesas || [], mesaDe = (c, n) => c.mesas.find((m) => m.n === n);
  const contaMesa = (l, n) => l.filter((o) => o.mesa === n && o.status !== "cancelado" && !o.recebido);
  const libera = (n) => Loja.casa((c) => { Object.assign(mesaDe(c, n), { nome: "", pessoas: 0, desde: 0 }); });
  const MESAS0 = () => [2, 2, 4, 4, 4, 6, 6, 8].map((lugares, i) => ({ n: i + 1, lugares, nome: "", pessoas: 0, desde: 0 }));

  function lancar(m) {
    const car = [], est = { l: LANCHES[0].id, ponto: "ao ponto", duplo: false, obs: "" };
    function ver() {
      const lan = lanche(est.l), linhas = car.map(linhaDe), total = soma(linhas, (i) => i.valor);
      abre(`Pedido da mesa ${m.n}`,
        el("div", { classe: "pares" }, campo("Lanche", "l", { value: est.l, onchange: (e) => { est.l = e.target.value; ver(); } }, LANCHES.map((x) => [x.id, `${x.nome}, ${fmt(x.preco)}`])),
          lan.ponto ? campo("Ponto da carne", "p", { value: est.ponto, onchange: (e) => { est.ponto = e.target.value; } }, PONTOS.map((p) => [p, p])) : el("span")),
        lan.duplo !== false && el("label", { classe: "campo" }, el("span", {}, el("input", { type: "checkbox", checked: est.duplo, onchange: (e) => { est.duplo = e.target.checked; }, style: "width:22px;height:22px;vertical-align:middle;margin-right:8px" }), `Carne dupla, + ${fmt(DUPLO)}`)),
        campo("Observação", "obs", { required: false, value: est.obs, placeholder: "Ex.: sem cebola, molho à parte", oninput: (e) => { est.obs = e.target.value; } }),
        bt("Colocar este lanche", () => { car.push({ k: "l", id: est.l, q: 1, duplo: est.duplo && lan.duplo !== false, ponto: lan.ponto ? est.ponto : "", obs: est.obs.trim() }); est.obs = ""; est.duplo = false; ver(); }),
        el("div", { classe: "bts" }, [...ACOMP.map((a) => ["a", a]), ...BEBIDAS.map((b) => ["b", b])].map(([k, f]) => bt(`+ ${f.nome}`, () => { const ja = car.find((c) => c.k === k && c.id === f.id); if (ja) ja.q++; else car.push({ k, id: f.id, q: 1 }); ver(); }, "mini"))),
        el("ul", { classe: "lista" }, linhas.map((i, k) => el("li", {}, el("span", {}, el("b", {}, `${i.q}x ${i.nome}`), i.info && el("small", {}, i.info)), el("span", {}, fmt(i.valor), " ", bt("Tirar", () => { car.splice(k, 1); ver(); }, "tira mini"))))),
        bt(car.length ? `Enviar à chapa, ${fmt(total)}` : "Escolha pelo menos um item", () => { const p = criar({ interno: true, canal: "salão", mesa: m.n, nome: `Mesa ${m.n}`, tempo: "20 a 30 min", pag: "Na mesa" }, car); jan.close(); Loja.mudar(p.num, "preparo"); avisar(`Pedido nº ${p.num} enviado à chapa`); }, "vai", { disabled: !car.length }));
    }
    ver();
  }
  function balcao() {
    const car = [], est = { l: LANCHES[0].id, nome: "" };
    (function ver() {
      const linhas = car.map(linhaDe), total = soma(linhas, (i) => i.valor);
      abre("Pedido no balcão", campo("Nome do cliente", "nome", { value: est.nome, oninput: (e) => { est.nome = e.target.value; } }),
        el("div", { classe: "pares" }, campo("Lanche", "l", { value: est.l, onchange: (e) => { est.l = e.target.value; } }, LANCHES.map((x) => [x.id, x.nome])), el("span")),
        el("div", { classe: "bts" }, bt("+ Lanche", () => { const l = lanche(est.l); car.push({ k: "l", id: est.l, q: 1, ponto: l.ponto ? "ao ponto" : "" }); ver(); }, "vai mini"), [...ACOMP.map((a) => ["a", a]), ...BEBIDAS.map((b) => ["b", b])].map(([k, f]) => bt(`+ ${f.nome}`, () => { car.push({ k, id: f.id, q: 1 }); ver(); }, "mini"))),
        el("ul", { classe: "lista" }, linhas.map((i, k) => el("li", {}, el("span", {}, `${i.q}x ${i.nome}`), el("span", {}, fmt(i.valor), " ", bt("Tirar", () => { car.splice(k, 1); ver(); }, "tira mini"))))),
        bt(car.length ? `Enviar à chapa, ${fmt(total)}` : "Escolha pelo menos um item", () => { const p = criar({ interno: true, canal: "balcão", nome: est.nome.trim() || "Cliente do balcão" }, car); jan.close(); Loja.mudar(p.num, "preparo"); }, "vai", { disabled: !car.length }));
    })();
  }

  // ---------- Garçom ----------
  function telaGarcom(l) {
    const prontos = l.filter((o) => o.mesa && o.status === "saiu"), c = Loja.casa();
    return [prontos.map((o) => el("div", { classe: "alerta" }, el("span", {}, `Mesa ${o.mesa}: pedido nº ${o.num} pronto na chapa, pode levar`), bt("Levado à mesa", () => Loja.mudar(o.num, "entregue"), "fim"))),
      el("ul", { classe: "mesas" }, mesas().map((m) => {
        const ped = contaMesa(l, m.n), total = soma(ped, (o) => o.total), pronto = ped.some((o) => o.status === "saiu"), fila = ped.filter((o) => ["pago", "preparo"].includes(o.status)).length;
        return el("li", { classe: `mesa ${m.pessoas ? (pronto ? "pronta" : "ocupada") : ""}` }, el("div", { classe: "cab" }, el("b", { classe: "n" }, String(m.n)), el("span", {}, el("b", {}, m.pessoas ? (pronto ? "Pedido pronto" : "Ocupada") : "Livre"), el("small", {}, m.pessoas ? `${m.pessoas} de ${m.lugares} lugares` : `${m.lugares} lugares`))),
          m.pessoas > 0 && el("div", {}, el("b", {}, m.nome), el("small", {}, `Desde ${Loja.hora(m.desde)}`), fila > 0 && el("small", {}, `${plural(fila, "pedido", "pedidos")} na chapa`)),
          m.pessoas > 0 && el("p", { classe: "grande" }, fmt(total)),
          el("div", { classe: "bts" }, m.pessoas ? bt("Lançar pedido", () => lancar(m), "vai") : bt("Ocupar", () => formulario(`Ocupar a mesa ${m.n}`, [campo("Pessoas", "pessoas", { type: "number", min: "1", max: "40", value: "2" }), campo("Nome, se quiser", "nome", { required: false })], "Ocupar mesa", (d) => Loja.casa((x) => { Object.assign(mesaDe(x, m.n), { nome: d.nome.trim() || "Sem nome", pessoas: +d.pessoas || 1, desde: Date.now() }); })))));
      })), !mesas().length && el("p", { classe: "vazio" }, "Nenhuma mesa cadastrada. Use Reiniciar exemplos.")];
  }

  // ---------- Chapeiro ----------
  function telaChapeiro(l) {
    const fila = l.filter((o) => o.status === "preparo").sort((a, b) => a.criado - b.criado), espera = l.filter((o) => o.status === "pago" && !o.mesa).length;
    const cartao = (o) => {
      const feitos = o.feitos || {}, todos = o.itens.every((_, k) => feitos[k]), tocar = (k) => (e) => Loja.editar(o.num, (x) => { x.feitos = { ...(x.feitos || {}), [k]: e.target.checked }; });
      return el("li", { classe: `cartao${todos ? " pronto" : ""}`, style: `--cor:${atrasado(o) ? "var(--ketchup)" : "var(--mostarda)"}` }, el("div", { classe: "cab" }, el("b", {}, `Nº ${o.num} · ${tipo(o)}`), el("b", {}, `${idade(o)} min`)), quando(o),
        el("ul", { classe: "itens" }, o.itens.map((i, k) => el("li", {}, el("label", { classe: feitos[k] ? "feito" : "" }, el("input", { type: "checkbox", checked: !!feitos[k], onchange: tocar(k), "aria-label": `${i.q}x ${i.nome} feito` }), el("span", {}, el("b", {}, `${i.q}x ${i.nome}`), i.info && el("small", {}, i.info)))))),
        bt(todos ? (o.mesa ? "Pronto, avisar o garçom" : o.retirada ? "Pronto no balcão" : "Pronto, sai para entrega") : "Marque tudo para liberar", muda(o, "saiu"), todos ? "fim" : "", { disabled: !todos }));
    };
    return [espera > 0 && el("p", { classe: "alerta" }, `${plural(espera, "pedido do site espera", "pedidos do site esperam")} o caixa aceitar`),
      el("section", { classe: "fila", style: "--cor:var(--mostarda)" }, el("h2", {}, "Na chapa", el("span", {}, String(fila.length))), el("ul", { classe: "filas" }, fila.length ? fila.map(cartao) : el("li", { classe: "vazio" }, "Chapa livre. Nenhum pedido agora.")))];
  }

  // ---------- Caixa ----------
  const cobra = (o, depois) => formulario(`Receber do pedido nº ${o.num}`, [el("p", { classe: "grande" }, fmt(o.total)), campo("Como o cliente pagou", "forma", { value: (o.pag || "").split(" ")[0] }, FORMAS), campo("Gorjeta, em reais (à parte, não entra no faturamento)", "gorjeta", { type: "number", min: "0", step: "0.01", value: "0", required: false })], "Confirmar pagamento", (d) => { Loja.editar(o.num, (x) => { x.recebido = Date.now(); x.forma = d.forma; x.gorjeta = r2(+d.gorjeta || 0); }); if (depois) Loja.mudar(o.num, depois); });
  function fecharConta(m) {
    const l = Loja.ler(), ped = contaMesa(l, m.n), total = soma(ped, (o) => o.total), falta = ped.filter(Loja.aberto).length;
    if (!ped.length) { if (confirm(`Liberar a mesa ${m.n}? Ela não tem consumo.`)) libera(m.n); return; }
    formulario(`Conta da mesa ${m.n}`, [el("ul", { classe: "lista" }, ped.flatMap((o) => o.itens).map((i) => el("li", {}, el("span", {}, `${i.q}x ${i.nome}`), el("span", {}, fmt(i.valor))))), el("p", { classe: "grande" }, fmt(total)), el("p", {}, `${plural(m.pessoas, "pessoa", "pessoas")}, ${fmt(total / m.pessoas)} para cada`),
      falta > 0 && el("p", { classe: "alerta" }, "Ainda há pedido desta mesa na chapa."), campo("Gorjeta, em reais (10% sugerido, fica à parte)", "gorjeta", { type: "number", min: "0", step: "0.01", value: String(r2(total * 0.1)), required: false }), campo("Como pagaram", "forma", {}, FORMAS)], "Receber e liberar a mesa", (d) => {
      const nums = ped.map((o) => o.num), g = r2(+d.gorjeta || 0);
      Loja.gravar(Loja.ler().map((o) => nums.includes(o.num) ? { ...o, recebido: Date.now(), forma: d.forma, gorjeta: o.num === nums[0] ? g : 0 } : o)); libera(m.n);
    });
  }
  function telaCaixa(l) {
    const FILAS = [["Pedidos novos", (o) => ["pagar", "pago"].includes(o.status) && !o.mesa, "var(--ketchup)"], ["Saiu para entrega", (o) => o.status === "saiu" && !o.retirada && !o.mesa, "var(--azul)"], ["Esperando no balcão", (o) => o.status === "saiu" && o.retirada && !o.mesa, "var(--verde)"]];
    const cartao = (o) => {
      const acoes = o.status === "saiu" ? [pago(o) ? bt(o.retirada ? "Cliente retirou" : "Marcar entregue", muda(o, "entregue"), "fim") : bt("Receber e entregar", () => cobra(o, "entregue"), "fim")] : [bt("Aceitar e enviar à chapa", muda(o, "preparo"), "vai"), bt("Cancelar", muda(o, "cancelado"), "tira")];
      return el("li", { classe: "cartao" }, el("div", { classe: "cab" }, el("b", {}, `Nº ${o.num}`), el("b", {}, fmt(o.total))), el("div", {}, el("span", { classe: "tipo" }, tipo(o)), el("b", {}, o.nome), o.end && el("small", {}, o.end), o.tel && el("small", {}, `WhatsApp ${o.tel}`), el("small", {}, `Origem: ${o.canal || "balcão"}`)), quando(o),
        el("ul", { classe: "itens" }, o.itens.map((i) => el("li", {}, el("span", {}, el("b", {}, `${i.q}x ${i.nome}`), i.info && el("small", {}, i.info)), el("span", {}, fmt(i.valor))))), dinheiro(o), el("div", { classe: "bts" }, acoes));
    };
    const ocupadas = mesas().filter((m) => m.pessoas);
    const fim = l.filter((o) => !Loja.aberto(o) && !o.mesa && hoje(o.criado)).reverse().slice(0, 8);
    return [el("div", { classe: "bts" }, bt("Novo pedido no balcão", balcao, "vai")),
      el("div", { classe: "filas" }, FILAS.map(([t, f, cor]) => { const x = l.filter(f).sort((a, b) => a.criado - b.criado); return el("section", { classe: "fila", style: `--cor:${cor}` }, el("h2", {}, t, el("span", {}, String(x.length))), el("ul", {}, x.length ? x.map(cartao) : el("li", { classe: "vazio" }, "Nenhum agora"))); })),
      el("section", { classe: "bloco" }, el("h2", {}, "Contas das mesas"), ocupadas.length ? el("ul", { classe: "mesas" }, ocupadas.map((m) => { const ped = contaMesa(l, m.n); return el("li", { classe: "mesa ocupada" }, el("div", { classe: "cab" }, el("b", { classe: "n" }, String(m.n)), el("span", {}, el("b", {}, m.nome), el("small", {}, plural(m.pessoas, "pessoa", "pessoas")))), el("p", { classe: "grande" }, fmt(soma(ped, (o) => o.total))), bt("Fechar conta", () => fecharConta(m), "vai")); })) : el("p", { classe: "vazio" }, "Nenhuma mesa ocupada.")),
      fim.length > 0 && el("section", { classe: "bloco" }, el("h2", {}, "Finalizados hoje"), tabela(["Pedido", "Cliente", "Como", "Pagamento", "Valor"], fim.map((o) => [`Nº ${o.num}`, o.nome, Loja.nomeStatus(o), o.status === "cancelado" ? "Cancelado" : o.forma || o.pag, fmt(o.total)]), [4]))];
  }
  const tabela = (cab, linhas, direita = []) => el("div", { style: "overflow-x:auto" }, el("table", {}, el("thead", {}, el("tr", {}, cab.map((c, i) => el("th", { classe: direita.includes(i) ? "n" : "" }, c)))), el("tbody", {}, linhas.map((r) => el("tr", {}, r.map((c, i) => el("td", { classe: direita.includes(i) ? "n" : "" }, c)))))));

  // ---------- Gestor ----------
  function telaGestor(l) {
    const dia = l.filter((o) => hoje(o.criado)), validos = dia.filter((o) => o.status !== "cancelado"), fat = validos.filter((o) => o.recebido), aberto = validos.filter((o) => !o.recebido);
    const bruto = soma(fat, (o) => o.total), gorj = soma(fat, (o) => o.gorjeta || 0), tm = fat.length ? bruto / fat.length : 0;
    const canais = {}; validos.forEach((o) => { const c = o.canal || "balcão"; (canais[c] = canais[c] || { n: 0, v: 0 }).n++; canais[c].v += o.total; });
    const top = {}; validos.forEach((o) => o.itens.filter((i) => i.grupo === "Lanches").forEach((i) => { top[i.nome] = (top[i.nome] || 0) + i.q; }));
    const base = { 6.3: 0, 10.5: 0 }; let desc = 0;
    validos.forEach((o) => { const bruto = soma(o.itens, (i) => i.valor), f = bruto ? Math.max(0, bruto - (o.desconto || 0)) / bruto : 1; desc += o.desconto || 0; o.itens.forEach((i) => { base[i.aliquota] = (base[i.aliquota] || 0) + i.valor * f; }); });
    const taxas = soma(validos, (o) => o.taxa || 0), forma = {}; fat.forEach((o) => { forma[o.forma] = (forma[o.forma] || 0) + o.total; });
    const carga = (a) => r2(base[a] * a / 100);
    return [el("div", { classe: "numeros" }, el("div", {}, el("b", {}, fmt(bruto)), el("span", {}, "Recebido hoje")), el("div", {}, el("b", {}, String(validos.length)), el("span", {}, `Pedidos, ${plural(aberto.length, "em aberto", "em aberto")}`)), el("div", {}, el("b", {}, fmt(tm)), el("span", {}, "Ticket médio")), el("div", {}, el("b", {}, fmt(gorj)), el("span", {}, "Gorjetas, à parte")), el("div", {}, el("b", {}, String(dia.length - validos.length)), el("span", {}, "Cancelados")), el("div", {}, el("b", {}, String(validos.filter(atrasado).length + validos.filter((o) => !Loja.aberto(o) && (o.hist.entregue || 0) > limite(o)).length)), el("span", {}, "Atrasados"))),
      el("div", { classe: "filas" },
        el("section", { classe: "bloco" }, el("h2", {}, "Por canal de origem"), tabela(["Canal", "Pedidos", "Valor"], Object.entries(canais).map(([c, x]) => [c, String(x.n), fmt(x.v)]), [1, 2])),
        el("section", { classe: "bloco" }, el("h2", {}, "Lanches mais pedidos"), tabela(["Lanche", "Qtd"], Object.entries(top).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, q]) => [n, String(q)]), [1])),
        el("section", { classe: "bloco" }, el("h2", {}, "Formas de pagamento"), tabela(["Forma", "Valor"], Object.entries(forma).map(([f, v]) => [f, fmt(v)]), [1]))),
      el("section", { classe: "bloco" }, el("h2", {}, "Visão fiscal do dia (reforma 2027)"),
        tabela(["Enquadramento", "Base", "Alíquota CBS+IBS", "Carga estimada"], [["Preparado na casa, sem álcool", fmt(r2(base[6.3])), "6,30%", fmt(carga(6.3))], ["Demais itens (industrializados, bebida alcoólica)", fmt(r2(base[10.5])), "10,50%", fmt(carga(10.5))]], [1, 2, 3]),
        el("p", { style: "color:var(--mute);font-size:.95rem" }, `Descontos já abatidos da base: ${fmt(desc)}. Taxa de entrega (${fmt(taxas)}) e gorjetas (${fmt(gorj)}) ficam fora da base dos itens. Valores de apoio à gestão: a emissão da nota é feita pelo provedor fiscal da casa.`))];
  }

  // ---------- telas e navegação ----------
  const TELAS = { garcom: ["Garçom", telaGarcom], chapeiro: ["Chapeiro", telaChapeiro], caixa: ["Caixa", telaCaixa], gestor: ["Gestor", telaGestor] };
  let atual = "garcom"; try { atual = TELAS[sessionStorage.getItem("area")] ? sessionStorage.getItem("area") : url.get("area") in TELAS ? url.get("area") : "garcom"; } catch { /* sem armazenamento */ }
  const nav = document.querySelector("nav");
  function desenha() {
    const l = Loja.ler();
    const sel = (k) => ({ garcom: l.filter((o) => o.mesa && o.status === "saiu").length, chapeiro: l.filter((o) => o.status === "preparo").length, caixa: l.filter((o) => ["pagar", "pago"].includes(o.status) && !o.mesa).length, gestor: 0 })[k];
    nav.replaceChildren(...Object.entries(TELAS).map(([k, [t]]) => el("button", { type: "button", ...(k === atual ? { "aria-current": "page" } : {}), onclick: () => { atual = k; try { sessionStorage.setItem("area", k); } catch { /* sem armazenamento */ } desenha(); } }, t, sel(k) > 0 && el("i", {}, String(sel(k))))));
    $("#tela").replaceChildren(...[el("h1", { style: "font-size:1.6rem" }, TELAS[atual][0]), TELAS[atual][1](l)].flat(3).filter(Boolean));
  }
  const relogio = () => { $("#relogio").textContent = new Date().toLocaleString("pt-BR", { weekday: "short", hour: "2-digit", minute: "2-digit" }); };
  let vistos = Math.max(0, ...Loja.ler().map((o) => o.num));
  addEventListener("loja", () => { const n = Math.max(0, ...Loja.ler().map((o) => o.num)); if (n > vistos) { const o = Loja.achar(n); if (o && !o.interno) avisar(`Pedido novo do site: nº ${n}`); } vistos = n; if (!jan.open) desenha(); });
  setInterval(() => { relogio(); if (!jan.open) desenha(); }, 30000); relogio();

  // ---------- demonstração ----------
  const SEMENTE = () => {
    const t = Date.now(), M = (min) => t - min * MIN, linhas = (...c) => c.map(linhaDe), P = (extra, itens, min, hist) => { const it = linhas(...itens), criado = M(min); return { num: 0, criado, status: "pago", hist: { pagar: criado, pago: criado, ...hist }, itens: it, desconto: 0, motivo: "", taxa: 0, textoTaxa: "", gorjeta: 0, total: r2(soma(it, (i) => i.valor)), online: false, tel: "", end: "", ref: "", tempo: "20 a 35 min", retirada: true, pag: "Pagar na retirada", ...extra }; };
    const L = (id, q = 1, o = {}) => ({ k: "l", id, q, ...o }), A = (id, q = 1) => ({ k: "a", id, q }), B = (id, q = 1) => ({ k: "b", id, q });
    const ped = [
      P({ canal: "salão", interno: true, mesa: 3, nome: "Mesa 3", status: "entregue", recebido: 0, hist: {} }, [L("brasa", 2, { ponto: "ao ponto" }), A("batata"), B("refri-lata", 2)], 70, { preparo: M(68), saiu: M(55), entregue: M(52) }),
      P({ canal: "salão", interno: true, mesa: 3, nome: "Mesa 3", status: "preparo" }, [L("brasa", 1, { ponto: "bem passada" }), B("milkshake")], 6, { preparo: M(5) }),
      P({ canal: "salão", interno: true, mesa: 5, nome: "Mesa 5", status: "saiu" }, [L("bacon", 2, { ponto: "ao ponto", duplo: true })], 22, { preparo: M(21), saiu: M(2) }),
      P({ canal: "cardápio digital", nome: "Marina Alves", tel: "13999990001", retirada: false, end: "Rua das Flores, 120, Centro", tempo: "30 a 45 min", pag: "Pix na entrega", taxa: 5, total: 0 }, [L("brasa"), A("batata-cheddar"), B("suco")], 4, {}),
      P({ canal: "cardápio digital", nome: "Rafael Souza", tel: "13999990002", retirada: true, tempo: "20 a 30 min", pag: "Cartão na retirada", status: "preparo" }, [L("bacon", 1, { ponto: "ao ponto" }), L("brasa", 1, { ponto: "ao ponto" })], 15, { preparo: M(13) }),
      P({ canal: "cardápio digital", nome: "Camila Prado", tel: "13999990003", retirada: false, end: "Av. do Lago, 900, Parque do Lago", tempo: "45 a 60 min", pag: "Dinheiro, troco para R$ 100 na entrega", taxa: 12, status: "saiu" }, [L("brasa", 2, { ponto: "ao ponto" }), A("aneis"), B("cerveja", 2)], 38, { preparo: M(36), saiu: M(12) }),
      P({ canal: "balcão", interno: true, nome: "Seu Carlos", status: "entregue", recebido: M(95), forma: "Dinheiro" }, [L("brasa"), B("refri-lata")], 100, { preparo: M(98), saiu: M(90), entregue: M(88) })
    ];
    ped.forEach((o, i) => { o.num = 101 + i; o.total = r2(soma(o.itens, (x) => x.valor) + (o.taxa || 0)); });
    return ped;
  };
  const exemplos = () => { Loja.gravar(SEMENTE()); Loja.casa((c) => { c.mesas = MESAS0(); Object.assign(c.mesas[2], { nome: "Família Prado", pessoas: 4, desde: Date.now() - 75 * MIN }); Object.assign(c.mesas[4], { nome: "Dois amigos", pessoas: 2, desde: Date.now() - 25 * MIN }); }); vistos = 110; desenha(); };
  $("#reinicia").addEventListener("click", () => { if (confirm("Voltar aos pedidos e mesas de exemplo?")) exemplos(); });
  $("#esvazia").addEventListener("click", () => { if (confirm("Apagar os pedidos e deixar as mesas livres?")) { Loja.gravar([]); Loja.casa((c) => { c.mesas = MESAS0(); }); desenha(); } });
  $("#simula").addEventListener("click", () => {
    const sorteio = (v) => v[Math.floor(Math.random() * v.length)], ret = Math.random() < .4, b = sorteio(CONFIG.bairros);
    const car = [{ k: "l", id: sorteio(LANCHES).id, q: 1, ponto: "ao ponto" }, { k: "b", id: sorteio(BEBIDAS).id, q: 1 }];
    const p = criar({ canal: CONFIG.canal, nome: sorteio(["Bruno Lima", "Ana Teixeira", "Paulo Reis", "Livia Mota"]), tel: "13999990010", retirada: ret, end: ret ? "" : `Rua do Exemplo, ${Math.floor(Math.random() * 400)}, ${b.nome}`, tempo: ret ? "20 a 30 min" : b.tempo, taxa: ret ? 0 : b.taxa, pag: ret ? "Pix na retirada" : "Cartão na entrega" }, car);
    Loja.gravar(Loja.ler().map((o) => o.num === p.num ? { ...o, total: r2(o.total + (o.taxa || 0)) } : o));
  });
  if (!Loja.ler().length && !Loja.casa().mesas) exemplos(); else if (!Loja.casa().mesas) Loja.casa((c) => { c.mesas = MESAS0(); });
  desenha();
})();
