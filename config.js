// DADOS DA HAMBURGUERIA: é só trocar aqui. O cardápio fica em cardapio.js
window.CONFIG = {
  nome: "Brasa Burger",
  titulo: "hambúrguer na chapa",
  cidade: "Sua cidade",
  endereco: "Rua do Exemplo, 123",
  whatsapp: "",          // só números, com 55 e DDD. Vazio = modo demonstração
  dias: [0, 2, 3, 4, 5, 6], // dias que abre: 0 domingo, 1 segunda ... 6 sábado
  diasTexto: "Terça a domingo",
  abre: "18:00",
  fecha: "23:30",
  // Entrega: uma linha por bairro. Lista vazia ([]) = taxa única para todos, a de "taxa"
  bairros: [
    { nome: "Centro", taxa: 5, tempo: "30 a 45 min" },
    { nome: "Jardim das Flores", taxa: 7, tempo: "35 a 50 min" },
    { nome: "Vila Nova", taxa: 9, tempo: "40 a 55 min" },
    { nome: "Parque do Lago", taxa: 12, tempo: "45 a 60 min" }
  ],
  taxa: 7,               // usada só quando a lista de bairros está vazia
  pedidoMinimo: 30,      // em reais, só para entrega. 0 = sem mínimo
  gratisAcima: 120,      // entrega grátis a partir deste valor. 0 = nunca
  tempo: "35 a 50 min",
  // Cupons: tipo "porcento", "valor" (reais) ou "entrega" (grátis). primeira = só na primeira compra (sem servidor, a casa confere); minimo = valor do pedido
  cupons: [
    { codigo: "PRIMEIRA10", tipo: "porcento", valor: 10, primeira: true, texto: "10% de desconto na primeira compra" },
    { codigo: "LEVAGRATIS", tipo: "entrega", minimo: 70, texto: "Entrega grátis neste pedido" }
  ],
  canal: "cardápio digital", // origem gravada em todo pedido (exigência fiscal 2027)
  sistema: true,         // demonstração: o pedido entra no sistema da casa (sistema/)
  demo: true             // false tira o aviso de demonstração
};
