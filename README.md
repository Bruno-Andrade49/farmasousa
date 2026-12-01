<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/farmasousa-logo-light.svg" />
  <img src="public/brand/farmasousa-logo.svg" alt="FarmaSousa" width="320" />
</picture>

### Site institucional da FarmaSousa, farmácia no Centro de Cabaceiras (PB)

Landing page mobile first com direção visual editorial inspirada em bula de remédio, fotos reais da loja, rolagem suave, status de aberto/fechado ao vivo e pedidos pelo WhatsApp.

![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-3.13-0AE448?logo=greensock&logoColor=black)
![Lenis](https://img.shields.io/badge/Lenis-1.x-111111)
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

- **Direção visual "Bula":** papel, azul-marinho, verde de farmácia e rótulos em fonte monoespaçada, como numa bula de remédio. As seções são numeradas (01 a 06), a faixa "Composição" resume a loja logo na primeira tela e uma tarja verde em movimento fecha o hero. Uma **cruz de LED animada** lembra o letreiro das farmácias (no hero e no chamado final).
- **Fotos reais da loja:** fachada, balcão, medicamentos, gôndolas, mamãe e bebê e fraldas, em WebP com `srcset` (560 e 900 px). A seção "Na loja" fixa na tela e a galeria corre na horizontal com a rolagem (no celular, rolagem lateral com encaixe).
- **Badge flutuante Farmácia Popular:** o selo oficial **"Aqui tem Farmácia Popular"** acompanha a navegação no canto inferior esquerdo, recolhe ao chegar na seção Farmácia Popular e sai da frente dos botões principais.
- **Aberto/fechado ao vivo:** o status curto no menu ("Aberto · fecha 20h"), o status completo e o horário do dia são calculados no fuso de Cabaceiras (`America/Fortaleza`), qualquer que seja o fuso de quem acessa. A tabela de horários destaca o dia atual.
- **Pedido pelo WhatsApp em um toque:** botões com mensagem pronta, um botão flutuante que se esconde quando já existe um botão grande na tela e uma simulação de conversa mostrando como funciona o pedido.
- **Farmácia Popular explicado:** tabela estilo bula com o que pode ser retirado e abas com os documentos necessários (medicamentos, fraldas, absorventes e procuração).
- **Perguntas frequentes:** seis dúvidas respondidas na própria página e também no JSON-LD `FAQPage`, para o Google.
- **Mobile first de verdade:** no celular, o título e o botão do WhatsApp aparecem sem rolar, o menu ocupa a tela inteira e todos os alvos de toque têm no mínimo 44 px.
- **Dados legais e SEO:** o rodapé fecha como uma bula, com farmacêutica responsável e CRF, razão social, CNPJ e CNES, e o site tem dados estruturados `Pharmacy` e `FAQPage` (Schema.org).

## Capturas de tela

### Celular

<img src="docs/screenshots/mobile-showcase.webp" alt="Quatro telas do site no celular: início, Farmácia Popular, como pedir e horários" width="100%" />

### Computador

| Indicações | Farmácia Popular |
| :---: | :---: |
| <img src="docs/screenshots/desktop-indicacoes.webp" alt="Seção de indicações, com a foto do balcão" /> | <img src="docs/screenshots/desktop-farmacia-popular.webp" alt="Seção Farmácia Popular, com a tabela estilo bula" /> |
| **Na loja** | **Como pedir** |
| <img src="docs/screenshots/desktop-na-loja.webp" alt="Galeria horizontal com as fotos reais da loja e o cartão de avaliação" /> | <img src="docs/screenshots/desktop-como-pedir.webp" alt="Seção como pedir, com passos e conversa de exemplo no WhatsApp" /> |

**Onde e quando**

<img src="docs/screenshots/desktop-onde-e-quando.webp" alt="Seção com a fachada da loja, o endereço e o horário de funcionamento" width="100%" />

<details>
<summary>Ver o chamado final e o rodapé</summary>

<img src="docs/screenshots/desktop-rodape.webp" alt="Chamado final e rodapé com dados legais" width="100%" />

</details>

## Tecnologias

| Área | Ferramenta | Uso no projeto |
| --- | --- | --- |
| Build | [Vite 6](https://vitejs.dev/) + [TypeScript 5](https://www.typescriptlang.org/) | Desenvolvimento, build estático e checagem de tipos |
| Animação | [GSAP 3.13](https://gsap.com/) | ScrollTrigger (pin da galeria, parallax, revelações) e SplitText nos títulos, carregados sob demanda |
| Rolagem | [Lenis](https://lenis.darkroom.engineering/) | Rolagem suave, integrada ao ScrollTrigger e ligada só quando há movimento permitido |
| Tipografia | [Fontsource](https://fontsource.org/) | Bricolage Grotesque (títulos), Geist (texto) e Geist Mono (rótulos), servidas pelo próprio site |
| Logos | [opentype.js](https://opentype.js.org/) | Script que converte as letras reais do logo em vetores SVG |

Não há framework de interface: o site é HTML semântico, CSS puro e TypeScript.

## Desempenho e acessibilidade

- **Carregamento sob demanda:** o GSAP e o Lenis (cerca de 56 kB comprimidos) só são baixados na primeira interação. A primeira tela não depende de JavaScript: a animação de entrada do hero é só CSS.
- **Imagens:** WebP em duas larguras com `srcset`/`sizes`, `width` e `height` reais (sem salto de layout), `loading="lazy"` em tudo, exceto a fachada do hero.
- **Economia de processamento:** a cruz de LED pausa quando sai da tela ou quando a aba fica em segundo plano. Só `transform`, `opacity` e `clip-path` são animados.
- **Fontes:** só os conjuntos de caracteres latinos são carregados, com `font-display: swap`, e Bricolage e Geist têm `preload`.
- **Movimento reduzido:** com `prefers-reduced-motion` ativado no aparelho, não há tarja em movimento, pin, parallax, divisão de títulos nem rolagem suave; a cruz de LED fica acesa e parada e todo o conteúdo já aparece.
- **Acessibilidade:** contraste WCAG AA nos textos, foco visível em todos os controles, abas no padrão WAI-ARIA com navegação por setas, menu em tela cheia com foco preso e fechamento por Esc, link "Pular para o conteúdo", status com `aria-live` e elementos decorativos ocultos dos leitores de tela.

## Estrutura do projeto

```text
farmasousa-site/
├── index.html                  # Página única: conteúdo, SEO e JSON-LD (Pharmacy e FAQPage)
├── 404.html                    # Página "não encontrada" (autossuficiente)
├── vercel.json                 # Build, cache e cabeçalhos para a Vercel
├── .github/workflows/deploy.yml # Publicação automática no GitHub Pages
├── src/
│   ├── main.ts                 # Núcleo leve: status, menu, abas, LED, nav ativa, badge Farmácia Popular, scroll
│   ├── motion.ts               # Lenis + GSAP (pin da galeria, parallax, revelações), carregado sob demanda
│   ├── style.css               # Estilos (tokens, componentes e responsivo)
│   └── data.ts                 # Telefone, links e horários (fonte única)
├── public/
│   ├── photos/                 # Fotos reais da loja (WebP, 560 e 900 px)
│   ├── brand/                  # Logos SVG, crédito BarrosSoftware, selo Farmácia Popular
│   ├── favicon.svg
│   └── og.jpg                  # Imagem de compartilhamento (WhatsApp e redes sociais)
├── scripts/build-logo.mjs      # Gera os logos SVG a partir das fontes reais
├── img2threejs/                # Registro histórico da modelagem do logo 3D (não usado no site)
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
