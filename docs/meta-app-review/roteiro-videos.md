# App Review da Meta: roteiro dos 2 vídeos (BarrosChat)

Fonte das regras: https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/app-review (lido em 2026-12-07)

## Regras da Meta
- Um vídeo **por permissão**. Nunca juntar os dois.
- Precisa ser **gravação de tela**; print não vale.
- Cada permissão precisa do vídeo **e** da descrição escrita.
- Conferir no fim se o pedido foi **enviado** (rascunho não é analisado).
- A página não define idioma, duração nem formato. Os cuidados abaixo sobre isso são recomendação nossa.

## Antes de gravar
- Gravar com a **Ferramenta de Captura** do Windows (Win + Shift + S, ícone de câmera) ou OBS. MP4, 1080p, até uns 2 minutos, sem áudio.
- Fechar abas, notificações, bandeja de ícones e conversas pessoais.
- **O token de acesso não pode aparecer.** Gravar só a área necessária e cobrir o token com uma tarja na edição. Se vazar, gerar outro.
- Número de destino: o **seu**. Nunca o de cliente nem o da farmácia.
- Na Etapa 1, adicionar o seu número como destinatário de teste e confirmar o código **antes** de gravar.

---

## Vídeo 1: enviar mensagem (`whatsapp_business_messaging`)
Arquivo: `video1-enviar-mensagem.mp4`

Preparar: lado a lado, o painel do app e o WhatsApp Web (ou o celular espelhado) numa conversa **vazia** com o número de teste.

| # | O que fazer | Legenda na tela (inglês) |
|---|---|---|
| 1 | Mostrar o painel do app com o nome **BarrosChat** | `BarrosChat app in the Meta App Dashboard` |
| 2 | Abrir **Etapa 1. Experimente**, com o número de teste e o destinatário | `Test business phone number and test recipient` |
| 3 | Mostrar o comando/botão de envio (token coberto) | `Sending a message through the WhatsApp Cloud API` |
| 4 | Enviar o modelo `hello_world` | `Request sent` |
| 5 | Mostrar a mensagem chegando no WhatsApp; esperar 3 s | `Message delivered to the WhatsApp client` |

## Vídeo 2: criar modelo (`whatsapp_business_management`)
Arquivo: `video2-criar-modelo.mp4`

Caminho: **Gerenciador do WhatsApp → Modelos de mensagem → Criar modelo**.

Dados do modelo:
- Categoria: **Utilidade**
- Nome: `pedido_pronto_retirada`
- Idioma: **Português (BR)**
- Corpo:
  ```
  Olá, {{1}}! Seu pedido já está separado. Você pode retirar na loja até as {{2}}.
  ```
- Exemplos: `{{1}}` = `Maria`, `{{2}}` = `18h`

| # | O que fazer | Legenda na tela (inglês) |
|---|---|---|
| 1 | Mostrar o Gerenciador do WhatsApp com a conta de teste | `WhatsApp Manager` |
| 2 | Abrir Modelos de mensagem e clicar em Criar modelo | `Creating a new message template` |
| 3 | Preencher categoria, nome, idioma, corpo e exemplos | `Utility template: order ready for pickup` |
| 4 | Enviar para análise | `Submitting the template` |
| 5 | Mostrar o modelo na lista com o status; esperar 3 s | `Template created` |

---

## Descrições para colar no pedido

### whatsapp_business_messaging
```
BarrosChat is a customer service platform that BarrosSoftware is building for small local businesses in Brazil, starting with pharmacies. Each onboarded business uses it to answer its own customers on WhatsApp.

We use whatsapp_business_messaging to receive customer messages and to send automatic replies on behalf of the businesses that onboard through Embedded Signup with WhatsApp Business app coexistence. The automatic replies show a menu, answer common questions such as opening hours, address and public pharmacy programs, collect a prescription photo or a product name, and ask for a satisfaction rating at the end. Business staff answer customers from the WhatsApp Business app or WhatsApp Web; those messages are mirrored to the BarrosChat panel through message echo webhooks so the team can follow the queue and conversation history. We do not send marketing messages.

The video shows a message being sent through the Cloud API with our app's test number and delivered to a WhatsApp client.
```

### whatsapp_business_management
```
We use whatsapp_business_management to access the WhatsApp Business assets of the businesses that onboard to BarrosChat through Embedded Signup: their WhatsApp Business Account, business phone number, message templates and webhooks.

With this permission we subscribe our app to each client's webhooks so that incoming messages reach their panel, read the phone number status, and create and check the status of their message templates. We only access the accounts of businesses that explicitly connect to BarrosChat.

The video shows a message template being created in WhatsApp Manager.
```

## Antes de enviar
- [ ] Verificação da empresa aprovada
- [ ] As descrições continuam verdadeiras (se o BarrosChat mudar de escopo, ajustar o texto)
- [ ] Token não aparece em nenhum quadro
- [ ] Dois arquivos separados, cada um na sua permissão
- [ ] Status do pedido: enviado, não rascunho
