<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="public/brand/farmasousa-logo-light.svg" />
  <img src="public/brand/farmasousa-logo.svg" alt="FarmaSousa" width="320" />
</picture>

### Site institucional da FarmaSousa, farmácia no Centro de Cabaceiras (PB)

Landing page mobile first com logo 3D em tempo real, animações de scroll, status de aberto/fechado ao vivo e pedidos pelo WhatsApp.

![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-r170-000000?logo=threedotjs&logoColor=white)
![GSAP](https://img.shields.io/badge/GSAP-3.13-0AE448?logo=greensock&logoColor=black)
![Lottie](https://img.shields.io/badge/Lottie-web-00DDB3)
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

- **Hero com logo 3D:** o logo FS+ é modelado em código com Three.js, carregado sob demanda após a pintura inicial e reage ao mouse e à rolagem. Atrás dele, uma **cruz de LED animada** lembra o letreiro das farmácias.
- **Badge flutuante Farmácia Popular:** o selo oficial **"Aqui tem Farmácia Popular"** acompanha a navegação no canto inferior esquerdo em formato circular, recolhe ao chegar na seção Farmácia Popular e volta a acompanhar quando o usuário sai dela.
- **Aberto/fechado ao vivo:** o status e o horário do dia são calculados no fuso de Cabaceiras (`America/Fortaleza`), qualquer que seja o fuso de quem acessa. A tabela de horários destaca o dia atual.
- **Pedido pelo WhatsApp em um toque:** botões com mensagem pronta, um botão flutuante que se esconde quando já existe um botão grande na tela e uma simulação de conversa mostrando como funciona o pedido.
- **Farmácia Popular explicado:** lista do que pode ser retirado e abas com os documentos necessários (medicamentos, fraldas, absorventes e procuração).
- **Fachada ilustrada:** uma ilustração em SVG da loja se desenha durante a rolagem, e a placa da porta mostra "ABERTO" ou "FECHADO" conforme o horário real.
- **Mobile first de verdade:** no celular, o título e os botões principais aparecem sem rolar. Todos os alvos de toque têm no mínimo 44 px, e o layout respeita a área segura dos iPhones.
- **Detalhes de acabamento:** carregamento imediato sem tela de bloqueio, barra de progresso da rolagem, rolagem suave até as seções, cabeçalho fixo e botão de voltar ao topo com anel de progresso.
- **Dados legais e SEO:** o rodapé traz responsável técnico com CRF, razão social, CNPJ e CNES, e o site tem dados estruturados `Pharmacy` (Schema.org) para o Google.

## Capturas de tela

### Celular

<img src="docs/screenshots/mobile-showcase.webp" alt="Quatro telas do site no celular: início, Farmácia Popular, como pedir e horários" width="100%" />

### Computador

| Serviços | Farmácia Popular |
| :---: | :---: |
| <img src="docs/screenshots/desktop-servicos.webp" alt="Seção de serviços" /> | <img src="docs/screenshots/desktop-farmacia-popular.webp" alt="Seção Farmácia Popular" /> |
| **Como pedir** | **Horário e endereço** |
| <img src="docs/screenshots/desktop-como-pedir.webp" alt="Seção como pedir, com conversa de exemplo no WhatsApp" /> | <img src="docs/screenshots/desktop-visite.webp" alt="Seção com a fachada ilustrada e o horário de funcionamento" /> |

<details>
<summary>Ver o chamado final e o rodapé</summary>

<img src="docs/screenshots/desktop-rodape.webp" alt="Chamado final e rodapé com dados legais" width="100%" />

</details>

## Tecnologias

| Área | Ferramenta | Uso no projeto |
| --- | --- | --- |
| Build | [Vite 6](https://vitejs.dev/) + [TypeScript 5](https://www.typescriptlang.org/) | Desenvolvimento, build estático e checagem de tipos |
| 3D | [Three.js](https://threejs.org/) | Logo FS+ procedural, cápsulas e comprimidos em órbita |
| Animação | [GSAP 3.13](https://gsap.com/) | ScrollTrigger, SplitText e DrawSVG (carregados sob demanda) |
| Ícones animados | [lottie-web](https://github.com/airbnb/lottie-web) | Check, relógio e pin, com as animações escritas em código |
| Tipografia | [Fontsource](https://fontsource.org/) | Bricolage Grotesque (títulos) e Inter (texto), servidas pelo próprio site |
| Logos | [opentype.js](https://opentype.js.org/) | Converte as letras reais do logo em vetores SVG |

Não há framework de interface: o site é HTML semântico, CSS puro e TypeScript.

## Desempenho e acessibilidade

- **Carregamento sob demanda:** a cena 3D e o player Lottie são baixados à parte, só quando são usados. Se o navegador não tiver WebGL, aparece o logo em SVG no lugar.
- **Economia de processamento:** a cena 3D e a cruz de LED pausam quando saem da tela ou quando a aba fica em segundo plano.
- **Fontes:** só os conjuntos de caracteres latinos são carregados, com `font-display: swap`. O CSS bloqueia a renderização de propósito, para a página não aparecer sem estilo por um instante.
- **Movimento reduzido:** com `prefers-reduced-motion` ativado no aparelho, o site tira os deslocamentos, a rolagem passa a ser instantânea e a cruz de LED fica acesa e parada.
- **Acessibilidade:** contraste WCAG AA nos textos e 3:1 nos contornos de foco, inclusive sobre fundos escuros. Abas seguem o padrão WAI-ARIA com navegação por setas, há link "Pular para o conteúdo", o status usa `aria-live` e os elementos decorativos ficam ocultos dos leitores de tela.

## Estrutura do projeto

```text
farmasousa-site/
├── index.html                  # Página única: conteúdo, SEO e JSON-LD
├── 404.html                    # Página "não encontrada" (autossuficiente)
├── vercel.json                 # Build, cache e cabeçalhos para a Vercel
├── .github/workflows/deploy.yml # Publicação automática no GitHub Pages
├── src/
│   ├── main.ts                 # Núcleo leve: status, abas, menu, badge Farmácia Popular, scroll
│   ├── motion.ts               # Animações de rolagem (GSAP, carregado sob demanda)
│   ├── style.css               # Estilos (paleta, componentes e responsivo)
│   ├── data.ts                 # Telefone, links e horários (fonte única)
│   ├── scene/
│   │   ├── heroScene.ts        # Cena Three.js da hero (luz, órbita, pausa fora da tela)
│   │   └── createFsLogoModel.ts  # Modelo 3D do logo FS+ e dos comprimidos
│   ├── lottie/animations.ts    # Animações Lottie geradas em código
│   └── brand/paths.ts          # Contornos vetoriais do logo (gerado por script)
├── public/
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

Se mudar o logo, gere os vetores de novo com `node scripts/build-logo.mjs`.

## Como atualizar as informações

| O que mudar | Onde |
| --- | --- |
| Telefone/WhatsApp, links e horários usados no status e na tabela | `src/data.ts` |
| Textos das seções, horário do rodapé e dados legais | `index.html` |
| Horários e telefones lidos pelo Google (JSON-LD) | bloco `application/ld+json` no `<head>` do `index.html` |
| Cores e fontes | variáveis em `:root`, no início de `src/style.css` |

> Ao mudar um horário, atualize os três lugares: `src/data.ts`, o rodapé e o JSON-LD.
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
- JSON-LD com `WebSite`, `WebPage` e `Pharmacy` (endereço, telefones, horários, CNPJ, formas de pagamento e redes sociais).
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
