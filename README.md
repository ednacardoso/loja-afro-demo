# Casa Pemba: loja de artigos de Umbanda e Candomblé

Site estático (HTML + CSS + JS), sem build e sem bibliotecas. Basta abrir o `index.html` no navegador. Só as fontes vêm da internet (Google Fonts).

O nome é provisório. Pemba é o giz usado nos rituais, e as figuras do site são formadas por grãos que lembram o pó dela.

## O que tem

- Exu, Preto Velho e Oxalá formados por grãos, que se juntam e se espalham conforme a rolagem. A página vai da meia-noite ao dia claro, e Exu vem primeiro porque é saudado primeiro
- Vela ao lado do mouse, que ilumina as figuras, muda de cor em cada seção e vai gastando até o rodapé. No celular, fica no canto da tela e vai até o toque
- Prateleira de produtos com filtro
- "Monte a sua guia": as contas mudam de cor conforme a tradição e o orixá ou a entidade
- Pedido que monta a mensagem do WhatsApp, e botões que identificam de onde veio cada contato
- Sem movimento contínuo para quem configurou o sistema para reduzir animações, e botão no rodapé para apagar a vela

## Antes de publicar

1. Número do WhatsApp: constante `WHATSAPP` no começo de `assets/js/main.js`, e o número escrito no rodapé do `index.html`
2. Nome, endereço e horário no `index.html`
3. Pedir a alguém com fundamento na religião que revise as figuras, as saudações, os textos, as dúvidas e as cores das guias (lista `SANTOS` em `assets/js/main.js`). As cores mudam de uma casa para outra
4. Conferir se a loja vende mesmo cada produto e faz entrega
5. Apagar a linha `noindex` no topo do `index.html` para o site aparecer no Google

## Como mudar a animação

- Cada `<div class="vitrine" data-entidade="...">` do `index.html` é o lugar onde a figura se forma. Opções: `exu`, `preto-velho` e `oxala`
- `data-vela` na seção define a cor da vela do mouse: `exu` (vermelha e preta), `almas` (branca e preta) ou `branca`
- O desenho e a luz de cada figura ficam em `FIGURAS`, no `assets/js/entidades.js`
