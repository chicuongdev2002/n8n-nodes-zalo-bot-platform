# Security

Please do not open a public issue for security problems. Use
[GitHub private vulnerability reporting](https://github.com/chicuongdev2002/n8n-nodes-zalo-bot-platform/security/advisories/new)
instead.

## How the package handles secrets

- The bot token is stored in an n8n credential (password field) and is only sent to
  `bot-api.zaloplatforms.com`.
- The trigger derives its webhook secret from the token and drops any request whose
  `X-Bot-Api-Secret-Token` header does not match.
- If a token leaks, regenerate it in Zalo Bot Creator and update the credential. Then deactivate and
  reactivate workflows that use the trigger so the webhook is registered with the new secret.
