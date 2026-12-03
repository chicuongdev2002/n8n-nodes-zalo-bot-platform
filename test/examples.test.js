// Runs the Code nodes embedded in examples/notify-*.workflow.json against sample payloads,
// with minimal stand-ins for n8n's $input, $() and $getWorkflowStaticData.
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');

const EXAMPLES = path.join(__dirname, '..', 'examples');

function load(file) {
	return JSON.parse(fs.readFileSync(path.join(EXAMPLES, file), 'utf8'));
}

function configOf(wf) {
	const node = wf.nodes.find((n) => n.name === 'Config');
	if (!node) return {};
	return Object.fromEntries(node.parameters.assignments.assignments.map((a) => [a.name, a.value]));
}

/** Runs the Code node `name` of workflow `file` on `items`; returns the output json list. */
function runCode(file, name, items, { config = {}, staticData = {} } = {}) {
	const wf = load(file);
	const node = wf.nodes.find((n) => n.name === name);
	assert.ok(node, `${name} in ${file}`);
	const cfg = { ...configOf(wf), ...config };
	const wrapped = items.map((json) => ({ json }));
	const $input = { all: () => wrapped, first: () => wrapped[0] };
	const $ = (n) => {
		assert.equal(n, 'Config');
		return { first: () => ({ json: cfg }) };
	};
	const $getWorkflowStaticData = () => staticData;
	const fn = new Function('$input', '$', '$getWorkflowStaticData', node.parameters.jsCode);
	return fn($input, $, $getWorkflowStaticData).map((i) => i.json);
}

describe('examples: every notify workflow is well formed', () => {
	for (const file of fs.readdirSync(EXAMPLES).filter((f) => f.startsWith('notify-'))) {
		it(file, () => {
			const wf = load(file);
			const names = new Set(wf.nodes.map((n) => n.name));
			for (const [from, conn] of Object.entries(wf.connections)) {
				assert.ok(names.has(from), from);
				for (const out of conn.main) for (const c of out) assert.ok(names.has(c.node), c.node);
			}
			const send = wf.nodes.find((n) => n.type === 'n8n-nodes-zalo-bot-platform.zaloBotPlatform');
			assert.equal(send.parameters.operation, 'sendMessage');
			assert.equal(send.parameters.text, '={{ $json.text }}');
			for (const n of wf.nodes.filter((x) => x.type === 'n8n-nodes-base.code')) {
				assert.doesNotThrow(() => new Function('$input', '$', '$getWorkflowStaticData', n.parameters.jsCode), n.name);
			}
		});
	}
});

describe('examples: /id', () => {
	const msg = (text, chat) => ({ event_name: 'message.text.received', message: { text, chat, from: { id: 'u1' } } });

	it('answers /id with the group chat ID, even after an @mention', () => {
		const [out] = runCode('notify-get-chat-id.workflow.json', 'Reply with chat ID', [msg('@Bot Notify /id', { id: 'zgr-1', chat_type: 'GROUP' })]);
		assert.equal(out.chatId, 'zgr-1');
		assert.match(out.text, /nhóm này:\nzgr-1/);
	});

	it('ignores other text', () => {
		assert.deepEqual(runCode('notify-get-chat-id.workflow.json', 'Reply with chat ID', [msg('hello', { id: 'u1', chat_type: 'PRIVATE' })]), []);
	});
});

describe('examples: Gmail', () => {
	const mail = { id: 'm1', threadId: 't1', snippet: 'Hi, the invoice is attached', From: 'Alice <alice@corp.com>', Subject: 'Invoice 12' };

	it('formats subject, sender, snippet and link', () => {
		const [out] = runCode('notify-gmail.workflow.json', 'Format email', [mail]);
		assert.equal(out.text, '📧 Invoice 12\n👤 Alice <alice@corp.com>\n\nHi, the invoice is attached\n🔗 https://mail.google.com/mail/u/0/#inbox/t1');
	});

	it('skips senders listed in SKIP_SENDERS', () => {
		assert.deepEqual(runCode('notify-gmail.workflow.json', 'Format email', [{ ...mail, From: 'GitHub <noreply@github.com>' }]), []);
	});

	it('keeps the message under 2000 characters', () => {
		const [out] = runCode('notify-gmail.workflow.json', 'Format email', [{ ...mail, Subject: 'x'.repeat(3000) }]);
		assert.ok(out.text.length <= 2000);
	});
});

describe('examples: Jira', () => {
	const cfg = { config: { JIRA_BASE_URL: 'https://acme.atlassian.net/', MY_ACCOUNT_ID: 'me-1' } };
	const issue = { key: 'APP-7', fields: { summary: 'Login fails', issuetype: { name: 'Bug' }, priority: { name: 'High' } } };
	const run = (body) => runCode('notify-jira.workflow.json', 'Format Jira event', [body], cfg);

	it('issue created', () => {
		const [out] = run({ webhookEvent: 'jira:issue_created', issue, user: { displayName: 'Bob', accountId: 'b' } });
		assert.equal(out.text, '🆕 Issue mới: [APP-7] Login fails\n👤 Bob · Bug · High\n🔗 https://acme.atlassian.net/browse/APP-7');
	});

	it('assigned to me', () => {
		const [out] = run({
			webhookEvent: 'jira:issue_updated',
			issue,
			user: { displayName: 'Bob', accountId: 'b' },
			changelog: { items: [{ field: 'assignee', fromString: null, toString: 'Me', to: 'me-1' }] },
		});
		assert.match(out.text, /^📌 Bạn được giao: \[APP-7\]/);
		assert.match(out.text, /• assignee: — → Me/);
	});

	it('ignores updates that only touch other fields', () => {
		assert.deepEqual(run({ webhookEvent: 'jira:issue_updated', issue, user: { accountId: 'b' }, changelog: { items: [{ field: 'description' }] } }), []);
	});

	it('comment that mentions me', () => {
		const [out] = run({ webhookEvent: 'comment_created', issue, comment: { body: 'ping [~accountid:me-1] please check', author: { displayName: 'Bob', accountId: 'b' } } });
		assert.match(out.text, /^📣 Bạn được nhắc trong \[APP-7\]/);
		assert.match(out.text, /Bob: ping @… please check/);
	});

	it('does not notify about my own actions', () => {
		assert.deepEqual(run({ webhookEvent: 'jira:issue_created', issue, user: { accountId: 'me-1' } }), []);
	});
});

describe('examples: Google Meet reminder', () => {
	const at = (min) => new Date(Date.now() + min * 60000).toISOString();
	const event = (over = {}) => ({
		id: 'ev1',
		summary: 'Daily standup',
		status: 'confirmed',
		start: { dateTime: at(8) },
		end: { dateTime: at(23) },
		hangoutLink: 'https://meet.google.com/abc-defg-hij',
		attendees: [{ email: 'me@x', self: true, responseStatus: 'accepted' }, { email: 'a@x' }, { email: 'b@x' }],
		...over,
	});
	const run = (events, staticData = {}) => runCode('notify-google-meet.workflow.json', 'Pick meetings to remind', events, { staticData });

	it('reminds about a Meet starting within REMIND_MINUTES', () => {
		const [out] = run([event()]);
		assert.match(out.text, /^⏰ 8 phút nữa: Daily standup\n/);
		assert.match(out.text, /· 2 người\n🎥 https:\/\/meet\.google\.com\/abc-defg-hij$/);
	});

	it('reminds only once per meeting', () => {
		const store = {};
		const e = event();
		assert.equal(run([e], store).length, 1);
		assert.equal(run([structuredClone(e)], store).length, 0);
	});

	it('skips meetings too far ahead, without a Meet link, declined, cancelled or all-day', () => {
		assert.deepEqual(run([event({ start: { dateTime: at(30) } })]), []);
		assert.deepEqual(run([event({ hangoutLink: undefined })]), []);
		assert.deepEqual(run([event({ attendees: [{ self: true, responseStatus: 'declined' }] })]), []);
		assert.deepEqual(run([event({ status: 'cancelled' })]), []);
		assert.deepEqual(run([event({ start: { date: '2026-12-03' } })]), []);
	});

	it('reads the Meet link from conferenceData too', () => {
		const [out] = run([event({ hangoutLink: undefined, conferenceData: { entryPoints: [{ entryPointType: 'video', uri: 'https://meet.google.com/xyz' }] } })]);
		assert.match(out.text, /https:\/\/meet\.google\.com\/xyz/);
	});

	it('handles no upcoming events (Google Calendar outputs an empty item)', () => {
		assert.deepEqual(run([{}]), []);
	});
});

describe('examples: GitLab', () => {
	const cfg = { config: { MY_USERNAME: 'cuong' } };
	const project = { path_with_namespace: 'team/api', web_url: 'https://gitlab.com/team/api' };
	const run = (body) => runCode('notify-gitlab.workflow.json', 'Format GitLab event', [body], cfg);

	it('failed pipeline lists the failed jobs', () => {
		const [out] = run({
			object_kind: 'pipeline',
			object_attributes: { id: 42, status: 'failed', ref: 'feature/x' },
			project,
			user: { name: 'An', username: 'an' },
			commit: { title: 'fix login' },
			builds: [{ name: 'test', status: 'failed' }, { name: 'lint', status: 'success' }],
		});
		assert.equal(out.text, '❌ Pipeline LỖI: team/api@feature/x · pipeline #42\n💥 test\n📝 fix login\n👤 An\n🔗 https://gitlab.com/team/api/-/pipelines/42');
	});

	it('green pipeline only on SUCCESS_BRANCHES; running pipelines are ignored', () => {
		assert.equal(run({ object_kind: 'pipeline', object_attributes: { id: 1, status: 'success', ref: 'main' }, project }).length, 1);
		assert.deepEqual(run({ object_kind: 'pipeline', object_attributes: { id: 2, status: 'success', ref: 'dev' }, project }), []);
		assert.deepEqual(run({ object_kind: 'pipeline', object_attributes: { id: 3, status: 'running', ref: 'main' }, project }), []);
	});

	it('new MR where I am reviewer', () => {
		const [out] = run({
			object_kind: 'merge_request',
			object_attributes: { iid: 5, title: 'Add OTP', action: 'open', url: 'https://gitlab.com/team/api/-/merge_requests/5', source_branch: 'otp', target_branch: 'main' },
			project,
			user: { name: 'An', username: 'an' },
			reviewers: [{ username: 'cuong' }],
		});
		assert.match(out.text, /^🆕 MR mới \(bạn là reviewer\): !5 Add OTP\n🌿 otp → main · team\/api/);
	});

	it('comment mentioning me on an MR', () => {
		const [out] = run({
			object_kind: 'note',
			object_attributes: { note: '@cuong can you check?', url: 'https://gitlab.com/n/1', noteable_type: 'MergeRequest' },
			merge_request: { iid: 5, title: 'Add OTP' },
			project,
			user: { name: 'An', username: 'an' },
		});
		assert.match(out.text, /^📣 Bạn được nhắc ở MR !5 Add OTP\n👤 An: @cuong can you check\?/);
	});

	it('does not notify about my own MR or comment', () => {
		assert.deepEqual(run({ object_kind: 'note', object_attributes: { note: 'x' }, project, user: { username: 'cuong' } }), []);
	});
});
