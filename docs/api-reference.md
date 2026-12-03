# API reference

Every operation of **Zalo Bot Platform** maps to one method of the
[Zalo Bot API](https://bot.zaloplatforms.com/docs/build-your-bot/):

```
POST https://bot-api.zaloplatforms.com/bot{BOT_TOKEN}/{method}
```

Responses are returned as-is: `{ "ok": true, "result": { ... } }`. When Zalo answers `ok: false`,
the node raises an error with Zalo's `description` and `error_code`. Turn on **Settings → On Error →
Continue** to receive the error as an item instead.

- [Message](#message): [Send Message](#send-message) · [Send Photo](#send-photo) · [Send File](#send-file) · [Send Voice](#send-voice) · [Send Sticker](#send-sticker) · [Send Chat Action](#send-chat-action)
- [Bot](#bot): [Get Info](#get-info) · [Get Updates](#get-updates)
- [Webhook](#webhook): [Set](#set) · [Delete](#delete) · [Get Info](#get-info-1) · [Test](#test)
- [Trigger](#trigger): [events](#events) · [message fields](#message-fields)

---

## Message

Every Message operation needs **Chat ID**. To reply to an incoming message use
`{{ $json.message.chat.id }}`, which works for private and group chats.

Sends count toward the bot's monthly message quota.

### Send Message

`sendMessage`

| Parameter | API field | Required | Notes |
|-----------|-----------|----------|-------|
| Chat ID | `chat_id` | yes | |
| Text | `text` | yes | 1–2000 characters |
| Options → Parse Mode | `parse_mode` | no | `markdown` or `html`. Markup is removed from the displayed text |
| Options → Text Styles (JSON) | `text_styles` | no | Ignored when Parse Mode is set |

**Text Styles** is an array of runs. `start` and `len` count UTF-16 code units (an emoji is 2).

```json
[
  { "start": 0, "len": 5, "st": ["b", "c_db342e"] },
  { "start": 6, "len": 4, "st": ["i", "f_18"] }
]
```

| Code | Style |
|------|-------|
| `b` `i` `u` `s` | bold, italic, underline, strikethrough |
| `f_13` `f_15` `f_18` `f_20` | font size |
| `c_050a19` `c_15a85f` `c_f7b503` `c_f27806` `c_db342e` | default, green, yellow, orange, red |
| `lst_1` `lst_2` | bulleted, numbered list |
| `ind_1` … `ind_5` | indent level |

Unknown codes are ignored by Zalo.

### Send Photo

`sendPhoto`

| Parameter | API field | Required | Notes |
|-----------|-----------|----------|-------|
| Chat ID | `chat_id` | yes | |
| Input Source | | yes | `URL` or `Binary File` |
| Photo URL | `photo` | URL source | Public HTTPS, JPEG / PNG / WebP, **max 2 MB** |
| Input Binary Field | `photo` (multipart) | Binary source | Default `data`, **max 10 MB** |
| Caption | `caption` | no | Max 2000 characters |

### Send File

`sendFile`

| Parameter | API field | Required | Notes |
|-----------|-----------|----------|-------|
| Chat ID | `chat_id` | yes | |
| Input Source | | yes | `URL` or `Binary File` |
| File URL | `file_url` | URL source | Public HTTPS, **max 20 MB** |
| Input Binary Field | `file` (multipart) | Binary source | Default `data`, **max 50 MB** |
| File Name | `file_name` | no | Max 255 characters. Defaults to the name in the URL or binary data |
| Caption | `caption` | no | Max 2000 characters |

Allowed extensions (must match the content):

| Kind | Extensions |
|------|------------|
| Documents | `.pdf` `.doc` `.docx` `.xls` `.xlsx` `.ppt` `.pptx` `.odt` `.ods` `.odp` `.rtf` `.txt` `.csv` |
| Archives | `.zip` `.rar` `.7z` `.gz` |
| Images | `.png` `.jpg` `.jpeg` `.gif` `.webp` |
| Audio / video | `.mp3` `.m4a` `.aac` `.wav` `.mp4` `.mov` |

Zalo errors: `431` invalid URL, `432` unsupported format, `433` file too large.

### Send Voice

`sendVoice`

| Parameter | API field | Required | Notes |
|-----------|-----------|----------|-------|
| Chat ID | `chat_id` | yes | |
| Input Source | | yes | `URL` or `Binary File` |
| Voice URL | `voice_url` | URL source | Public HTTPS `.aac` |
| Input Binary Field | `voice` (multipart) | Binary source | `.aac` only |

Max 16 MB. No caption. Zalo error `428` means the audio is invalid.

### Send Sticker

`sendSticker`

| Parameter | API field | Required | Notes |
|-----------|-----------|----------|-------|
| Chat ID | `chat_id` | yes | |
| Sticker ID | `sticker` | yes | Taken from [stickers.zaloapp.com](https://stickers.zaloapp.com/) |

### Send Chat Action

`sendChatAction`

| Parameter | API field | Required | Notes |
|-----------|-----------|----------|-------|
| Chat ID | `chat_id` | yes | |
| Action | `action` | yes | `typing`. `upload_photo` is listed by Zalo as coming soon |

Send it right before a slow step (an AI Agent, a file download) so the user sees the bot is working.

---

## Bot

### Get Info

`getMe` — no parameters. Returns `id`, `account_name`, `account_type`, `can_join_groups`.

### Get Updates

`getUpdates` — long polling, meant for local development.

| Parameter | API field | Notes |
|-----------|-----------|-------|
| Timeout (Seconds) | `timeout` | Default 30, sent as a string. `0` returns immediately |

Fails while a webhook is set. Run **Webhook → Delete** first, and do not activate a Trigger for the
same bot at the same time.

---

## Webhook

You do not need these when you use **Zalo Bot Platform Trigger**: it sets and deletes its own webhook.
They are useful for debugging and for setups that receive webhooks another way.

### Set

`setWebhook`

| Parameter | API field | Notes |
|-----------|-----------|-------|
| Webhook URL | `url` | Public HTTPS. `localhost`, `127.0.0.1` and private IPs are rejected |
| Secret Token | `secret_token` | 8–256 characters, sent back in the `X-Bot-Api-Secret-Token` header |

Zalo sends a test request when the webhook is saved and returns the outcome in `result.verification`.

### Delete

`deleteWebhook` — no parameters.

### Get Info

`getWebhookInfo` — no parameters. Returns `url` and `updated_at`.

### Test

`testWebhook` — no parameters. Zalo calls the registered URL and returns `result.outcome`:

| Outcome | Meaning |
|---------|---------|
| `webhook.ok` | Reached n8n (2xx) |
| `webhook.http.403` | Blocked by a WAF / CDN / User-Agent rule. See [Cloudflare](troubleshooting.md#cloudflare) |
| `webhook.http.404` | Wrong path, or the workflow is not active |
| `webhook.http.5xx` | n8n returned a server error |
| `webhook.http.other` | Usually a 3xx redirect. Zalo does not follow redirects: register the final URL |
| `webhook.err.tls` | Certificate problem |
| `webhook.err.unreachable` | DNS, firewall or the server is down |

Limited per bot per day. Over the limit Zalo returns `error_code` `426`.

---

## Trigger

**Zalo Bot Platform Trigger** registers `{n8n webhook URL}` with a secret derived from the token
(`SHA256(botToken)` hex, first 32 characters), drops requests whose `X-Bot-Api-Secret-Token` does not
match, unwraps the `{ ok, result }` envelope, and applies the filters below.

One bot has one webhook. Activating a second workflow with a Trigger for the same bot takes the
webhook away from the first.

### Events

| Option | `event_name` |
|--------|--------------|
| Any Message | all events |
| Text Message | `message.text.received` |
| Image Message | `message.image.received` |
| Sticker Message | `message.sticker.received` |
| Voice Message | `message.voice.received` |
| File Message | `message.file.received` |
| Link Message | `message.link.received` |
| Unsupported Message | `message.unsupported.received` |

`message.unsupported.received` replaces the content when the sender belongs to a protected group
(for example a minor). Handle it according to local law, for example by not storing the message.

**Chat Type:** All, Private (`PRIVATE`), Group (`GROUP`). In a group, Zalo only delivers messages that
@mention the bot or reply to it.

### Message fields

| Field | Type | Present |
|-------|------|---------|
| `message.message_id` | string | always |
| `message.date` | number | always, Unix time in ms |
| `message.message_type` | string | `CHAT_TEXT`, `CHAT_PHOTO`, `CHAT_STICKER`, `CHAT_VOICE`, `CHAT_LINK`… |
| `message.from.id` / `display_name` / `is_bot` | | always — the sender |
| `message.chat.id` / `chat_type` | | always — the conversation, **reply here** |
| `message.text` | string | text |
| `message.photo_url`, `message.caption` | string | image |
| `message.sticker`, `message.sticker_url` | string | sticker |
| `message.voice_url` | string | voice |
| `message.file_url`, `message.file_name`, `message.file_size` | string, string, number | file |
| `message.link_url`, `message.title`, `message.description`, `message.thumbnail_url` | string | link |

`file_url`, `photo_url` and `voice_url` are not guaranteed to stay valid. Download them in the same
execution (HTTP Request node, *Response Format: File*) if you need to keep them.
