# n8n-nodes-zalo-bot-platform

n8n community node for [Zalo Bot Platform](https://bot.zaloplatforms.com/docs/build-your-bot/).
Receive messages through a webhook and reply with text, photos, files, voice messages,
stickers and chat actions.

Based on [hecigo/n8n-nodes-zalo-platform](https://github.com/hecigo/n8n-nodes-zalo-platform)
(MIT), extended to cover every method in the Zalo Bot API docs.

## Installation (self-hosted n8n)

**From the n8n UI:** Settings > Community Nodes > Install > `n8n-nodes-zalo-bot-platform`.

**From the command line:**

```bash
cd ~/.n8n/nodes          # create it if missing
npm install n8n-nodes-zalo-bot-platform
# restart n8n
```

**Docker:** run the same `npm install` inside the container in `/home/node/.n8n/nodes`
(a mounted volume keeps it across restarts), then restart the container.

**Without publishing to npm**, build a tarball and install it:

```bash
npm install && npm run build && npm pack      # -> n8n-nodes-zalo-bot-platform-1.0.0.tgz
cd ~/.n8n/nodes && npm install /path/to/n8n-nodes-zalo-bot-platform-1.0.0.tgz
```

> **Queue mode:** install the node on the main instance and on every worker.

Requires n8n >= 1.83.

## Credentials

| Field | Description |
|-------|-------------|
| Bot Token | `{bot_id}:{secret_key}`, received after [creating a bot](https://bot.zaloplatforms.com/docs/create-bot/). Tested with `getMe`. |

## Zalo Bot Platform Trigger

Registers its webhook URL with Zalo when the workflow is activated (`setWebhook`), removes it on
deactivation (`deleteWebhook`), and checks the `X-Bot-Api-Secret-Token` header on every request.
The secret is derived from the token: `SHA256(botToken).hex().substring(0, 32)`.

**Event filter**

| Option | `event_name` |
|--------|--------------|
| Any Message | all |
| Text Message | `message.text.received` |
| Image Message | `message.image.received` |
| Sticker Message | `message.sticker.received` |
| Voice Message | `message.voice.received` |
| File Message | `message.file.received` |
| Link Message | `message.link.received` |
| Unsupported Message | `message.unsupported.received` (sent instead of the content when the sender is in a protected group, e.g. a minor) |

**Chat type filter:** All (default), Private, Group.

Sample output (the `{ ok, result }` envelope is removed):

```json
{
  "event_name": "message.text.received",
  "message": {
    "message_id": "d92b04f6e1a7c3580b4e",
    "date": 1791900030000,
    "message_type": "CHAT_TEXT",
    "from": { "id": "5c1e9a7d3b2f48a6e0d4", "is_bot": false, "display_name": "Nguyen Van A" },
    "chat": { "chat_type": "PRIVATE", "id": "5c1e9a7d3b2f48a6e0d4" },
    "text": "Xin chao"
  }
}
```

Type-specific fields: `text` (text), `photo_url`, `caption` (image), `sticker`, `sticker_url`
(sticker), `voice_url` (voice), `file_url`, `file_name`, `file_size` (file), `link_url`,
`title`, `description`, `thumbnail_url` (link). **Download `file_url` right away**: Zalo does
not keep it valid.

| Expression | Returns |
|------------|---------|
| `{{ $json.message.chat.id }}` | Conversation ID, **use this to reply** |
| `{{ $json.message.from.id }}` | Sender ID (replying to it from a group goes to their private inbox) |
| `{{ $json.message.chat.chat_type }}` | `PRIVATE` or `GROUP` |
| `{{ $json.message.text }}` | Text content |

Groups: the bot is added through the invite link in Zalo Bot Creator by a group admin, and only
receives group messages that @mention it or reply to it. Group IDs start with `zgr-`. Guide in
Vietnamese: [docs/huong-dan-chat.md](docs/huong-dan-chat.md).

## Zalo Bot Platform (action)

All calls are `POST https://bot-api.zaloplatforms.com/bot{TOKEN}/{method}`.

| Resource | Operation | API method | Parameters |
|----------|-----------|------------|------------|
| Message | Send Message | `sendMessage` | Chat ID, Text (1-2000), Options: Parse Mode (`markdown`/`html`), Text Styles (JSON) |
| Message | Send Photo | `sendPhoto` | Chat ID, URL or binary (JPEG/PNG/WebP; 2MB URL, 10MB upload), Caption |
| Message | Send File | `sendFile` | Chat ID, URL or binary (20MB URL, 50MB upload), File Name, Caption |
| Message | Send Voice | `sendVoice` | Chat ID, URL or binary (.aac, 16MB) |
| Message | Send Sticker | `sendSticker` | Chat ID, Sticker ID (from [stickers.zaloapp.com](https://stickers.zaloapp.com/)) |
| Message | Send Chat Action | `sendChatAction` | Chat ID, Action (`typing`; `upload_photo` is "coming soon" at Zalo) |
| Bot | Get Info | `getMe` | — |
| Bot | Get Updates | `getUpdates` | Timeout (seconds) |
| Webhook | Set | `setWebhook` | Webhook URL (public HTTPS), Secret Token (8-256) |
| Webhook | Delete | `deleteWebhook` | — |
| Webhook | Get Info | `getWebhookInfo` | — |
| Webhook | Test | `testWebhook` | — (daily limit, error 426 when exceeded) |

**Binary input:** set *Input Source* to *Binary File* and *Input Binary Field* to the binary
property (default `data`), e.g. the output of an HTTP Request node with *Response Format: File*.
The file is sent as `multipart/form-data` in the field `photo`, `voice` or `file`.

**Text Styles** example: `[{"start":0,"len":5,"st":["b","c_db342e"]}]`. Codes: `b`, `i`, `u`,
`s`, `f_13`/`f_15`/`f_18`/`f_20`, colours `c_15a85f`, `c_f7b503`, `c_f27806`, `c_db342e`, lists
`lst_1`/`lst_2`, indent `ind_1`..`ind_5`. Offsets are UTF-16 code units. Ignored when Parse Mode
is set.

Every send counts toward the bot's monthly message quota. `getUpdates` only works when no webhook
is set, so call Webhook > Delete first.

## Cloudflare

Zalo calls webhooks with `User-Agent: Java/1.8.x`, which Cloudflare blocks by default. For URI
path containing `/webhook`: skip managed WAF rules, and disable Browser Integrity Check. Then run
Webhook > Test: `webhook.ok` means Zalo reaches n8n; `webhook.http.403` means it is still blocked.

## Troubleshooting

| Problem | Fix |
|---------|-----|
| Trigger receives nothing | Cloudflare rules above; run Webhook > Test |
| Bot replies in private inbox, not the group | Chat ID must be `{{ $json.message.chat.id }}` |
| Group messages never trigger | @mention the bot or reply to its message |
| Second workflow stops the first | Both use the same bot: one webhook per bot |
| `getUpdates` empty or failing | Delete the webhook first |
| 401 on credential test | Wrong or revoked token |
| Node missing on workers | Install on every container |

## Development

```bash
npm install
npm test        # builds, then runs test/*.test.js against dist/
npm run lint    # n8n community node rules
```

## License

[MIT](LICENSE)
