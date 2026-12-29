// CARDÁPIO: edite aqui lanches, preços e extras. A ordem de "ing" é a ordem em que os ingredientes caem no prato (de baixo para cima).
// Campos fiscais (reforma tributária 2027), que não aparecem para o cliente: preparadoNaCasa e bebidaAlcoolica.
// Preparado na casa e sem álcool = 6,30% (CBS+IBS). Qualquer outro caso = 10,50%.
window.LANCHES = [
  { id: "classico", nome: "Clássico da Casa", grupo: "Clássicos", preco: 29.9, desc: "Carne na chapa, queijo cheddar, alface, tomate e molho da casa.", contem: "glúten, leite, ovos e mostarda", frase: "O que a gente faria para a família inteira.", ponto: true, ing: ["paoBase", "molho", "alface", "tomate", "carne", "queijo", "paoTopo"], preparadoNaCasa: true, bebidaAlcoolica: false },
  { id: "cheese", nome: "Cheeseburger", grupo: "Clássicos", preco: 27.9, desc: "Carne, cheddar derretido, picles e cebola roxa.", contem: "glúten e leite", frase: "Simples, quente e com queijo de verdade.", ponto: true, ing: ["paoBase", "molho", "carne", "queijo", "picles", "cebolaRoxa", "paoTopo"], preparadoNaCasa: true, bebidaAlcoolica: false },
  { id: "brasa", nome: "Brasa Completo", grupo: "Clássicos", preco: 38.9, desc: "Carne na chapa, cheddar, bacon crocante, tomate, cebola roxa e alface.", contem: "glúten e leite", frase: "O lanche da casa, montado na hora.", ponto: true, ing: ["paoBase", "carne", "queijo", "bacon", "tomate", "cebolaRoxa", "alface", "paoTopo"], preparadoNaCasa: true, bebidaAlcoolica: false },
  { id: "bacon", nome: "X-Bacon", grupo: "Clássicos", preco: 34.9, desc: "Carne, cheddar, bacon crocante, alface e molho da casa.", contem: "glúten e leite", frase: "O bacon entra por último, para ficar crocante.", ponto: true, ing: ["paoBase", "molho", "alface", "carne", "queijo", "bacon", "paoTopo"], preparadoNaCasa: true, bebidaAlcoolica: false },
  { id: "smash", nome: "Smash Duplo", grupo: "Smash", preco: 36.9, desc: "Duas carnes prensadas na chapa, duas fatias de cheddar, picles e cebola roxa.", contem: "glúten e leite", frase: "Carne fina, borda crocante e queijo escorrendo.", ponto: false, duplo: false, ing: ["paoBase", "molho", "picles", "carne", "queijo", "carne", "queijo", "cebolaRoxa", "paoTopo"], preparadoNaCasa: true, bebidaAlcoolica: false },
  { id: "smash-bacon", nome: "Smash Bacon", grupo: "Smash", preco: 39.9, desc: "Duas carnes prensadas, cheddar, bacon e maionese da casa.", contem: "glúten, leite e ovos", frase: "O smash com bacon por cima de tudo.", ponto: false, duplo: false, ing: ["paoBase", "maionese", "carne", "queijo", "carne", "queijo", "bacon", "paoTopo"], preparadoNaCasa: true, bebidaAlcoolica: false },
  { id: "brasa-ovo", nome: "Brasa com Ovo", grupo: "Artesanais", preco: 38.9, desc: "Carne alta, cheddar, bacon, ovo frito, alface e tomate.", contem: "glúten, leite e ovos", frase: "Para quem tem fome de verdade.", ponto: true, ing: ["paoBase", "alface", "tomate", "carne", "queijo", "bacon", "ovo", "paoTopo"], preparadoNaCasa: true, bebidaAlcoolica: false },
  { id: "cogumelo", nome: "Cogumelo e Cebola", grupo: "Artesanais", preco: 41.9, desc: "Carne, cheddar, cogumelos na manteiga, cebola caramelizada e rúcula.", contem: "glúten e leite", frase: "Doce da cebola, fundo da manteiga, folha fresca por baixo.", ponto: true, ing: ["paoBase", "rucula", "carne", "queijo", "cogumelo", "cebolaCaramelizada", "paoTopo"], preparadoNaCasa: true, bebidaAlcoolica: false },
  { id: "crocante", nome: "Crocante de Frango", grupo: "Frango e verde", preco: 33.9, desc: "Filé de frango empanado, cheddar, alface, tomate e maionese.", contem: "glúten, leite e ovos", frase: "Empanado na hora, sem esperar esfriar.", ponto: false, duplo: false, ing: ["paoBase", "maionese", "alface", "frango", "queijo", "tomate", "paoTopo"], preparadoNaCasa: true, bebidaAlcoolica: false },
  { id: "horta", nome: "Horta", grupo: "Frango e verde", preco: 35.9, desc: "Burger de grão-de-bico, cheddar, rúcula, tomate e cebola roxa.", contem: "glúten e leite", frase: "Sem carne, com bastante sabor.", ponto: false, duplo: false, ing: ["paoBase", "molho", "rucula", "tomate", "burguerVeg", "queijo", "cebolaRoxa", "paoTopo"], preparadoNaCasa: true, bebidaAlcoolica: false }
];
// Preço a mais para o lanche duplo (só nos lanches que aceitam: "duplo" diferente de false)
window.DUPLO = 11;
window.PONTOS = ["mal passada", "ao ponto", "bem passada"];
window.EXTRAS = [
  { id: "bacon", nome: "Bacon", preco: 6 },
  { id: "queijo", nome: "Cheddar extra", preco: 4 },
  { id: "ovo", nome: "Ovo", preco: 3 },
  { id: "cebolaCaramelizada", nome: "Cebola caramelizada", preco: 3 },
  { id: "picles", nome: "Picles", preco: 2 }
];
window.ACOMP = [
  { id: "batata", nome: "Batata frita", preco: 17.9, preparadoNaCasa: true, bebidaAlcoolica: false },
  { id: "aneis", nome: "Anéis de cebola", preco: 19.9, preparadoNaCasa: true, bebidaAlcoolica: false },
  { id: "batata-cheddar", nome: "Batata com cheddar e bacon", preco: 24.9, preparadoNaCasa: true, bebidaAlcoolica: false }
];
window.BEBIDAS = [
  { id: "refri-lata", nome: "Refrigerante lata", preco: 7, preparadoNaCasa: false, bebidaAlcoolica: false },
  { id: "suco", nome: "Suco natural 500 ml", preco: 11, preparadoNaCasa: true, bebidaAlcoolica: false },
  { id: "milkshake", nome: "Milkshake de chocolate", preco: 19.9, preparadoNaCasa: true, bebidaAlcoolica: false },
  { id: "cerveja", nome: "Cerveja long neck", preco: 12, preparadoNaCasa: false, bebidaAlcoolica: true }
];
// Alíquota combinada (CBS+IBS) pelo regime da reforma: serve para o cadastro e o painel, não para o cliente
window.aliquota = (item) => (item.preparadoNaCasa && !item.bebidaAlcoolica ? 6.3 : 10.5);
