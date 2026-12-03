# Troubleshooting

Start with **Zalo Bot Platform → Webhook → Test**. It asks Zalo to call your n8n webhook and tells you
what happened (`webhook.ok`, `webhook.http.403`, …). Meanings are in the
[API reference](api-reference.md#test).

## Common problems

| Symptom | Cause | Fix |
|---------|-------|-----|
| Trigger receives nothing | Cloudflare or another WAF blocks Zalo's `Java/1.8` User-Agent | Add the [Cloudflare rules](#cloudflare), then run Webhook → Test |
| Trigger receives nothing, Test says `webhook.http.404` | Workflow not active, or the URL changed | Activate the workflow again. Use the **production** URL, not `/webhook-test/` |
| Test says `webhook.http.other` | n8n URL redirects (http→https, trailing slash, another domain) | Set `WEBHOOK_URL` in n8n to the final public HTTPS URL |
| Test says `webhook.err.tls` | Self-signed or expired certificate | Use a valid public certificate |
| Bot replies in the user's private inbox, not the group | Chat ID mapped to `message.from.id` | Use `{{ $json.message.chat.id }}` |
| Group messages never trigger | Bot not @mentioned or replied to, or Chat Type = Private | Mention the bot by picking it from the `@` list |
| Cannot add the bot to a group | Not a group admin, or the group feature is not open for this bot | Use the invite link from Zalo Bot Creator, confirmed by the group admin |
| A second workflow stops the first one | Both have a Trigger for the same bot | One webhook per bot: use one Trigger and route with a Switch node |
| "Test step" spins forever | The same workflow is active, so the production webhook is registered | Deactivate it while testing, or test with a real message on the active workflow |
| `getUpdates` fails or is empty | A webhook is set | Webhook → Delete first |
| Credential test returns 401 | Token wrong, revoked or regenerated | Copy the current token from Zalo Bot Creator |
| Send Photo error `424` | Not JPEG / PNG / WebP, or over 2 MB by URL | Convert, or switch Input Source to Binary File (10 MB) |
| Send File error `432` / `433` | Extension not allowed / file too large | See the [allowed list](api-reference.md#send-file) |
| Send Voice error `428` | Not an `.aac` file | Convert to AAC first |
| Webhook → Test error `426` | Daily test limit reached | Try again tomorrow |
| Node missing on workers (queue mode) | Installed on the main instance only | Install the package on every container |

## Cloudflare

Zalo calls webhooks with `User-Agent: Java/1.8.0_xxx`. Cloudflare's managed rules and Browser
Integrity Check block it by default, so Zalo gets a `403` and n8n never sees the message.

In the Cloudflare dashboard for your n8n domain, create two rules matching
**URI Path contains `/webhook`** (no trailing slash, so it covers `/webhook/` and `/webhook-test/`):

1. **Security → WAF → Custom rules**: action **Skip**, skip all managed rules (and Super Bot Fight
   Mode if enabled).
2. **Rules → Configuration Rules**: **Browser Integrity Check → Off**.

Run **Webhook → Test** again. `webhook.ok` means Zalo now reaches n8n.

The Trigger still verifies the `X-Bot-Api-Secret-Token` header on every request, so opening the path
to Zalo does not let anyone else post to your workflow.

## Reporting a bug

Open an [issue](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/issues/new/choose) with
your n8n version, package version, the operation, and the node output or error. **Remove your bot
token, user IDs and names first.**
