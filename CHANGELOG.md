# Changelog

## 1.0.0

First release as `n8n-nodes-zalo-bot-platform`, based on
[hecigo/n8n-nodes-zalo-platform](https://github.com/hecigo/n8n-nodes-zalo-platform) 2.2.0 (MIT)
and brought in line with the
[Zalo Bot Platform docs](https://bot.zaloplatforms.com/docs/build-your-bot/).

The nodes are renamed **Zalo Bot Platform** (`zaloBotPlatform`) and **Zalo Bot Platform Trigger**
(`zaloBotPlatformTrigger`), and the credential **Zalo Bot Platform API** (`zaloBotPlatformApi`), so
this package can be installed next to the original without clashing. Workflows built with the original package
must be re-pointed to these nodes.

**Zalo Bot Platform (action)** has one version, organised by resource:

- **Message:** Send Message, Send Photo, Send Sticker, Send Chat Action, plus the new
  **Send Voice** (`sendVoice`, .aac) and **Send File** (`sendFile`, documents, archives,
  images, audio, video).
- Send Photo, Send Voice and Send File take either a public HTTPS URL or a **binary file**
  from the input item, uploaded as `multipart/form-data`.
- Send Message has **Parse Mode** (`markdown` / `html`) and **Text Styles** (`text_styles`
  JSON). Parse Mode wins when both are set, as the API documents.
- **Webhook:** Set, Delete, Get Info and the new **Test** (`testWebhook`).
- **Bot:** Get Info, Get Updates.
- API errors now show Zalo's `error_code` next to the description.

**Zalo Bot Platform Trigger** filters the new event types: voice, file, link and unsupported messages.
