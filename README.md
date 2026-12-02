<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/farmasousa-logo-light.svg" />
  <img src="public/brand/farmasousa-logo.svg" alt="FarmaSousa" width="320" />
</picture>

### Site institucional da FarmaSousa, farmácia no Centro de Cabaceiras (PB)

Landing page mobile first com visual minimalista em liquid glass (branco, azul-marinho, verde e o vermelho da Farmácia Popular), hero com o logo FS+ montado por cápsulas em 3D, fotos reais da loja, status de aberto/fechado ao vivo e pedidos pelo WhatsApp.

![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-3.13-0AE448?logo=greensock&logoColor=black)
![Three.js](https://img.shields.io/badge/Three.js-r170-000000?logo=threedotjs&logoColor=white)
![Status](https://img.shields.io/badge/status-pronto%20para%20publicar-0B6B47)

<img src="docs/screenshots/desktop-hero.webp" alt="Primeira tela do site da FarmaSousa no computador" width="100%" />

</div>

---

## Sumário

- [Sobre o projeto](#sobre-o-projeto)
- [Destaques](#destaques)
- [Capturas de tela](#capturas-de-tela)
- [Tecnologias](#tecnologias)
- [Desempenho e acessibilidade](#desempenho-e-acessibilidade)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Como rodar](#como-rodar)
- [Como atualizar as informações](#como-atualizar-as-informações)
- [Publicação](#publicação)
- [Créditos](#créditos)

---

## Sobre o projeto

A **FarmaSousa** é uma farmácia de bairro no Centro de Cabaceiras, na Paraíba. Ela atende de segunda a domingo, faz parte do Programa **Farmácia Popular do Brasil** e entrega sem taxa. Até então, a presença digital da farmácia se resumia ao Instagram e ao perfil no Google.

**O problema:** quem procurava a farmácia no celular não encontrava, num só lugar, o que mais importa: se ela está aberta agora, como pedir pelo WhatsApp, o que dá para retirar pelo Farmácia Popular e como chegar.

**A solução:** um site de uma página, pensado primeiro para o celular, que leva a pessoa ao WhatsApp em um toque e responde essas dúvidas com informações reais da farmácia. O visual parte da identidade da loja (verde, azul-marinho e a cruz de farmácia) e o site é estático, então pode ser hospedado em qualquer lugar e de graça.

## Destaques

- **Identidade minimalista:** fundo branco puro, com uma alternância sutil de verde bem claro, cartões com uma linha fina em vez de sombra e três momentos de cor cheia (o hero azul-marinho, a Farmácia Popular em vermelho e o chamado final em verde). A tipografia é toda **Poppins**, a mesma fonte do logo, em tamanhos pequenos (no celular o título do hero tem 24 a 27 px e o texto corrido, 14,5 px). Faixa de utilidade no topo (status, entrega, telefone e endereço; no celular o status usa o rótulo curto, como "Fechado · abre amanhã 8h", sem cortar) e menu em pílula.
- **Hero com o logo de cápsulas:** o logo FS+ é remontado em 3D por cápsulas e comprimidos (Three.js, malha instanciada, tudo gerado em código). No celular o logo inteiro ocupa cerca de 94% da largura, com cápsulas 1,35 vez maiores (e menos delas, para os "fragmentos" lerem melhor), e o texto fica colado embaixo: título, frase curta, botão do WhatsApp e "ou ligue" em vidro. No computador o quadrado verde fica centrado e o texto embaixo. Cada cápsula cai com uma mola até o seu lugar, o cursor as afasta (só com mouse), o "+" é desenhado por uma fileira de LEDs que acende em onda, e ao rolar o logo se desfaz enquanto o texto sobe e some. Os 4 atalhos (WhatsApp, Farmácia Popular, ligar e como chegar) são cartões de vidro numa faixa que sobe sobre a borda do hero.
- **3D só com GPU de verdade:** a cena só monta depois da primeira pintura e quando um Web Worker (OffscreenCanvas) confirma que o WebGL não é renderização por software. Sem GPU, com economia de dados ou com movimento reduzido, fica no lugar uma imagem do logo já formado (`public/hero/pill-logo.webp`, renderizada com GPU), na mesma posição e escala, sem salto de layout.
- **Serviços:** no computador, um bento com atenção farmacêutica e conversa de exemplo, entrega gratuita com a moto indo até a casa, semana de funcionamento com o dia de hoje em destaque e cartões que abrem no hover. No celular e no tablet, os quatro cartões viram uma pilha: cada um gruda no topo e o próximo sobe e cobre o anterior, que encolhe e escurece um pouco. "Também no balcão" vira uma fileira rolável de lado.
- **Farmácia Popular em destaque:** a seção é um bloco de ponta a ponta com gradiente vermelho quente (com um brilho amarelado e grão sutil), texto branco com contraste AA conferido por medição e o "direito seu." em amarelo-claro. O selo "Aqui tem Farmácia Popular" fica num disco de vidro (96 px no celular, 128 px no computador) que flutua devagar (some com movimento reduzido). As indicações viram uma cartela de pílulas de vidro que "encaixam" ao entrar na tela; no celular a cartela tem 2 colunas, e tocar numa pílula faz ela "saltar" e abre os exemplos completos (botão com `aria-expanded`; o texto completo fica sempre no HTML). As abas de documentos (medicamentos, fraldas, absorventes e procuração) são pílulas de vidro, com a ativa em branco.
- **Liquid glass:** um componente `.glass` (com as variantes `--light`, `--tint-green`, `--tint-red` e `--flat`) dá o efeito de vidro líquido ao menu, ao botão do WhatsApp, ao selo flutuante, aos atalhos, aos filtros, às pílulas e abas da Farmácia Popular, ao menu do celular e ao cartão de horário: desfoque, saturação, borda interna e brilho especular. Sem suporte a `backdrop-filter` ou com `prefers-reduced-transparency`, o vidro vira um fundo sólido equivalente; em listas (pílulas, filtros) usa-se um vidro "falso", sem desfoque.
- **Fotos reais da loja:** carrossel com filtros por categoria (uma linha rolável no celular), botões de seta (só a partir de 768 px), arrastar com o mouse ou o dedo e uma leve paralaxe da foto dentro de cada cartão, em WebP com `srcset` (560 e 900 px).
- **Fachada dia e noite:** a ilustração da loja se desenha ao entrar na tela e muda sozinha conforme o horário real: aberto é dia, com sol, e fechado é noite, com lua, estrelas e a vitrine acesa.
- **Aberto/fechado ao vivo:** o status e o horário do dia são calculados no fuso de Cabaceiras (`America/Fortaleza`), qualquer que seja o fuso de quem acessa. A tabela de horários destaca o dia atual.
- **Pedido pelo WhatsApp em um toque:** botões verdes com mensagem pronta e um reflexo especular sutil, botão flutuante de vidro verde (pílula "WhatsApp" no computador, só o círculo com o ícone no celular, com um anel de brilho a cada 6 s) que se esconde quando já existe um botão grande na tela e, em "Como pedir", um celular de exemplo. No computador é um "scrollytelling": o celular fica fixo enquanto os 3 passos rolam ao lado, o passo no meio da tela fica em destaque e a conversa avança junto (com o "digitando…"), e rolar de volta rebobina; no celular os passos ficam em cima e a conversa toca uma vez ao entrar na tela.
- **Badge flutuante Farmácia Popular:** o selo acompanha a navegação, fica escondido sobre o hero, recolhe na seção Farmácia Popular e sai da frente dos botões principais. No celular ele é um disco de 52 px alinhado ao botão do WhatsApp; o botão "voltar ao topo" só aparece a partir de 768 px.
- **Perguntas frequentes:** seis dúvidas na própria página e também no JSON-LD `FAQPage`, para o Google. No celular é um acordeão acessível (`details`/`summary`, primeiro item aberto, ícone "+" que gira ao abrir); a partir de 1080 px é uma grade de 2 colunas já aberta.
- **Mobile first de verdade:** o CSS parte de 375 px e cresce em 768 e 1080 px. No celular, o logo, o título e o botão do WhatsApp aparecem inteiros sem rolar, os títulos de seção entram palavra por palavra (como o do hero), o horário mostra "Hoje" em destaque sob a fachada que sangra até as bordas, o menu é uma folha que desce do topo e todos os alvos de toque têm no mínimo 44 px.
- **Dados legais e SEO:** o rodapé traz farmacêutica responsável com CRF, razão social, CNPJ e CNES, e o site tem dados estruturados `Pharmacy` e `FAQPage` (Schema.org).

## Capturas de tela

### Celular

<img src="docs/screenshots/mobile-showcase.webp" alt="Quatro telas do site no celular: início, pilha de serviços, Farmácia Popular e horários" width="100%" />

### Computador

| Serviços | Farmácia Popular |
| :---: | :---: |
| <img src="docs/screenshots/desktop-servicos.webp" alt="Seção de serviços em bento" /> | <img src="docs/screenshots/desktop-farmacia-popular.webp" alt="Seção Farmácia Popular, com as indicações em cartela" /> |
| **A loja** | **Como pedir** |
| <img src="docs/screenshots/desktop-a-loja.webp" alt="Carrossel com as fotos reais da loja e filtros" /> | <img src="docs/screenshots/desktop-como-pedir.webp" alt="Seção como pedir, com passos e celular de exemplo" /> |

**Horário e endereço**

<img src="docs/screenshots/desktop-horario.webp" alt="Fachada da loja ilustrada, de dia, com o horário de funcionamento" width="100%" />

<details>
<summary>Ver o chamado final e o rodapé</summary>

<img src="docs/screenshots/desktop-rodape.webp" alt="Chamado final e rodapé com dados legais" width="100%" />

</details>

> **Nota sobre as imagens:** as capturas são feitas com Chrome headless. O hero mostra o logo de cápsulas em 3D quando a máquina tem GPU; em ambientes sem GPU (renderização por software, como alguns servidores de CI) o site mostra no lugar a imagem do logo já formado, que é o comportamento esperado.

## Tecnologias

| Área | Ferramenta | Uso no projeto |
| --- | --- | --- |
| Build | [Vite 6](https://vitejs.dev/) + [TypeScript 5](https://www.typescriptlang.org/) | Desenvolvimento, build estático e checagem de tipos |
| Animação | [GSAP 3.13](https://gsap.com/) | ScrollTrigger (efeito de scroll do hero, revelações em lote, conectores dos passos, conversa de exemplo), carregado sob demanda |
| 3D | [Three.js](https://threejs.org/) | Logo FS+ montado por cápsulas instanciadas, com molas, repulsão do cursor e LEDs no "+" (carregado sob demanda) |
| Tipografia | [Fontsource](https://fontsource.org/) | Poppins (a fonte do logo) em 400, 500, 600 e 700, servida pelo próprio site |
| Logos | [opentype.js](https://opentype.js.org/) | Script que converte as letras reais do logo em vetores SVG |

Não há framework de interface: o site é HTML semântico, CSS puro e TypeScript.

## Desempenho e acessibilidade

- **Carregamento sob demanda:** o GSAP (cerca de 46 kB comprimidos) só é baixado na primeira interação e o Three.js (cerca de 126 kB comprimidos) só depois da primeira pintura e da checagem de GPU. O H1 e o botão do WhatsApp do hero entram só com CSS. A primeira tela não depende de JavaScript: a animação de entrada do hero é só CSS.
- **Imagens:** WebP em duas larguras com `srcset`/`sizes`, `width` e `height` reais (sem salto de layout), `loading="lazy"` em tudo, exceto a fachada do hero.
- **Economia de processamento:** a cena 3D e as cruzes de LED pausam quando saem da tela ou quando a aba fica em segundo plano; a resolução da cena é limitada (1,5x no celular, 2x no resto), a quantidade de cápsulas cai no celular e o laço de animação não aloca objetos. Só `transform`, `opacity`, `clip-path` e `stroke-dashoffset` são animados (a única exceção é a abertura do acordeão, que anima `grid-template-rows`).
- **Fontes:** só o conjunto de caracteres latino da Poppins é carregado (4 pesos, em woff2), com `font-display: swap`, e os pesos 600 e 400 têm `preload`.
- **Movimento reduzido:** com `prefers-reduced-motion` ativado no aparelho, ficam só fades curtos de opacidade; o hero mostra só a imagem do logo formado (sem cena 3D nem efeito de scroll), os títulos não se animam, a pilha de serviços não encolhe os cartões, a fachada aparece pronta e todo o conteúdo já está visível.
- **Acessibilidade:** contraste WCAG AA nos textos, foco visível em todos os controles, abas no padrão WAI-ARIA com navegação por setas, menu em folha com foco preso e fechamento por Esc, link "Pular para o conteúdo", status com `aria-live` e elementos decorativos ocultos dos leitores de tela.

## Estrutura do projeto

```text
farmasousa-site/
├── index.html                  # Página única: conteúdo, SEO e JSON-LD (Pharmacy e FAQPage)
├── 404.html                    # Página "não encontrada" (autossuficiente)
├── vercel.json                 # Build, cache e cabeçalhos para a Vercel
├── .github/workflows/deploy.yml # Publicação automática no GitHub Pages
├── src/
│   ├── main.ts                 # Núcleo leve: status, menu, abas, pílulas, títulos, acordeão, passos, carrossel, LED, nav ativa, badge Farmácia Popular, 3D
│   ├── motion.ts               # GSAP (revelações, pilha de serviços, conectores dos passos, conversa), carregado sob demanda
│   ├── scene/                  # Logo de cápsulas em 3D (pillLogo.ts) e detecção de GPU em Web Worker
│   ├── style.css               # Estilos mobile first (tokens, componentes e breakpoints 768 e 1080 px)
│   └── data.ts                 # Telefone, links e horários (fonte única)
├── public/
│   ├── photos/                 # Fotos reais da loja (WebP, 560 e 900 px)
│   ├── hero/                   # Imagem do logo de cápsulas (pôster do hero, 800 e 1600 px)
│   ├── brand/                  # Logos SVG, crédito BarrosSoftware, selo Farmácia Popular
│   ├── favicon.svg
│   └── og.jpg                  # Imagem de compartilhamento (WhatsApp e redes sociais)
├── scripts/build-logo.mjs      # Gera os logos SVG a partir das fontes reais
├── img2threejs/                # Registro do processo de modelagem do logo 3D
└── docs/screenshots/           # Imagens deste README
```

## Como rodar

Requisitos: **Node.js 18 ou superior**.

```bash
npm install
npm run dev       # servidor local em http://localhost:5173
npm run build     # checa os tipos e gera o site estático em dist/
npm run preview   # abre o build de produção em http://localhost:4173
```

Se mudar o logo de cápsulas do hero, gere o pôster de novo (precisa de uma máquina com GPU de verdade):

```bash
npm i --no-save puppeteer-core
CHROME_PATH="caminho/do/chrome" node scripts/render-hero-poster.mjs
```

Se mudar o logo, gere os vetores de novo com `node scripts/build-logo.mjs` (o script usa as fontes Poppins e Space Grotesk, mantidas como dependências de desenvolvimento).

## Como atualizar as informações

| O que mudar | Onde |
| --- | --- |
| Telefone/WhatsApp, links e horários usados no status e na tabela | `src/data.ts` |
| Textos das seções, perguntas frequentes, horário do rodapé e dados legais | `index.html` |
| Horários, telefones e perguntas lidos pelo Google (JSON-LD) | bloco `application/ld+json` no `<head>` do `index.html` |
| Fotos da loja | arquivos em `public/photos/` (mantenha as duas larguras, `-560` e `-900`) e as tags `<img>` no `index.html` |
| Cores e fontes | variáveis em `:root`, no início de `src/style.css` |

> Ao mudar um horário, atualize os quatro lugares: `src/data.ts`, o rodapé, a pergunta "Abre no domingo?" nas perguntas frequentes (e no JSON-LD `FAQPage`) e o JSON-LD `Pharmacy`.
>
> Ao mudar um telefone, além de `src/data.ts`, troque no `index.html` o número exibido, os links `tel:` e o JSON-LD. O `data.ts` só atualiza sozinho os links de WhatsApp, mapa, Instagram e Facebook.

## Publicação

O build gera um site **100% estático** com caminhos relativos (`base: './'`). Por isso, a pasta `dist/` funciona em qualquer hospedagem estática, como GitHub Pages, Netlify, Vercel ou Cloudflare Pages, inclusive em subpastas.

### Endereço do site (SEO)

O endereço público fica na variável de ambiente `SITE_URL`, que por padrão é `https://bruno-andrade49.github.io/farmasousa/`. No build, ela gera o link canônico, as URLs absolutas de Open Graph e JSON-LD, o `sitemap.xml` e o `robots.txt`. Para trocar de domínio, basta definir a variável, sem editar arquivos:

```bash
SITE_URL=https://www.seudominio.com.br npm run build
```

### GitHub Pages

O workflow `.github/workflows/deploy.yml` compila e publica o site a cada push na `master`. Em *Settings → Pages*, a origem deve estar em **GitHub Actions**.

### Vercel

O arquivo `vercel.json` já define o build, a pasta `dist/`, o cache longo dos arquivos com hash e cabeçalhos de segurança. Para publicar, importe o repositório na Vercel e crie a variável `SITE_URL` com o domínio final.

### SEO incluído

- Título, descrição, `robots` e link canônico.
- Open Graph e Twitter Card com imagem 1200×630 (`public/og.jpg`).
- JSON-LD com `WebSite`, `WebPage`, `Pharmacy` e `FAQPage` (endereço, telefones, horários, CNPJ, formas de pagamento e redes sociais).
- `sitemap.xml` e `robots.txt` gerados no build.
- Ícones (SVG, PNG 192/512, *maskable* e Apple), `site.webmanifest` e página `404.html`.

### Depois de publicar

- [ ] Cadastrar o site no [Google Search Console](https://search.google.com/search-console) e enviar o `sitemap.xml`.
- [ ] Colocar o endereço do site no Perfil da Empresa no Google e no Instagram da farmácia.
- [ ] Confirmar o horário de segunda a sexta (o Instagram informa até 20h e o Google, até 19h).

## Créditos

- **Cliente:** FarmaSousa, Cabaceiras (PB). [Instagram](https://www.instagram.com/farmaciafarmasousacabaceiras/)
- **Desenvolvimento:** **BarrosSoftware**, contato@barrossoftware.com.br

A marca FarmaSousa e o conteúdo da farmácia pertencem aos seus titulares. O selo "Aqui tem Farmácia Popular" é do Programa Farmácia Popular do Brasil, do Ministério da Saúde, e aparece aqui porque a farmácia é credenciada no programa. As bibliotecas usadas seguem suas próprias licenças.
