# Dose: o design system da FarmaSousa

Vitrine navegável: `/design-system.html` (fora do índice do Google). Tokens: `src/styles/tokens.css`. Componentes e seções: `src/styles/app.css`.

## Ideia

Tudo nasce da cápsula do logo: uma metade verde, uma metade de vidro e os grânulos que ela carrega. Quatro traços se repetem no site inteiro:

| Traço | Onde aparece |
|---|---|
| **Cápsula** | Botões, chips, status, abas, navegação. O botão principal (`.cap-btn`) tem duas metades: ícone num círculo e rótulo. |
| **A cruz** | O "+" do logo (`.plus`) aparece em ícones e vira o "x" do acordeão. Os rótulos de seção são só texto. |
| **Grânulos** | Textura de pontos nos fundos de cor (Farmácia Popular, CTA final) e na cena 3D do hero. |
| **Ao vivo** | Status aberto/fechado, relógio de Cabaceiras, régua do dia e fachada de dia ou de noite seguem o horário real (`src/data.ts`). Feriados entram em `SPECIAL_HOURS` e o aviso da seção de horário em `SPECIAL_NOTICE`, que some sozinho depois da data `until`. |

## Cores

| Token | Hex | Uso | Contraste |
|---|---|---|---|
| `--green-500` Verde Cápsula | `#27C58B` | Fundo de CTA e superfícies | navy por cima 7,4:1 |
| `--green-700` Verde Texto | `#0B7F55` | Verde para texto sobre claro | 5,0:1 no branco, 4,7:1 no papel |
| `--navy-900` Navy Noite | `#0B1F3A` | Tinta principal | 15,4:1 no papel |
| `--navy-700` Navy Sousa | `#0E3E7C` | Foco, marca | branco por cima 10,5:1 |
| `--red-600` Vermelho Toldo | `#C6242B` | **Só** Farmácia Popular e toldo | branco por cima 5,7:1 |
| `--sun-400` Sol do Cariri | `#FFC83D` | Estrelas, marcador "agora" | navy por cima 10,7:1 |
| `--paper` | `#F6F7F4` | Fundo do site | |
| `--ink-2` | `#3D4E66` | Texto secundário | 7,9:1 no papel |
| `--ink-3` | `#5C6B80` | Legendas e metadados | 5,0:1 no papel |

## Tipografia

Uma família só: **Poppins** (a do logo), servida localmente pelo `@fontsource`. Títulos em peso 400 com espaçamento negativo (`-0.05em` no display, `-0.035em` nos títulos); 500 para rótulos e botões. Escala fluida de `--fs-12` a `--fs-display`; no celular os tamanhos grandes são um pouco menores (ver Celular). **Nunca abaixo de 12 px.**

## Forma

Raios `10 / 14 / 20 / 28 / 40 / pill`. Sombras `shadow-1` (status), `shadow-2` (hover, etapa ativa), `shadow-3` (celular, menu) e `shadow-green` (só o CTA verde).

## Movimento

Regras de [emilkowalski/skills](https://github.com/emilkowalski/skills):

- Curvas: `ease-out (.23,1,.32,1)` padrão; `ease-in-out (.77,0,.175,1)` para mover o que já está na tela; `drawer (.32,.72,0,1)` para folhas; `expo (.16,1,.3,1)` para revelações; `flip (.22,1,.36,1)` para a troca de palavras. Nunca ease-in.
- Durações: press 140 ms, hover 200 ms, ui 240 ms, panel 420 ms, reveal 900 ms. Interface sempre abaixo de 300 ms; sair é mais rápido que entrar.
- Entradas de `opacity 0` + `y 16px` ou `scale(.95)`, nunca de zero. Cascatas de 30 a 80 ms.
- Botão afunda para `scale(0.97)`. Hover só com mouse (`@media (hover: hover) and (pointer: fine)`).
- Só `transform` e `opacity`. Nada de `transition: all`.
- Movimento reduzido: mantém o fade, tira deslocamentos, desliga o 3D e o marquee.
- Entre seções não há corte seco. O fundo da página é uma camada fixa que troca de cor com a rolagem (`pageColors` em `src/fx/motion.ts`): cada seção diz a cor em `data-bg` e a mistura acontece enquanto a borda sobe de 95% a 50% da tela. Entre duas cores fortes (vermelho → menta) o fundo passa pelo papel no meio. A cena 3D do hero e o brilho atrás dela somem aos poucos nos últimos 220 px: depois de rolar, a tela presa do hero termina um pouco acima do pé da janela, e qualquer cor que chegasse até a borda virava uma linha antes dos serviços.
- A cor que domina a tela vira `html[data-tone]`. No vermelho, o que ainda aparece por cima acompanha: logos e textos cinza ficam brancos, a barra fica branca sólida e os botões de ação ficam azul-tinta. Os cartões da lista do Farmácia Popular são vermelho mais fundo (tom sobre tom). A cor da barra do navegador no celular (`theme-color`) também segue o tom.
- Abertura (a da versão anterior, com a cápsula da hero): num estúdio claro, a cápsula de vidro fechada (tampa menta, corpo de vidro com grãos) carrega com o logo, a barra e a contagem. Em 100% as metades se afastam e abrem uma janela em forma de pílula que mostra o site ao vivo lá dentro, com o nome FarmaSousa subindo no meio; a janela cresce até a tela inteira e as metades saem pelas bordas (≈2,8 s; `.preloader` em app.css, `src/ui/preloader.ts`; as metades são renders da cena 3D por `scripts/render-preloader-capsule.mjs`). A contagem só chega a 100% com a cena 3D do hero pronta (teto de 9 s; sem 3D no aparelho, não espera): a cena monta durante a abertura, desenha o primeiro quadro e fica parada até ela acabar. Enquanto carrega, a página não rola e não dá para pular; clique, toque ou tecla só aceleram a abertura já em curso. Uma vez por sessão; some com movimento reduzido. A página já está pintada por baixo, então o LCP não espera, e a janela se move por transform (CLS 0).
- Hero (o desenho da versão anterior): a cápsula de vidro 3D em cima, o nome FarmaSousa bem grande, e embaixo o status, a frase, o botão do WhatsApp e o telefone. Acima do header, a barra de cima da versão anterior: aberto ou fechado agora, entrega grátis, telefone e endereço; o header flutuante começa logo abaixo dela e sobe junto quando ela sai da tela.
- Os itens do hero entram por uma fenda (`clip-path` de baixo para cima), não pela opacidade: o texto nunca fica meio transparente, e o contraste continua certo mesmo se o Lighthouse medir no meio da entrada.
- Aviso de cookies (`.consent`, `src/ui/consent.ts`): cartão branco pequeno no canto de baixo à esquerda (no celular, na largura da tela, logo acima da barra do WhatsApp), com um texto curto (essenciais sempre, medição só com permissão), "Recusar" em contorno e "Aceitar" em verde. Entra de `y 16px` 0,9 s depois da abertura e só aparece até a pessoa escolher; o link "Cookies" do rodapé abre de novo, e "Saiba mais" leva a `/privacidade`.
- Página de Política de Privacidade e Cookies (`privacidade.html`): coluna de leitura de 720 px no papel, eyebrow verde, título leve, seções com `h2` de peso 500, tabela de cookies num cartão branco (rola de lado no celular) e o mesmo rodapé de créditos do site. Sem abertura nem 3D.
- Header sempre fixo. Barra de progresso de 3 px no topo e botão de voltar ao topo com anel de progresso (`src/ui/progress.ts`); no celular o botão divide a barra do pé da tela com o WhatsApp. A barra de rolagem usa as cores do site e acompanha o tom (vermelho no Farmácia Popular, menta no Como pedir).
- Gatilhos de scroll: o pin do hero é criado antes de todos os outros, senão as posições ficam deslocadas pelo espaço que o pin acrescenta.
- Um elemento só é animado por uma biblioteca. Se a entrada (Motion) e o scroll (GSAP) precisam do mesmo bloco, a entrada anima os filhos e o scroll anima o contêiner.

Quem faz o quê:

| Biblioteca | Uso |
|---|---|
| **GSAP + ScrollTrigger** | Pin do hero, progresso da cápsula 3D, leitura que acende palavra por palavra, etapas do "Como pedir", cor do fundo entre seções |
| **Motion** | Entradas no scroll (`inView`), molas do CTA magnético, acordeão, abas, mini conversa |
| **three.js** | Cápsula de vidro com grânulos no hero. Só carrega com GPU de verdade (`src/scene/gpuProbe.worker.ts`), sem economia de dados e sem movimento reduzido. Sem isso, fica a imagem estática. |

## Celular

O celular (até 767 px) tem desenho próprio em `src/styles/mobile.css`, aplicado por cima da base mobile-first de `app.css`, tudo dentro de `@media (max-width: 767px)`. O desktop não muda. As duas folhas entram juntas por `src/styles/site.css`, que no build vira um CSS só.

- **Escala menor:** títulos de seção com 32 px (eram 40), hero com 44 px, texto de apoio com 16 px e texto de cartão com 13 a 15 px. Os tokens `--fs-18` a `--fs-96` são redefinidos dentro do media query. O mínimo continua 12 px.
- **Hero numa tela só:** `100svh`, que já desconta as barras do navegador. Cápsula em cima, texto e botão embaixo, no alcance do polegar. Em telas altas, a sobra fica embaixo do header, não entre a cápsula e o texto. O parágrafo de apoio e a linha de nota, horário e endereço não aparecem no celular; dessa faixa só fica o símbolo de rolar, centralizado no pé do hero.
- **Larguras:** cartões e fotos ficam a 12 px da borda, na largura da barra do header. O texto começa 8 px para dentro.
- **Serviços:** bento de duas colunas. WhatsApp em destaque; Farmácia Popular, atenção farmacêutica e cartões em faixas deitadas com o desenho à esquerda; entrega e horário em quadrados lado a lado.
- **Trilhos de deslizar** com a próxima peça aparecendo na beirada: indicações do Farmácia Popular em duas linhas, com a cruz em cada cartão, e as fotos da loja, com a legenda por cima da foto.
- **Abas** dos documentos em grade 2 × 2, sem rolagem escondida.
- **Como pedir:** o celular da conversa vem logo depois do título. As etapas embaixo formam uma linha do tempo que acende junto com a conversa: o CSS lê `data-stage` do telefone com `:has()`.
- **Dúvidas** num cartão branco agrupado. Contatos do rodapé em pílulas.
- **Barra do pé da tela:** "Pedir no WhatsApp" na largura toda, com o botão de voltar ao topo ao lado. No vermelho, a barra fica azul-tinta.
- **Botões de largura toda:** ícone encostado à esquerda e texto no meio. O contrapeso do ícone é um `::after` que encolhe e não conta na largura mínima, senão o botão alarga a coluna e a página rola de lado.
- **Header estreito:** até 400 px, o espaçamento diminui e o menu não encolhe. Abaixo de 360 px, o status sai do header.

## Componentes

`cap-btn` (variações `--green`, `--navy`, `--white`, `--ghost`, `--outline-light`; tamanhos `--sm`, `--lg`) · `pill-status` · `status-card` · `seg` (controle segmentado com indicador; no celular, grade 2 × 2) · `chip` · `link` · `tile` (bento: visual em cima, título e texto embaixo em `.tile__copy`) · `qa` (acordeão) · `fab` (WhatsApp fixo; no celular, barra no pé da tela).

## Faça e evite

- Um CTA verde por tela; o resto em navy, fantasma ou link.
- Vermelho só na Farmácia Popular e no toldo.
- Dados reais (horário, nota do Google, registro da farmacêutica). Nada inventado.
- Sem fonte mono, serifada ou outra família além da Poppins. Sem vidro fosco em tudo nem gradiente roxo.
- Testar sempre em 375 px e 1440 px, e no Lighthouse sem GPU.
