# Changelog

## 1.0.3

Documentation and examples. The node code is unchanged from 1.0.2.

- Proactive notifications: one importable workflow,
  [examples/zalo-notifications.workflow.json](examples/zalo-notifications.workflow.json), pushes
  **Gmail**, **Jira**, **Google Meet** (Calendar reminders) and **GitLab** events to Zalo, and replies
  to `/id` with the chat ID to send to. GitLab uses **GitLab DevFlow Trigger** from
  [n8n-nodes-gitlab-devflow](https://www.npmjs.com/package/n8n-nodes-gitlab-devflow), which polls
  with a `read_api` token and the Developer role: no webhook, no Maintainer role. Guide in Vietnamese: [docs/thong-bao-chu-dong.md](docs/thong-bao-chu-dong.md).
- Tests check the workflow's wiring and run its Code nodes against sample Gmail, Jira, Calendar and GitLab payloads.

## 1.0.2

- Nodes and credential use the Zalo logo as their icon, so they are easy to spot in the n8n node panel.
  The package is a community integration and is not affiliated with Zalo or VNG.

## 1.0.1

Documentation only. The node code is unchanged from 1.0.0.

- New README with a quick start, feature overview and links that work on npm.
- New docs: [API reference](docs/api-reference.md), [Troubleshooting](docs/troubleshooting.md)
  (Cloudflare, `testWebhook` outcomes, Zalo error codes) and a Vietnamese
  [quick start](docs/huong-dan-nhanh.md).
- New importable examples: typing indicator with a markdown reply, and sending a downloaded file.
- Issue and pull request templates, CONTRIBUTING and SECURITY.

## 1.0.0

First release of `n8n-nodes-zalo-bot-platform`, built against the
[Zalo Bot Platform docs](https://bot.zaloplatforms.com/docs/build-your-bot/).

Nodes: **Zalo Bot Platform** (`zaloBotPlatform`) and **Zalo Bot Platform Trigger**
(`zaloBotPlatformTrigger`). Credential: **Zalo Bot Platform API** (`zaloBotPlatformApi`).

**Zalo Bot Platform (action)**, organised by resource:

- **Message:** Send Message, Send Photo, Send Sticker, Send Chat Action,
  **Send Voice** (`sendVoice`, .aac) and **Send File** (`sendFile`, documents, archives,
  images, audio, video).
- Send Photo, Send Voice and Send File take either a public HTTPS URL or a **binary file**
  from the input item, uploaded as `multipart/form-data`.
- Send Message has **Parse Mode** (`markdown` / `html`) and **Text Styles** (`text_styles`
  JSON). Parse Mode wins when both are set, as the API documents.
- **Webhook:** Set, Delete, Get Info and **Test** (`testWebhook`).
- **Bot:** Get Info, Get Updates.
- API errors show Zalo's `error_code` next to the description.

**Zalo Bot Platform Trigger** registers the webhook automatically, verifies the secret token, and
filters by event (text, image, sticker, voice, file, link, unsupported) and chat type.
