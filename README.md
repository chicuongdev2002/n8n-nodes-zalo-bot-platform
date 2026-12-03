<p align="center">
  <img src="https://raw.githubusercontent.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/main/nodes/ZaloBotPlatform/zalobot.svg" width="88" alt="Zalo Bot Platform logo">
</p>

<h1 align="center">Zalo Bot Platform for n8n</h1>

<p align="center">
  Connect a Zalo bot to your n8n workflows.<br>
  Receive messages and reply with text, photos, files, voice and stickers.
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/n8n-nodes-zalo-bot-platform"><img src="https://img.shields.io/npm/v/n8n-nodes-zalo-bot-platform?color=0068ff&label=npm" alt="npm version"></a>
  <a href="https://www.npmjs.com/package/n8n-nodes-zalo-bot-platform"><img src="https://img.shields.io/npm/dm/n8n-nodes-zalo-bot-platform?color=0068ff" alt="npm downloads"></a>
  <a href="https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/actions/workflows/ci.yml"><img src="https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/LICENSE"><img src="https://img.shields.io/npm/l/n8n-nodes-zalo-bot-platform?color=0068ff" alt="MIT license"></a>
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#examples">Examples</a> ·
  <a href="https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/docs/api-reference.md">API reference</a> ·
  <a href="https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/docs/troubleshooting.md">Troubleshooting</a> ·
  <a href="https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/docs/huong-dan-nhanh.md">Tiếng Việt</a>
</p>

---

```
User messages your Zalo bot  →  Zalo Bot Platform Trigger  →  your logic / AI Agent  →  Zalo Bot Platform: Send Message
```

## Features

- **Webhook trigger with zero setup.** Activating the workflow registers the webhook with Zalo,
  verifies every request with a secret token, and removes the webhook on deactivation.
- **Every Zalo Bot API method.** Text, photo, file, voice, sticker, typing indicator, bot info,
  long polling and full webhook management, including `testWebhook`.
- **Send files from anywhere.** Photos, voice and files go out from a public URL or straight from
  a binary field of the previous node (HTTP Request, Google Drive, Read File...).
- **Rich text.** Markdown or HTML parse mode, or fine-grained `text_styles` (bold, colours, sizes, lists).
- **Private and group chats.** Filter by event type and chat type; replies land in the right conversation.
- **AI Agent ready.** The action node is marked `usableAsTool`.
- **Proactive notifications.** Push Gmail, Jira, Google Meet and GitLab events to a person or a group,
  with ready-made workflows.

## Quick start

**1. Install** (self-hosted n8n ≥ 1.83)

In n8n, open **Settings → Community Nodes → Install** and enter:

```
n8n-nodes-zalo-bot-platform
```

<details>
<summary>Command line, Docker and queue mode</summary>

```bash
cd ~/.n8n/nodes            # Docker: /home/node/.n8n/nodes inside the container
npm install n8n-nodes-zalo-bot-platform
# then restart n8n
```

In queue mode, install the package on the main instance **and** every worker.

</details>

**2. Create a bot and a credential**

Create a bot with Zalo Bot Creator ([guide](https://bot.zaloplatforms.com/docs/create-bot/)). Zalo sends
you a **Bot Token** in the form `{bot_id}:{secret_key}`. In n8n, create a **Zalo Bot Platform API**
credential and paste the token. The test button calls `getMe`.

**3. Build an echo bot**

| Node | Settings |
|------|----------|
| **Zalo Bot Platform Trigger** | Event: `Text Message` |
| **Zalo Bot Platform** | Resource: `Message` · Operation: `Send Message` · Chat ID: `{{ $json.message.chat.id }}` · Text: `You said: {{ $json.message.text }}` |

Activate the workflow and message your bot. Done.

> [!IMPORTANT]
> Always reply to **`message.chat.id`**. `message.from.id` is the sender: in a group, replying to it
> sends the answer to their private inbox instead of the group.

> [!TIP]
> Behind Cloudflare? Zalo's `Java/1.8` User-Agent is blocked by default. See
> [Cloudflare setup](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/docs/troubleshooting.md#cloudflare),
> then run **Webhook → Test** to confirm Zalo can reach n8n.

## Nodes

### Zalo Bot Platform Trigger

| Option | Values |
|--------|--------|
| Event | Any, Text, Image, Sticker, Voice, File, Link, Unsupported message |
| Chat Type | All, Private, Group |

Output (the `{ ok, result }` envelope is removed):

```json
{
  "event_name": "message.text.received",
  "message": {
    "message_id": "d92b04f6e1a7c3580b4e",
    "date": 1791900030000,
    "message_type": "CHAT_TEXT",
    "from": { "id": "5c1e9a7d3b2f48a6e0d4", "is_bot": false, "display_name": "Nguyen Van A" },
    "chat": { "id": "5c1e9a7d3b2f48a6e0d4", "chat_type": "PRIVATE" },
    "text": "Xin chao"
  }
}
```

### Zalo Bot Platform

| Resource | Operations |
|----------|------------|
| **Message** | Send Message · Send Photo · Send File · Send Voice · Send Sticker · Send Chat Action |
| **Bot** | Get Info · Get Updates |
| **Webhook** | Set · Delete · Get Info · Test |

Parameters, limits and formats for each operation are in the
[API reference](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/docs/api-reference.md).

## Examples

Import any of these with **Workflows → Import from File** (or copy the JSON and paste it on the canvas),
then select your credential on each node.

| Workflow | What it shows |
|----------|---------------|
| [group-reply](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/examples/group-reply.workflow.json) | Reply in the same chat, private or group |
| [typing-then-reply](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/examples/typing-then-reply.workflow.json) | Show "typing…", then answer with styled text |
| [send-file-from-url](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/examples/send-file-from-url.workflow.json) | Download a file with HTTP Request and send it as an upload |
| [notify-gmail](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/examples/notify-gmail.workflow.json) | New important or starred email |
| [notify-jira](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/examples/notify-jira.workflow.json) | Issue created, assigned to you, status changes, mentions |
| [notify-google-meet](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/examples/notify-google-meet.workflow.json) | Reminder before a meeting with a Google Meet link |
| [notify-gitlab](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/examples/notify-gitlab.workflow.json) | Failed pipelines, merge requests, mentions |
| [notify-get-chat-id](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/examples/notify-get-chat-id.workflow.json) | Send `/id` to the bot to get the chat ID the notifications go to |

## Documentation

| | |
|---|---|
| [API reference](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/docs/api-reference.md) | Every operation, parameter, limit and event field |
| [Troubleshooting](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/docs/troubleshooting.md) | Cloudflare, webhook outcomes, common errors |
| [Hướng dẫn nhanh](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/docs/huong-dan-nhanh.md) | Cài đặt và tạo bot đầu tiên (tiếng Việt) |
| [Chat riêng và nhóm](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/docs/huong-dan-chat.md) | `chat.id` vs `from.id`, bot trong nhóm, bộ nhớ AI Agent (tiếng Việt) |
| [Thông báo chủ động](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/docs/thong-bao-chu-dong.md) | Gmail, Jira, Google Meet, GitLab → Zalo (tiếng Việt) |
| [Zalo Bot Platform docs](https://bot.zaloplatforms.com/docs/build-your-bot/) | Official API documentation |

## Contributing

Issues and pull requests are welcome. See
[CONTRIBUTING.md](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/CONTRIBUTING.md)
and the [changelog](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/CHANGELOG.md).

## License

[MIT](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/blob/main/LICENSE).
Not affiliated with Zalo or VNG.
