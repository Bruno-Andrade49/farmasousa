<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/farmasousa-logo-light.svg" />
  <img src="public/brand/farmasousa-logo.svg" alt="FarmaSousa" width="300" />
</picture>

### Site institucional da FarmaSousa · Farmácia na Roliúde Nordestina (Cabaceiras, PB)

Landing page estática, mobile first e ultrarrápida com portal de entrada em cápsula fotorrealista, objetos 3D procedurais em Three.js, carrossel dos principais laboratórios, bloco oficial do Farmácia Popular, fotos reais da loja, fachada dia/noite ao vivo e pedidos rápidos pelo WhatsApp.

![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-r170-0D1D35?logo=threedotjs&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-3.13-0AE448?logo=greensock&logoColor=black)
![Segurança](https://img.shields.io/badge/CSP%20%2B%20HSTS-Hardened-0A6B48)

<br />

<img src="docs/screenshots/desktop-hero.webp" alt="Tela inicial do site da FarmaSousa no computador" width="100%" />

</div>

---

## Sumário

- [Sobre o projeto](#sobre-o-projeto)
- [Principais recursos](#principais-recursos)
- [Capturas de tela](#capturas-de-tela)
- [Stack técnica](#stack-técnica)
- [Segurança e desempenho](#segurança-e-desempenho)
- [Estrutura de pastas](#estrutura-de-pastas)
- [Como rodar localmente](#como-rodar-localmente)
- [Como atualizar conteúdo e 3D](#como-atualizar-conteúdo-e-3d)
- [Publicação e SEO](#publicação-e-seo)
- [Créditos](#créditos)

---

## Sobre o projeto

A **FarmaSousa** atende no Centro de Cabaceiras (PB) de segunda a domingo, é credenciada no **Programa Farmácia Popular do Brasil** e oferece entrega gratuita pelo WhatsApp.

O site foi desenhado para responder em segundos o que o cliente precisa no celular: se a farmácia está aberta naquele momento, como chamar no WhatsApp sem fila, quais medicamentos e documentos fazem parte do Farmácia Popular e como chegar à loja. Por ser 100% estático e sem dependências externas em tempo de execução, carrega quase instantaneamente e pode ser hospedado gratuitamente.

## Principais recursos

- **Preloader portal em cápsula fotorrealista (`src/components/preloader.ts`):** uma cápsula de estúdio recortada em duas metades WebP (`13 kB` no total) se abre lateralmente e, via máscara SVG sincronizada frame a frame, revela o próprio site ao vivo por dentro antes de expandir para a tela cheia. Qualquer toque ou tecla pula na hora, e `prefers-reduced-motion` ignora o preloader automaticamente.
- **Header flutuante de vidro fosco:** barra em pílula com `backdrop-filter: blur` que se compacta suavemente no topo durante a rolagem, acompanhada por menu mobile flutuante com foco gerenciado e fechamento por `Esc`.
- **Hero com cápsula 3D ao vivo (`src/scene/capsule.ts`):** objeto procedural em Three.js com reação ao mouse e ao scroll. Só é montado após a primeira pintura quando um Web Worker (`gpuProbe.worker.ts`) confirma GPU real; sem GPU, com economia de dados ou movimento reduzido, exibe o pôster WebP pré-renderizado sem salto de layout.
- **Carrossel Marquee de laboratórios (`src/components/marquee.ts`):** rolagem contínua com 10 logotipos vetoriais oficiais em SVG (`EMS`, `Medley`, `Aché`, `Cimed`, `Neo Química`, `Bayer`, `Sanofi`, `Pfizer`, `Novartis` e `Germed`), pausa no hover revelando as cores originais e pausa automática fora da viewport.
- **Bloco arquitetônico Farmácia Popular:** seção vermelha de alto contraste com a cápsula 3D vermelha e branca, selo oficial do programa, lista das 11 indicações gratuitas (expansível mantendo tudo no HTML para SEO) e abas WAI-ARIA com os documentos necessários para medicamentos, fraldas, absorventes e procuração.
- **Atendimento imediato no WhatsApp (`#como-pedir`):** 3 passos interativos em cards translúcidos sincronizados com o mockup de conversa (horários reais de resposta, status online e indicador de digitação), destacando atendimento rápido e entrega sem taxa.
- **Galeria real da loja e prova social:** carrossel com fotos reais da FarmaSousa (`srcset` em 560 e 900 px), filtros por categoria, arrasto por mouse/toque, paralaxe horizontal e avaliação 5,0 do Google.
- **Fachada dia e noite em tempo real:** ilustração SVG da fachada que muda automaticamente conforme o status real no fuso de Cabaceiras (`America/Fortaleza`), destacando o dia atual na tabela de horários.
- **Controles flutuantes completos:** botão WhatsApp inteligente (se recolhe quando já existe CTA principal visível), selo circular vermelho do Farmácia Popular e botão **Subir ao topo** com anel de progresso no desktop e no mobile.
- **Conformidade legal, SEO e otimização para IAs (AEO/GEO):** rodapé com farmacêutica responsável (CRF), razão social, CNPJ e CNES; JSON-LD completo (`WebSite`, `WebPage` com `speakable`, `BreadcrumbList`, `Pharmacy` com `GeoCoordinates`, laboratórios, avaliação Google e `OrderAction`, além de `FAQPage`); arquivos `public/llms.txt` e `public/llms-full.txt` e `robots.txt` liberando buscadores tradicionais e crawlers de IA (`OAI-SearchBot`, `GPTBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`).

## Capturas de tela

### Celular

<img src="docs/screenshots/mobile-showcase.webp" alt="Quatro telas do site no celular: início, serviços, Farmácia Popular e pedidos pelo WhatsApp" width="100%" />

### Computador

| Laboratórios e serviços | Farmácia Popular |
| :---: | :---: |
| <img src="docs/screenshots/desktop-servicos.webp" alt="Marquee de laboratórios e seção de serviços com comprimido 3D" /> | <img src="docs/screenshots/desktop-farmacia-popular.webp" alt="Bloco vermelho arquitetônico do Programa Farmácia Popular" /> |
| **A loja** | **Como pedir** |
| <img src="docs/screenshots/desktop-a-loja.webp" alt="Galeria com fotos reais da FarmaSousa e avaliação no Google" /> | <img src="docs/screenshots/desktop-como-pedir.webp" alt="Seção de atendimento imediato pelo WhatsApp com passos interativos" /> |

| Horário e fachada | Rodapé e CTA |
| :---: | :---: |
| <img src="docs/screenshots/desktop-horario.webp" alt="Fachada ilustrada da farmácia e tabela de horários" /> | <img src="docs/screenshots/desktop-rodape.webp" alt="Chamada final e rodapé com informações legais" /> |

<details>
<summary>Ver prévia de compartilhamento (Open Graph · 1200×630)</summary>

<br />
<img src="public/og.jpg" alt="Imagem Open Graph minimalista da FarmaSousa com cápsula 3D e logo" width="600" />

</details>

## Stack técnica

| Camada | Ferramenta | Papel no projeto |
| --- | --- | --- |
| Build | [Vite 6](https://vitejs.dev/) + [TypeScript 5](https://www.typescriptlang.org/) | Desenvolvimento, checagem estática e geração do bundle em `dist/` |
| Animações | [GSAP 3.13](https://gsap.com/) | ScrollTrigger (revelações em lote, flutuação e paralaxe dos objetos 3D) |
| 3D | [Three.js r170](https://threejs.org/) | Cápsula procedural do hero ao vivo e gerador dos renders em `public/3d/` |
| Tipografia | [Fontsource Variable](https://fontsource.org/) | `Plus Jakarta Sans` (títulos) e `DM Sans` (corpo), 100% auto-hospedadas |
| Vetores | [opentype.js](https://opentype.js.org/) | Geração dos SVGs oficiais do logo em `scripts/build-logo.mjs` |

Sem frameworks pesados de UI: HTML semântico, CSS moderno e TypeScript modular.

## Segurança e desempenho

- **Zero dependências externas em runtime:** fontes, SVGs, imagens e scripts são todos servidos pelo próprio domínio.
- **Auditoria limpa:** `npm audit` com **0 vulnerabilidades** e SVGs verificados sem scripts inline ou recursos externos.
- **CSP estrita sem `unsafe-inline` em scripts:** script de pré-inicialização isolado em `public/preinit.js`; o `vite.config.ts` injeta `<meta http-equiv="Content-Security-Policy">` automaticamente no build de produção (`dist/index.html`) para proteger inclusive hospedagens sem headers customizados.
- **Headers HTTP endurecidos (`vercel.json`):** `Content-Security-Policy` (com `frame-ancestors 'none'`), `Strict-Transport-Security` (HSTS 2 anos com `preload`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Cross-Origin-Opener-Policy`, `Cross-Origin-Resource-Policy`, `Referrer-Policy` e `Permissions-Policy`.
- **Links externos protegidos:** todos os links `target="_blank"` usam `rel="noopener noreferrer"`.
- **Deploy seguro:** GitHub Actions com permissões mínimas, `npm ci` e `persist-credentials: false`.
- **Acessibilidade e leveza:** carregamento sob demanda de GSAP e Three.js, contraste WCAG AA, suporte completo a `prefers-reduced-motion` e WebP responsivo com dimensões explícitas (zero CLS).

## Estrutura de pastas

```text
farmasousa-site/
├── index.html                   # Página única, SEO e JSON-LD (Pharmacy + FAQPage)
├── 404.html                     # Página de erro autossuficiente
├── vite.config.ts               # Build, injeção de SITE_URL, CSP de produção, sitemap e robots
├── vercel.json                  # Cache imutável e cabeçalhos de segurança HTTP
├── .github/workflows/deploy.yml # Build e publicação automática no GitHub Pages
├── src/
│   ├── main.ts                  # Núcleo interativo (status, menu, abas, FAQ, carrossel, WhatsApp, 3D)
│   ├── motion.ts                # Coreografia GSAP ScrollTrigger e paralaxe dos 3D
│   ├── data.ts                  # Telefone, links e horários (fonte única)
│   ├── style.css                # Design system mobile first, header flutuante, portal e transições
│   ├── components/
│   │   ├── preloader.ts         # Animação do portal em cápsula com máscara SVG sincronizada
│   │   └── marquee.ts           # Carrossel contínuo de laboratórios com pause-on-hover
│   └── scene/
│       ├── capsule.ts           # Cápsula 3D procedural em Three.js
│       ├── clay.ts              # Materiais físicos e iluminação de estúdio
│       └── gpuProbe.worker.ts   # Detecção de GPU real via OffscreenCanvas
├── public/
│   ├── preinit.js               # Pré-inicialização leve do preloader (compatível com CSP estrita)
│   ├── llms.txt                 # Contexto estruturado para IAs (padrão llms.txt)
│   ├── llms-full.txt            # Base factual completa e FAQ para buscadores generativos
│   ├── preloader/               # Metades WebP fotorrealistas da cápsula de entrada
│   ├── labs/                    # 10 logotipos vetoriais oficiais dos laboratórios (SVG)
│   ├── 3d/                      # Objetos e ícones 3D pré-renderizados (WebP transparente)
│   ├── photos/                  # Fotos reais da loja (560 e 900 px)
│   ├── brand/                   # Logos SVG, selo Farmácia Popular e crédito BarrosSoftware
│   └── og.jpg                   # Imagem Open Graph minimalista (1200x630)
├── scripts/
│   ├── build-logo.mjs           # Gera os SVGs oficiais do logo
│   ├── render-3d-assets.mjs     # Re-renderiza os objetos 3D em public/3d/ (requer GPU)
│   └── render-3d.html + .js     # Cena auxiliar usada pelo gerador 3D
└── docs/screenshots/            # Capturas exibidas neste README
```

## Como rodar localmente

Requisito: **Node.js 18+**.

```bash
npm install
npm run dev       # servidor local em http://localhost:5173
npm run build     # checagem TypeScript + build de produção em dist/
npm run preview   # pré-visualização do build em http://localhost:4173
```

## Como atualizar conteúdo e 3D

| O que alterar | Onde editar |
| --- | --- |
| Telefone/WhatsApp, links e horários ao vivo | `src/data.ts` |
| Textos das seções, FAQ, rodapé e dados legais | `index.html` |
| Dados estruturados lidos pelo Google (JSON-LD) | `<script type="application/ld+json">` em `index.html` |
| Fotos reais da loja | `public/photos/` (versões `-560` e `-900`) + tags `<img>` em `index.html` |
| Logotipos de laboratórios | `public/labs/` + bloco `#laboratorios` em `index.html` |
| Cores, fontes e transições | Tokens em `:root` no topo de `src/style.css` |

Para regerar os objetos 3D em `public/3d/` após alterar `src/scene/capsule.ts` ou `scripts/render-3d.js` (requer GPU real):

```bash
npm i --no-save puppeteer-core
node scripts/render-3d-assets.mjs                        # todos os objetos
node scripts/render-3d-assets.mjs tablet cross           # apenas alguns objetos
```

O pôster do hero (`public/3d/hero-pill-*.webp`) é o primeiro quadro da cena 3D do hero (`src/fx/hero3d.ts`). Depois de mudar a cápsula, a pose ou o enquadramento dela, gere de novo (também requer GPU real):

As duas metades da cápsula da abertura (`public/preloader/capsule-{cap,glass}-*.webp`) também saem da cena 3D: rode `node scripts/render-preloader-capsule.mjs` (também precisa de GPU de verdade) depois de mudar a cápsula.

```bash
node scripts/render-hero-poster.mjs
```

## Publicação e SEO

O build gera um site **100% estático** com caminhos relativos (`base: './'`).

- **Vercel (recomendado):** importe o repositório, configure a variável de ambiente `SITE_URL` com o domínio final e publique. Todos os headers de segurança de `vercel.json` (CSP, HSTS, `X-Frame-Options: DENY`) entram em vigor automaticamente.
- **GitHub Pages:** o workflow `.github/workflows/deploy.yml` publica automaticamente a cada push na `master` (com `Settings > Pages > Source: GitHub Actions`).

Para gerar o build apontando para um domínio próprio:

```bash
SITE_URL=https://www.farmasousa.com.br npm run build
```

## Créditos

- **Cliente:** FarmaSousa · Cabaceiras (PB) · [Instagram](https://www.instagram.com/farmaciafarmasousacabaceiras/)
- **Desenvolvimento:** **BarrosSoftware** · contato@barrossoftware.com.br

A marca FarmaSousa e o conteúdo da farmácia pertencem aos seus titulares. O selo "Aqui tem Farmácia Popular" pertence ao Programa Farmácia Popular do Brasil (Ministério da Saúde) e é exibido por credenciamento ativo da unidade.
