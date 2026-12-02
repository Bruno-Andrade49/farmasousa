<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/farmasousa-logo-light.svg" />
  <img src="public/brand/farmasousa-logo.svg" alt="FarmaSousa" width="320" />
</picture>

### Site institucional da FarmaSousa, farmácia no Centro de Cabaceiras (PB)

Landing page mobile first, fundo branco e muito respiro, tipografia grande e objetos 3D "clay" feitos em código (Three.js) nas cores da marca, fotos reais da loja, status de aberto/fechado ao vivo e pedidos pelo WhatsApp.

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

- **Direção visual:** página branca, Poppins em peso regular (títulos grandes), rótulos pequenos em caixa alta, um único botão em pílula por bloco e blocos de cor sólida com cantos arredondados (menta, vermelho do Farmácia Popular, verde e azul-marinho). Sem sombras pesadas nem vidro: só a sombra suave que vem do próprio render 3D. Faixa de utilidade fina no topo (status, entrega, telefone e endereço) e menu branco simples.
- **Hero "FarmaSousa" com cápsula 3D:** a palavra gigante (azul-marinho + verde) e uma cápsula aberta, meio branca e meio verde, soltando grânulos (Three.js, `MeshPhysicalMaterial` com clearcoat e `RoomEnvironment`). Com mouse a cápsula acompanha o cursor; ao rolar ela abre mais e desce. No celular a cápsula fica acima da palavra e tudo (palavra, texto, botão e telefone) cabe na primeira tela.
- **3D só com GPU de verdade:** a cena ao vivo (só a do hero) monta depois da primeira pintura e quando um Web Worker (OffscreenCanvas) confirma que o WebGL não é por software. Sem GPU, com economia de dados ou com movimento reduzido, fica uma imagem da cápsula (`public/3d/hero-capsule.webp`, renderizada com GPU) na mesma caixa, sem salto de layout.
- **Objetos 3D pré-renderizados:** comprimido, cápsula vermelha e branca, frasco âmbar, cruz de farmácia, caixa de entrega e 7 ícones pequenos são imagens WebP transparentes geradas por `scripts/render-3d-assets.mjs`. Flutuam parados (±8 px, ±3°) e, com o scroll, fazem paralaxe e giram de leve (GSAP, sob demanda).
- **Atalhos e serviços em linhas finas:** quatro atalhos com ícone 3D (grade 2x2 no celular) e a lista de serviços ao lado do comprimido sobre um bloco menta.
- **Farmácia Popular em destaque:** bloco vermelho com a cápsula e o selo oficial, lista das 11 indicações em linhas finas (4 visíveis, o resto atrás de "Ver as 11 indicações", botão com `aria-expanded`; o texto completo fica sempre no HTML) e abas em pílula com os documentos (medicamentos, fraldas, absorventes e procuração).
- **Fotos reais da loja:** carrossel simples (cartões 4:5) com filtros em texto sublinhado, botões de seta (a partir de 768 px), arrastar com o mouse ou o dedo e uma leve paralaxe da foto, em WebP com `srcset` (560 e 900 px); nota 5,0 do Google em uma linha.
- **Como pedir:** bloco verde com o celular de exemplo e a caixa de entrega flutuando. No computador é um "scrollytelling": o celular fica fixo enquanto os 3 passos (01, 02, 03) rolam ao lado e a conversa avança junto (com o "digitando…"); no celular os passos ficam em cima e a conversa toca uma vez.
- **Fachada dia e noite:** a ilustração SVG da loja se desenha ao entrar na tela e muda sozinha conforme o horário real (aberto = dia com sol; fechado = noite com lua, estrelas e vitrine acesa). A lista de horários destaca o dia de hoje em verde.
- **Aberto/fechado ao vivo:** status e horário calculados no fuso de Cabaceiras (`America/Fortaleza`), qualquer que seja o fuso de quem acessa.
- **Pedido pelo WhatsApp em um toque:** botões com mensagem pronta, botão flutuante verde que se esconde quando já existe um botão grande na tela e selo Farmácia Popular (disco branco) que acompanha a navegação e recolhe na seção do programa.
- **Perguntas frequentes:** seis dúvidas em acordeão de linhas finas em todos os tamanhos (`details`/`summary`, primeiro item aberto, "+" que gira) e também no JSON-LD `FAQPage`.
- **Logo alinhado:** o texto "FarmaSousa" é centralizado no ícone pela média dos centros da altura das maiúsculas e da altura-x (`scripts/build-logo.mjs`), e o `img` tem altura fixa (28 px no celular, 30 px no computador), sem recorte.
- **Dados legais e SEO:** rodapé com farmacêutica responsável (CRF), razão social, CNPJ e CNES, e dados estruturados `Pharmacy` e `FAQPage` (Schema.org).

## Capturas de tela

### Celular

<img src="docs/screenshots/mobile-showcase.webp" alt="Quatro telas do site no celular: início, serviços, Farmácia Popular e horários" width="100%" />

### Computador

| Serviços | Farmácia Popular |
| :---: | :---: |
| <img src="docs/screenshots/desktop-servicos.webp" alt="Seção de serviços com o comprimido em 3D" /> | <img src="docs/screenshots/desktop-farmacia-popular.webp" alt="Seção Farmácia Popular, com o bloco vermelho e a lista de indicações" /> |
| **A loja** | **Como pedir** |
| <img src="docs/screenshots/desktop-a-loja.webp" alt="Carrossel com as fotos reais da loja e filtros" /> | <img src="docs/screenshots/desktop-como-pedir.webp" alt="Seção como pedir, com passos e celular de exemplo" /> |

**Horário e endereço**

<img src="docs/screenshots/desktop-horario.webp" alt="Fachada da loja ilustrada, de dia, com o horário de funcionamento" width="100%" />

<details>
<summary>Ver o chamado final e o rodapé</summary>

<img src="docs/screenshots/desktop-rodape.webp" alt="Chamado final e rodapé com dados legais" width="100%" />

</details>

> **Nota sobre as imagens:** as capturas são feitas com Chrome headless. O hero mostra a cápsula em 3D ao vivo quando a máquina tem GPU; em ambientes sem GPU (renderização por software, como alguns servidores de CI) o site mostra no lugar a imagem da cápsula, que é o comportamento esperado.

## Tecnologias

| Área | Ferramenta | Uso no projeto |
| --- | --- | --- |
| Build | [Vite 6](https://vitejs.dev/) + [TypeScript 5](https://www.typescriptlang.org/) | Desenvolvimento, build estático e checagem de tipos |
| Animação | [GSAP 3.13](https://gsap.com/) | ScrollTrigger (flutuar, paralaxe e giro dos objetos, revelações em lote, conversa de exemplo), carregado sob demanda |
| 3D | [Three.js](https://threejs.org/) | Cápsula do hero ao vivo (carregada sob demanda) e render dos objetos em `public/3d/` |
| Tipografia | [Fontsource](https://fontsource.org/) | Poppins 400, 500 e 600, servida pelo próprio site |
| Logos | [opentype.js](https://opentype.js.org/) | Script que converte as letras reais do logo em vetores SVG |

Não há framework de interface: o site é HTML semântico, CSS puro e TypeScript.

## Desempenho e acessibilidade

- **Carregamento sob demanda:** o GSAP (cerca de 46 kB comprimidos) só é baixado na primeira interação e o Three.js (cerca de 121 kB comprimidos) só depois da primeira pintura e da checagem de GPU. O hero entra só com CSS e o pôster da cápsula tem `width`/`height` reais.
- **Imagens:** WebP em duas larguras com `srcset`/`sizes`, `width` e `height` reais (sem salto de layout) e `loading="lazy"` em tudo, exceto o pôster do hero.
- **Economia de processamento:** só uma cena WebGL ao vivo (a do hero); ela pausa fora da tela ou com a aba em segundo plano, a resolução é limitada (1,5x no celular, 2x no resto) e as flutuações só rodam para os objetos visíveis. Só `transform`, `opacity`, `clip-path` e `stroke-dashoffset` são animados (exceção: a abertura do acordeão, que anima `grid-template-rows`).
- **Fontes:** só os caracteres latinos, com `font-display: swap` e `preload` dos pesos 400 e 500.
- **Movimento reduzido:** com `prefers-reduced-motion` ativado, nada se move: o hero mostra só a imagem da cápsula, os objetos ficam parados, os títulos não se animam e a fachada aparece pronta.
- **Acessibilidade:** contraste WCAG AA nos textos (inclusive sobre os blocos de cor), foco visível, abas no padrão WAI-ARIA com setas, menu em folha com foco preso e Esc, link "Pular para o conteúdo", status com `aria-live`, alvos de toque de 44 px e elementos decorativos ocultos dos leitores de tela.

## Estrutura do projeto

```text
farmasousa-site/
├── index.html                  # Página única: conteúdo, SEO e JSON-LD (Pharmacy e FAQPage)
├── 404.html                    # Página "não encontrada" (autossuficiente)
├── vercel.json                 # Build, cache e cabeçalhos para a Vercel
├── .github/workflows/deploy.yml # Publicação automática no GitHub Pages
├── src/
│   ├── main.ts                 # Núcleo leve: status, menu, abas, lista do programa, títulos, acordeão, passos, carrossel, nav ativa, selo Farmácia Popular, 3D
│   ├── motion.ts               # GSAP (revelações, objetos 3D, conversa de exemplo, scroll do hero), carregado sob demanda
│   ├── scene/                  # capsule.ts (cena ao vivo do hero), clay.ts (material e luz), gpuProbe.worker.ts (detecção de GPU)
│   ├── style.css               # Estilos mobile first (tokens, componentes e breakpoints 768, 900 e 1080 px)
│   └── data.ts                 # Telefone, links e horários (fonte única)
├── public/
│   ├── 3d/                     # Objetos 3D pré-renderizados (WebP transparente) e pôster do hero
│   ├── photos/                 # Fotos reais da loja (WebP, 560 e 900 px)
│   ├── brand/                  # Logos SVG, crédito BarrosSoftware, selo Farmácia Popular
│   ├── favicon.svg
│   └── og.jpg                  # Imagem de compartilhamento (WhatsApp e redes sociais)
├── scripts/
│   ├── build-logo.mjs          # Gera os logos SVG a partir das fontes reais
│   ├── render-3d-assets.mjs    # Renderiza os objetos 3D de public/3d/ (precisa de GPU)
│   └── render-3d.html + .js    # Página de render usada pelo script acima (só dev)
├── img2threejs/                # Registro do processo de modelagem do antigo logo 3D (histórico)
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

Se mudar ou criar um objeto 3D (cores, pose, novo ícone), gere as imagens de novo com `scripts/render-3d-assets.mjs`. Ele sobe o Vite, abre `scripts/render-3d.html` no Chrome com GPU de verdade e salva WebP transparentes (qualidade 82) em `public/3d/`: `hero-capsule.webp` (1100x880, pôster do hero), `<objeto>-1200.webp` e `-600.webp` (cápsula vermelha, comprimido, frasco, cruz e caixa de entrega) e `<ícone>-256.webp` e `-128.webp` (chat, pílula, relógio, cartão, caminhão, alfinete e telefone). Sem GPU (renderização por software) o script se recusa a gerar. Os objetos ficam em `scripts/render-3d.js`.

```bash
npm i --no-save puppeteer-core
node scripts/render-3d-assets.mjs              # tudo
node scripts/render-3d-assets.mjs tablet cross # só alguns
# CHROME_PATH="caminho/do/chrome" se o Chrome não estiver no caminho padrão do Windows
```

Se mudar o logo, gere os vetores de novo com `node scripts/build-logo.mjs` (o script usa as fontes Poppins e Space Grotesk, mantidas como dependências de desenvolvimento, e imprime o desvio de centralização do texto em relação ao ícone).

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
