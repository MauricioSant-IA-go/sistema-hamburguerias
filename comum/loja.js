// Pedidos da loja: gravação, situação, linha do tempo, pagamento, "Meus pedidos" e selos de fidelidade.
// Na demonstração tudo fica guardado só neste navegador. No site de um cliente, as funções ler e gravar
// passam a falar com o servidor da pizzaria; o resto continua igual. O painel (painel/) usa este mesmo arquivo.
(() => {
  const ORDEM = ["pagar", "pago", "preparo", "saiu", "entregue"];
  const Loja = {
    ORDEM, chave: "",
    abre(nome) { Loja.chave = "loja:" + nome; return Loja; },
    ler() { try { return JSON.parse(localStorage.getItem(Loja.chave)) || []; } catch { return []; } },
    gravar(l) { try { localStorage.setItem(Loja.chave, JSON.stringify(l.slice(-120))); } catch { /* sem armazenamento */ } dispatchEvent(new Event("loja")); },
    achar: (num) => Loja.ler().find((o) => o.num === num),
    novo(o) {
      const l = Loja.ler(), agora = Date.now(), status = o.online ? "pagar" : "pago";
      const p = { ...o, num: Math.max(100, ...l.map((x) => x.num)) + 1, criado: agora, status, hist: { pagar: agora, ...(o.online ? {} : { pago: agora }) } };
      Loja.gravar([...l, p]); return p;
    },
    mudar(num, status) {
      Loja.editar(num, (o) => { if (o.status === status) return; o.status = status; o.hist[status] = Date.now(); if (status === "entregue" && !o.mesa) o.recebido = o.recebido || Date.now(); });
    },
    editar(num, fn) { const l = Loja.ler(), o = l.find((x) => x.num === num); if (o) { fn(o); Loja.gravar(l); } return o; },
    // dados internos da casa (mesas, reservas, estoque, notas): só o painel usa; o site só acrescenta reservas
    casa(fn) { const k = Loja.chave + ":casa"; let c; try { c = JSON.parse(localStorage.getItem(k)) || {}; } catch { c = {}; } if (fn) { fn(c); try { localStorage.setItem(k, JSON.stringify(c)); } catch { /* sem armazenamento */ } dispatchEvent(new Event("loja")); } return c; },
    // preparo: uma marca de forno e outra de pronta para cada linha de pizza
    pizzas: (o) => o.itens.map((i, k) => ({ i, k, c: o.carrinho?.[k], p: o.prep?.[k] || {} })).filter((x) => x.i.grupo !== "Bebidas"),
    pronto: (o) => Loja.pizzas(o).every((x) => x.p.pronta), noForno: (o) => Loja.pizzas(o).some((x) => x.p.forno),
    etapas: (o) => ["Pedido recebido", o.online ? "Pagamento confirmado" : o.retirada ? "Pagamento no balcão" : "Pagamento na entrega", o.status !== "preparo" ? "Pedido aceito, em preparo" : Loja.pronto(o) ? "Pizza pronta" : Loja.noForno(o) ? "No forno a lenha" : "Pedido aceito, em preparo", o.retirada ? "Pronto para retirar" : "Saiu para entrega", o.retirada ? "Retirado" : "Entregue"],
    nomeStatus: (o) => ({ pagar: "Aguardando pagamento", pago: o.online ? "Pagamento confirmado" : "Pedido recebido", preparo: "Em preparo", saiu: o.retirada ? "Pronto para retirar" : "Saiu para entrega", entregue: o.mesa ? `Na mesa ${o.mesa}` : o.retirada ? "Retirado" : "Entregue", cancelado: "Cancelado" })[o.status],
    aberto: (o) => !["entregue", "cancelado"].includes(o.status),
    hora: (t) => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
    previsao(o) { const m = (o.tempo || "").match(/\d+/g); return m ? `entre ${Loja.hora(o.criado + m[0] * 6e4)} e ${Loja.hora(o.criado + (m[1] || m[0]) * 6e4)}` : ""; },
    // selos de teste, só para mostrar a cartela cheia na demonstração
    brinde(n) { try { if (n) localStorage.setItem(Loja.chave + ":brinde", Loja.brinde() + n); return +localStorage.getItem(Loja.chave + ":brinde") || 0; } catch { return 0; } },
    // um selo por pizza entregue, menos os selos já trocados
    selos: () => Loja.ler().reduce((s, o) => s + (o.exemplo || o.interno || o.status === "cancelado" ? 0 : (o.status === "entregue" ? o.pizzas : 0) - (o.selosUsados || 0)), Loja.brinde())
  };
  addEventListener("storage", (e) => { if (e.key === Loja.chave || e.key === Loja.chave + ":casa") dispatchEvent(new Event("loja")); });
  window.Loja = Loja;

  // ---------- telas do cliente ----------
  Loja.telas = ({ cfg, el, fmt, janela, fechar, avisar, enviar, repetir }) => {
    const dAcomp = janela("j-acomp", "Acompanhar pedido"), dPagar = janela("j-pagar", "Pagamento"), dConta = janela("j-conta", "Meus pedidos");
    let atual = 0; const vistos = {};
    const meus = () => Loja.ler().filter((o) => !o.exemplo && !o.interno);
    const painel = () => el("a", { classe: "botao vazado", target: "_blank", href: `${Loja.pasta}painel/index.html?${new URLSearchParams({ nome: cfg.nome })}` }, "Ver o painel da pizzaria");

    function linhaDoTempo(o) {
      const n = Loja.ORDEM.indexOf(o.status);
      return el("ol", { classe: "passos" }, Loja.etapas(o).map((t, i) => { const h = o.hist[Loja.ORDEM[i]];
        return el("li", { classe: i < n || n === 4 ? "ok" : i === n ? "atual" : "", ...(i === n ? { "aria-current": "step" } : {}) }, el("b", {}, i === 1 && o.status === "pagar" ? "Aguardando pagamento" : t), i <= n && h && el("small", {}, Loja.hora(h))); }));
    }
    function desenhaAcomp() {
      const o = Loja.achar(atual); if (!o) { dAcomp.close(); return; }
      const prev = Loja.previsao(o);
      dAcomp.replaceChildren(fechar(dAcomp), el("div", { classe: "corpo" }, el("h2", {}, `Pedido ${o.num}`),
        o.status === "cancelado" ? el("p", { classe: "falta" }, "Pedido cancelado. Se tiver dúvida, fale com a pizzaria pelo WhatsApp.") : linhaDoTempo(o),
        Loja.aberto(o) && prev && el("p", { classe: "previsao" }, el("b", {}, o.retirada ? "Pronto para retirar " : "Previsão de entrega "), prev),
        o.status === "pagar" && el("div", { classe: "pendente" }, el("p", {}, el("b", {}, "Este pedido ainda não foi pago. "), "A pizza entra no forno depois da confirmação. O pedido não é cancelado sozinho: se o Pix vencer, gere outro."),
          el("button", { classe: "botao", type: "button", onclick: () => pagar(o.num) }, "Pagar agora")),
        el("ul", { classe: "itens simples" }, o.itens.map((i) => el("li", {}, el("div", {}, el("b", {}, `${i.q}x ${i.nome}`), i.info && el("small", {}, i.info)), el("span", {}, fmt(i.valor))))),
        el("dl", { classe: "contas" }, o.desconto > 0 && [el("dt", {}, o.motivo), el("dd", {}, `− ${fmt(o.desconto)}`)], !o.retirada && [el("dt", {}, "Entrega"), el("dd", {}, o.textoTaxa)], el("dt", { classe: "tot" }, "Total"), el("dd", { classe: "tot" }, fmt(o.total))),
        el("p", {}, o.retirada ? `Retirada em ${cfg.endereco}` : `Entrega em ${o.end}`, el("br"), `Pagamento: ${o.pag}`),
        el("div", { classe: "pares" }, el("button", { classe: "botao vazado", type: "button", onclick: () => enviar(o.texto) }, "Falar no WhatsApp"), el("button", { classe: "botao vazado", type: "button", onclick: conta }, "Meus pedidos"), cfg.demo && painel()),
        cfg.demo && el("p", { classe: "contem" }, "Demonstração: abra o painel, mude a situação do pedido e veja esta tela mudar sozinha.")));
    }
    function acompanhar(num) { atual = num; desenhaAcomp(); dConta.close(); if (!dAcomp.open) dAcomp.showModal(); }

    // Nenhum dado de cartão é pedido aqui: no site real esta etapa abre a página segura do meio de pagamento da pizzaria.
    function pagar(num) {
      const o = Loja.achar(num); if (!o) return;
      dPagar.replaceChildren(fechar(dPagar), el("div", { classe: "corpo" }, el("h2", {}, "Pagamento"), el("p", { classe: "valorzao" }, fmt(o.total)),
        el("p", {}, `Pedido nº ${o.num}, ${o.pag}.`),
        el("div", { classe: "pendente" }, el("p", {}, el("b", {}, "Pagamento de demonstração. "), "Nada é cobrado e nenhum dado de cartão é pedido. No site da sua pizzaria, aqui abre o Pix ou o cartão pela conta de pagamento da própria casa.")),
        el("button", { classe: "botao", type: "button", onclick: () => { Loja.mudar(num, "pago"); dPagar.close(); avisar("Pagamento confirmado"); acompanhar(num); } }, "Simular pagamento aprovado"),
        el("button", { classe: "botao vazado", type: "button", onclick: () => { dPagar.close(); acompanhar(num); } }, "Pagar depois")));
      if (!dPagar.open) dPagar.showModal();
    }

    function cartela() {
      const f = cfg.fidelidade; if (!f) return null;
      const n = Math.max(0, Loja.selos()), cheios = Math.min(n, f.selos);
      return el("div", { classe: "cartela" }, el("b", {}, n >= f.selos ? `Cartela completa: ${fmt(f.premio)} de desconto` : `${cheios} de ${f.selos} selos`),
        el("div", { classe: "selos", "aria-hidden": "true" }, Array.from({ length: f.selos }, (_, i) => el("i", { classe: i < cheios ? "on" : "" }))),
        el("p", {}, n >= f.selos ? "Use no próximo pedido, na tela de fechar a compra." : `Cada pizza entregue vale um selo. Com ${f.selos}, você ganha ${fmt(f.premio)} de desconto.`),
        cfg.demo && n < f.selos && el("button", { classe: "elo", type: "button", onclick: () => { Loja.brinde(f.selos - n); dispatchEvent(new Event("loja")); } }, "Testar com a cartela cheia"));
    }
    function desenhaConta() {
      const l = meus().reverse();
      dConta.replaceChildren(fechar(dConta), el("div", { classe: "corpo" }, el("h2", {}, "Meus pedidos"), cartela(),
        !l.length && el("p", {}, "Você ainda não fez pedidos por aqui."),
        el("ul", { classe: "historico" }, l.map((o) => el("li", {}, el("div", {}, el("b", {}, `Nº ${o.num}`), el("span", { classe: "situacao", "data-s": o.status }, Loja.nomeStatus(o))),
          el("p", {}, o.itens.map((i) => `${i.q}x ${i.nome}`).join(", ")), el("p", {}, `${new Date(o.criado).toLocaleDateString("pt-BR")}, ${fmt(o.total)}`),
          el("div", { classe: "pares" }, o.status === "pagar" && el("button", { classe: "botao", type: "button", onclick: () => pagar(o.num) }, "Pagar"),
            el("button", { classe: "botao vazado", type: "button", onclick: () => acompanhar(o.num) }, "Acompanhar"),
            el("button", { classe: "botao vazado", type: "button", onclick: () => { dConta.close(); dAcomp.close(); repetir(o); } }, "Pedir de novo")))))));
    }
    function conta() { desenhaConta(); dAcomp.close(); if (!dConta.open) dConta.showModal(); }
    meus().forEach((o) => { vistos[o.num] = o.status; });
    addEventListener("loja", () => {
      meus().forEach((o) => { if (vistos[o.num] && vistos[o.num] !== o.status && o.status !== "pago") avisar(`Pedido nº ${o.num}: ${Loja.nomeStatus(o).toLowerCase()}`); vistos[o.num] = o.status; });
      if (dAcomp.open) desenhaAcomp(); if (dConta.open) desenhaConta();
    });
    return { acompanhar, pagar, conta, emAberto: () => meus().filter(Loja.aberto).pop() };
  };
})();
