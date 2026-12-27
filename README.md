<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/farmasousa-logo-light.svg" />
  <img src="public/brand/farmasousa-logo.svg" alt="FarmaSousa" width="300" />
</picture>

### Site da FarmaSousa · sua farmácia em Cabaceiras (PB), a Roliúde Nordestina

Página única, estática e feita primeiro para o celular. Mostra se a loja está aberta agora, leva o cliente ao WhatsApp em um toque, explica o Farmácia Popular e ensina como chegar.

![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-r170-0D1D35?logo=threedotjs&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-3.13-0AE448?logo=greensock&logoColor=black)
![Segurança](https://img.shields.io/badge/CSP%20%2B%20HSTS-Hardened-0A6B48)

<br />

<img src="docs/screenshots/desktop-hero.webp" alt="Tela inicial do site da FarmaSousa no computador, com a cápsula de vidro 3D e o nome FarmaSousa" width="100%" />

**No ar:** [farmasousa.vercel.app](https://farmasousa.vercel.app)

</div>

---

## Sumário

- [Sobre o projeto](#sobre-o-projeto)
- [O que tem na página](#o-que-tem-na-página)
- [Capturas de tela](#capturas-de-tela)
- [Stack técnica](#stack-técnica)
- [Segurança e desempenho](#segurança-e-desempenho)
- [SEO e busca por IA](#seo-e-busca-por-ia)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Como rodar localmente](#como-rodar-localmente)
- [Como atualizar conteúdo, 3D e imagens](#como-atualizar-conteúdo-3d-e-imagens)
- [Publicação](#publicação)
- [Créditos](#créditos)

---

## Sobre o projeto

A **FarmaSousa** fica na Av. 04 de Junho, 237, no Centro de Cabaceiras (PB). Abre todos os dias, é credenciada no **Programa Farmácia Popular do Brasil** e entrega de graça na cidade. Os pedidos chegam pelo WhatsApp.

Quem chega ao site está quase sempre no celular e quer saber três coisas: se a loja está aberta, como pedir e se o remédio sai pelo Farmácia Popular. A página responde isso logo na primeira tela. Todo o visual segue o design system **Dose**, descrito em [`docs/design-system.md`](docs/design-system.md) e com uma vitrine navegável em `/design-system.html`.

## O que tem na página

- **Abertura em cápsula (`src/ui/preloader.ts`):** a cápsula de vidro do topo aparece fechada enquanto o site carrega. Depois abre ao meio e mostra o site por dentro, e essa janela cresce até ocupar a tela. Um toque ou uma tecla pula a abertura. Ela também não aparece em visitas repetidas, com movimento reduzido ou sem JavaScript.
- **Barra de cima e header flutuante (`src/ui/status.ts`, `src/ui/nav.ts`):** mostram se a loja está aberta naquele minuto (fuso `America/Fortaleza`), o telefone e o endereço. O header em pílula marca a seção atual e vira um menu em folha no celular.
- **Topo com cápsula 3D (`src/fx/hero3d.ts`):** a cápsula de vidro verde-menta, cheia de grânulos, é feita em Three.js e reage ao mouse e à rolagem. Esferas em profundidades diferentes, a cápsula e o nome andam em velocidades próprias com o mouse e a rolagem (parallax). Ao rolar, a hero fica presa: a cápsula deita e rola para cima trazendo a seção de serviços (`src/fx/heroPath.ts`). A cena só é montada quando um Web Worker (`src/scene/gpuProbe.worker.ts`) confirma que existe placa de vídeo. Sem GPU, a página mostra um pôster WebP idêntico ao primeiro quadro, sem salto de layout. Em aparelhos com 2 GB de memória ou menos, o próprio pôster faz esse caminho (`src/fx/heroLite.ts`), sem carregar o Three.js.
- **Serviços em blocos:** pedido pelo WhatsApp com uma conversa de exemplo, Farmácia Popular, atenção farmacêutica, mapa e prateleira. Abaixo, um carrossel com os 10 laboratórios (`public/labs/`).
- **Farmácia Popular:** bloco vermelho em que o texto se acende conforme a leitura. Traz as indicações gratuitas e abas acessíveis com os documentos para medicamentos, fraldas, absorventes e procuração.
- **Como pedir:** três passos que avançam junto com uma conversa de WhatsApp de exemplo.
- **A loja:** fotos reais em carrossel com arrasto e as avaliações do Google ao vivo (nota, total e até 5 comentários).
- **Horário e endereço:** a fachada em SVG muda entre dia e noite conforme a hora em Cabaceiras. Ao lado ficam uma linha do dia com o "agora" e a tabela da semana com o dia atual destacado.
- **Dúvidas, chamada final e rodapé:** na chamada final a cápsula fica dentro da própria frase e gira acompanhando o mouse (`finale` em `src/fx/motion.ts`). O rodapé traz a farmacêutica responsável (CRF-PB), a razão social, o CNPJ e o CNES.
- **Transição de cor:** o fundo muda aos poucos de uma seção para outra durante a rolagem, sem corte seco (`pageColors` em `src/fx/motion.ts`).

## Capturas de tela

### Celular

<img src="docs/screenshots/mobile-showcase.webp" alt="Quatro telas do site no celular: início, serviços, Farmácia Popular e como pedir" width="100%" />

### Computador

| Serviços | Farmácia Popular |
| :---: | :---: |
| <img src="docs/screenshots/desktop-servicos.webp" alt="Seção de serviços em blocos" /> | <img src="docs/screenshots/desktop-farmacia-popular.webp" alt="Bloco vermelho do Programa Farmácia Popular" /> |
| **Como pedir** | **A loja** |
| <img src="docs/screenshots/desktop-como-pedir.webp" alt="Passos do pedido pelo WhatsApp com a conversa de exemplo" /> | <img src="docs/screenshots/desktop-a-loja.webp" alt="Fotos reais da FarmaSousa e avaliação no Google" /> |
| **Horário e fachada** | **Chamada final** |
| <img src="docs/screenshots/desktop-horario.webp" alt="Fachada ilustrada da farmácia e tabela de horários" /> | <img src="docs/screenshots/desktop-rodape.webp" alt="Chamada final com WhatsApp e telefone" /> |

<details>
<summary>Prévia de compartilhamento (Open Graph)</summary>

<br />
<img src="public/og.jpg" alt="Imagem de compartilhamento com a cápsula de vidro e o texto Sua farmácia em Cabaceiras" width="600" />
<img src="public/og-square.jpg" alt="Versão quadrada da imagem de compartilhamento" width="300" />

</details>

## Stack técnica

| Camada | Ferramenta | Papel no projeto |
| --- | --- | --- |
| Build | [Vite 6](https://vitejs.dev/) + [TypeScript 5](https://www.typescriptlang.org/) | Desenvolvimento, checagem de tipos e build estático em `dist/` |
| Rolagem | [GSAP 3.13](https://gsap.com/) + ScrollTrigger | Abertura, topo, troca de cor das seções, leitura do Farmácia Popular e passos do pedido |
| Microinterações | [Motion](https://motion.dev/) | Revelações, botões magnéticos, toques e carrosséis |
| 3D | [Three.js r170](https://threejs.org/) | Cápsula de vidro do topo e geradores dos renders em `public/3d/` e `public/preloader/` |
| Tipografia | [Poppins](https://fontsource.org/fonts/poppins) (Fontsource) | A mesma fonte do logo, auto-hospedada |
| Vetores | [opentype.js](https://opentype.js.org/) | Geração dos SVGs do logo em `scripts/build-logo.mjs` |

Sem framework de interface: HTML semântico, CSS com tokens e TypeScript em módulos pequenos.

## Segurança e desempenho

- **Quase nada externo em tempo de execução:** fontes, imagens, SVGs e scripts saem do próprio domínio. As exceções são o Google Analytics, com consentimento, e as fotos de quem avaliou a farmácia no Google (`lh3.googleusercontent.com`).
- **Avaliações do Google ao vivo:** `src/ui/reviews.ts` chama a função da Vercel `api/reviews.ts`, que consulta a Places API (New) com a chave da variável `GOOGLE_PLACES_API_KEY`. A chave nunca vai para o navegador. Não há cache, porque as regras do Google não permitem guardar nota nem comentários. Sem chave ou sem resposta, a seção mostra só o convite para ver no Google Maps, sem números. A função só roda na Vercel: na prévia local aparece esse convite.
- **CSP sem `unsafe-inline` em scripts:** a pré-inicialização fica em `public/preinit.js`, e o `vite.config.ts` injeta a CSP como `<meta>` no build de produção. A única origem de fora liberada é a do Google Analytics (`googletagmanager.com` para o script, `google-analytics.com` para o envio).
- **Google Analytics 4 (`G-142MT3S5WQ`) com aviso de cookies (LGPD):** o Analytics (`src/lib/googleAnalytics.ts`, sem script inline) só liga depois de "Aceitar" no aviso (`src/ui/consent.ts`), que separa os cookies essenciais dos de medição; "Recusar" não liga nada. A escolha vale por um ano no aparelho, e o link "Cookies" do rodapé reabre o aviso. A página `/privacidade` (`privacidade.html`, `src/privacy.ts`, `src/styles/privacy.css`) é a Política de Privacidade e Cookies, linkada no rodapé e no aviso: se o site ganhar outro cookie ou serviço, atualize a tabela e a data dela (recusar depois apaga os cookies `_ga`). Só conta em `farmasousacab.com.br` e `farmasousa.vercel.app` (nunca em localhost ou prévia), com os sinais do Google e a personalização de anúncios desligados.
- **Cabeçalhos HTTP (`vercel.json`):** `Content-Security-Policy` com `frame-ancestors 'none'`, HSTS de 2 anos com `preload`, `X-Frame-Options: DENY`, `X-Content-Type-Options`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `Referrer-Policy` e `Permissions-Policy`, além de cache imutável para os arquivos com hash.
- **Medido sem placa de vídeo**, como o PageSpeed mede. No Lighthouse 12 local com `--disable-gpu`, o celular ficou em 93 de desempenho (LCP 2,7 s, CLS 0) e o computador em 99. Acessibilidade, boas práticas e SEO ficaram em 100.
- **Imagens:** WebP com `srcset` e `sizes`, largura e altura explícitas. O pôster do topo é a imagem do LCP, com `fetchpriority="high"`.
- **Acessibilidade:** contraste AA, foco visível no teclado (sem o realce azul no toque), suporte a `prefers-reduced-motion` e abas e acordeões com ARIA.

## SEO e busca por IA

- Título com até 65 caracteres, descrição, `canonical`, `hreflang` e metas de geolocalização.
- **Open Graph e Twitter:** `public/og.jpg` (1200×630) e `public/og-square.jpg` (1200×1200), gerados por `scripts/render-og.mjs`.
- **JSON-LD** no `index.html`: `WebSite`, `WebPage` com `speakable`, `BreadcrumbList`, `Pharmacy` (endereço, geo, horário, telefone, CNPJ, CNES, farmacêutica, laboratórios e `OrderAction` pelo WhatsApp) e `FAQPage` com as mesmas perguntas e respostas mostradas na página.
- `sitemap.xml` e `robots.txt` gerados no build. O `robots.txt` libera os buscadores e os robôs de IA (`OAI-SearchBot`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`).
- `public/llms.txt` e `public/llms-full.txt` trazem um resumo factual da farmácia para assistentes de IA.
- A `404.html` e o `/design-system.html` ficam fora do índice (`noindex`).

## Estrutura de pastas

```text
farmasousa-site/
├── index.html                 # Página única, metas de SEO e JSON-LD
├── 404.html                   # Página de erro autossuficiente
├── design-system.html         # Vitrine do design system Dose (noindex)
├── vite.config.ts             # SITE_URL, CSP de produção, sitemap.xml e robots.txt
├── vercel.json                # Cabeçalhos de segurança e cache
├── .github/workflows/deploy.yml  # Build e publicação alternativa no GitHub Pages
├── api/reviews.ts             # Função da Vercel: nota e avaliações do Google
├── src/
│   ├── app.ts                 # Liga tudo: status, menu, abertura, 3D, animações e widgets
│   ├── ds.ts                  # Script da vitrine do design system
│   ├── data.ts                # Telefone, links e horários (fonte única)
│   ├── lib/dom.ts             # Atalhos de DOM e detecção de toque e movimento reduzido
│   ├── fx/
│   │   ├── hero3d.ts          # Cena Three.js da cápsula de vidro
│   │   └── motion.ts          # Coreografia de rolagem (GSAP + Motion)
│   ├── ui/
│   │   ├── preloader.ts       # Abertura em cápsula com máscara SVG
│   │   ├── nav.ts             # Header flutuante e menu do celular
│   │   ├── status.ts          # Aberto/fechado ao vivo, linha do dia e tabela
│   │   ├── reviews.ts         # Avaliações do Google ao vivo
│   │   ├── progress.ts        # Barra de progresso e botão de voltar ao topo
│   │   └── widgets.ts         # Abas, FAQ, galeria, carrossel, botão do WhatsApp
│   ├── scene/gpuProbe.worker.ts  # Detecta GPU real num worker
│   └── styles/
│       ├── tokens.css         # Cores, tipos e espaços do Dose
│       ├── ds.css             # Componentes base
│       ├── app.css            # Seções da página
│       ├── mobile.css         # Ajustes do celular (escala de fonte menor)
│       └── site.css           # Ponto de entrada do CSS
├── public/
│   ├── 3d/                    # Pôster do topo e objetos 3D pré-renderizados (WebP)
│   ├── preloader/             # Metades da cápsula da abertura (tampa e vidro)
│   ├── photos/                # Fotos reais da loja (560 e 900 px)
│   ├── labs/                  # Logos dos 10 laboratórios (SVG)
│   ├── brand/                 # Logos, selo Farmácia Popular e crédito BarrosSoftware
│   ├── og.jpg, og-square.jpg  # Imagens de compartilhamento
│   ├── llms.txt, llms-full.txt
│   └── preinit.js             # Pré-inicialização compatível com a CSP
├── scripts/                   # Geradores de logo, 3D, pôster, abertura e Open Graph
└── docs/                      # Design system e capturas usadas neste README
```

## Como rodar localmente

Requisito: **Node.js 18+**.

```bash
npm install
npm run dev       # servidor local em http://localhost:5173
npm run build     # checagem de tipos + build de produção em dist/
npm run preview   # prévia do build em http://localhost:4173
```

## Como atualizar conteúdo, 3D e imagens

| O que alterar | Onde editar |
| --- | --- |
| Telefone, WhatsApp, links e horários | `src/data.ts` (e o horário também no rodapé, no FAQ, no JSON-LD e no `llms.txt`) |
| Textos das seções, FAQ, rodapé e dados legais | `index.html` |
| Dados estruturados (JSON-LD) | `<script type="application/ld+json">` no `index.html`. O FAQ precisa ser igual ao da página |
| Fotos da loja | `public/photos/` (versões `-560` e `-900`) e as tags `<img>` no `index.html` |
| Cores, fontes e espaçamentos | `src/styles/tokens.css`; no celular, `src/styles/mobile.css` |

Os scripts de render usam `puppeteer-core` e o Chrome instalado. Os de 3D só rodam numa máquina com placa de vídeo, porque o WebGL por software deixa o vidro com aparência errada.

```bash
npm i --no-save puppeteer-core
node scripts/render-hero-poster.mjs        # pôster do topo (public/3d/hero-pill-*.webp)
node scripts/render-capsule-roll.mjs       # cápsula da chamada final (public/3d/capsule-roll-*.webp)
node scripts/render-preloader-capsule.mjs  # metades da abertura (public/preloader/)
node scripts/render-3d-assets.mjs          # objetos 3D das seções (public/3d/)
node scripts/render-og.mjs                 # og.jpg e og-square.jpg
```

Depois de gerar o Open Graph de novo, aumente o `?v=` do `og:image` no `index.html` para o WhatsApp e o Facebook buscarem a imagem nova. Se a prévia antiga continuar aparecendo, use o [Sharing Debugger](https://developers.facebook.com/tools/debug/).

## Publicação

O build gera um site **100% estático**.

- **Vercel (atual):** cada merge na `master` publica em [farmasousa.vercel.app](https://farmasousa.vercel.app). Quando houver domínio próprio, defina a variável `SITE_URL` na Vercel para o canonical, o Open Graph, o JSON-LD e o sitemap usarem o endereço final.
- **GitHub Pages (alternativa):** o workflow `.github/workflows/deploy.yml` publica a cada push na `master` quando o Pages está configurado com a origem "GitHub Actions".

```bash
SITE_URL=https://www.farmasousa.com.br npm run build
```

## Créditos

- **Cliente:** FarmaSousa · Cabaceiras (PB) · [Instagram](https://www.instagram.com/farmaciafarmasousacabaceiras/)
- **Desenvolvimento:** **BarrosSoftware** · contato@barrossoftware.com.br

A marca FarmaSousa e o conteúdo da farmácia pertencem aos seus titulares. O selo "Aqui tem Farmácia Popular" pertence ao Programa Farmácia Popular do Brasil (Ministério da Saúde) e aparece por credenciamento ativo da unidade.
