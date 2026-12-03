# Contributing

Bug reports, ideas and pull requests are welcome.

## Development

Requirements: Node.js 20+.

```bash
npm install
npm test          # builds, then runs test/*.test.js against dist/
npm run lint      # n8n community node rules
npm run dev       # tsc --watch
```

Try the node in a local n8n:

```bash
npm run build && npm pack
cd ~/.n8n/nodes && npm install /path/to/n8n-nodes-zalo-bot-platform-<version>.tgz
# restart n8n
```

## Project layout

| Path | Contents |
|------|----------|
| `nodes/ZaloBotPlatform/ZaloBotPlatform.node.ts` | Action node: resources, operations, request building, multipart upload |
| `nodes/ZaloBotPlatform/ZaloBotPlatformTrigger.node.ts` | Webhook trigger: registration, secret check, filters |
| `credentials/ZaloBotPlatformApi.credentials.ts` | Bot token credential |
| `test/` | `node:test` suites and webhook payload fixtures |
| `docs/`, `examples/` | User documentation and importable workflows |

## Pull requests

- Keep parameter names and values stable: saved workflows depend on them.
- Follow the [Zalo Bot Platform docs](https://bot.zaloplatforms.com/docs/build-your-bot/) for field
  names and limits, and link the page in the PR.
- Add or update tests in `test/` for request mapping and filters.
- Add an entry to `CHANGELOG.md`.

## Releasing

1. Bump `version` in `package.json` and add a `## x.y.z` section to `CHANGELOG.md`.
2. Commit and push, then `npm publish --access public`.
3. `git tag vx.y.z && git push origin vx.y.z`: the Release workflow creates the GitHub Release from the changelog section.
