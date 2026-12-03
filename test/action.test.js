const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { NodeApiError, NodeOperationError } = require('n8n-workflow');
const { API_BASE, BOT_TOKEN, fixture, runTrigger, runAction } = require('./helpers');

describe('ZaloBot: request mapping', () => {
	const cases = [
		['getMe', {}, '/getMe', undefined],
		['getUpdates', { timeout: 30 }, '/getUpdates', undefined],
		['getUpdates', { timeout: 0 }, '/getUpdates', { timeout: '0' }],
		['sendMessage', { chatId: 'c1', text: 'hi' }, '/sendMessage', { chat_id: 'c1', text: 'hi' }],
		['sendMessage', { chatId: 'c1', text: '*hi*', messageOptions: { parseMode: 'markdown' } }, '/sendMessage', { chat_id: 'c1', text: '*hi*', parse_mode: 'markdown' }],
		['sendMessage', { chatId: 'c1', text: 'hi', messageOptions: { textStyles: '[{"start":0,"len":2,"st":["b"]}]' } }, '/sendMessage', { chat_id: 'c1', text: 'hi', text_styles: [{ start: 0, len: 2, st: ['b'] }] }],
		['sendMessage', { chatId: 'c1', text: 'hi', messageOptions: { parseMode: 'html', textStyles: '[{"start":0,"len":2,"st":["b"]}]' } }, '/sendMessage', { chat_id: 'c1', text: 'hi', parse_mode: 'html' }],
		['sendPhoto', { chatId: 'c1', photo: 'https://x/y.jpg', caption: '' }, '/sendPhoto', { chat_id: 'c1', photo: 'https://x/y.jpg' }],
		['sendPhoto', { chatId: 'c1', inputSource: 'url', photo: 'https://x/y.jpg', caption: 'cap' }, '/sendPhoto', { chat_id: 'c1', photo: 'https://x/y.jpg', caption: 'cap' }],
		['sendVoice', { chatId: 'c1', inputSource: 'url', voiceUrl: 'https://x/v.aac' }, '/sendVoice', { chat_id: 'c1', voice_url: 'https://x/v.aac' }],
		['sendFile', { chatId: 'c1', inputSource: 'url', fileUrl: 'https://x/a.pdf', fileName: '', caption: '' }, '/sendFile', { chat_id: 'c1', file_url: 'https://x/a.pdf' }],
		['sendFile', { chatId: 'c1', inputSource: 'url', fileUrl: 'https://x/a.pdf', fileName: 'b.pdf', caption: 'cap' }, '/sendFile', { chat_id: 'c1', file_url: 'https://x/a.pdf', file_name: 'b.pdf', caption: 'cap' }],
		['sendSticker', { chatId: 'c1', stickerId: 's1' }, '/sendSticker', { chat_id: 'c1', sticker: 's1' }],
		['sendChatAction', { chatId: 'c1', action: 'typing' }, '/sendChatAction', { chat_id: 'c1', action: 'typing' }],
		['setWebhook', { webhookUrl: 'https://h/w', secretToken: 'secret123' }, '/setWebhook', { url: 'https://h/w', secret_token: 'secret123' }],
		['deleteWebhook', {}, '/deleteWebhook', undefined],
		['getWebhookInfo', {}, '/getWebhookInfo', undefined],
		['testWebhook', {}, '/testWebhook', undefined],
	];
	for (const [operation, params, endpoint, body] of cases) {
		it(`${operation} ${JSON.stringify(params)} -> POST ${endpoint}`, async () => {
			const { requests } = await runAction({ params: { operation, ...params } });
			assert.equal(requests.length, 1);
			assert.equal(requests[0].method, 'POST');
			assert.equal(requests[0].url, `${API_BASE}${endpoint}`);
			assert.deepEqual(requests[0].body, body);
		});
	}

	for (const [operation, field, extra] of [
		['sendPhoto', 'photo', { caption: 'cap' }],
		['sendVoice', 'voice', {}],
		['sendFile', 'file', { caption: 'cap', fileName: 'renamed.pdf' }],
	]) {
		it(`${operation} with a binary file sends multipart field "${field}"`, async () => {
			const items = [{ json: {}, binary: { data: { data: Buffer.from('FILEBYTES').toString('base64'), fileName: 'orig.bin', mimeType: 'application/x-test' } } }];
			const { requests, out } = await runAction({
				items,
				params: { operation, chatId: 'c1', inputSource: 'binary', binaryPropertyName: 'data', ...extra },
				respond: () => JSON.stringify({ ok: true, result: { message_id: 'm1' } }),
			});
			const req = requests[0];
			assert.equal(req.url, `${API_BASE}/${operation}`);
			assert.equal(req.json, false);
			const boundary = req.headers['Content-Type'].match(/^multipart\/form-data; boundary=(.+)$/)[1];
			const text = req.body.toString('utf8');
			assert.ok(text.startsWith(`--${boundary}\r\n`));
			assert.ok(text.endsWith(`--${boundary}--\r\n`));
			assert.match(text, /name="chat_id"\r\n\r\nc1\r\n/);
			const expectedName = extra.fileName || 'orig.bin';
			assert.ok(text.includes(`name="${field}"; filename="${expectedName}"\r\nContent-Type: application/x-test\r\n\r\nFILEBYTES\r\n`));
			if (extra.caption) assert.match(text, /name="caption"\r\n\r\ncap\r\n/);
			if (extra.fileName) assert.match(text, /name="file_name"\r\n\r\nrenamed.pdf\r\n/);
			// A JSON string response is parsed back into an object.
			assert.deepEqual(out[0].json, { ok: true, result: { message_id: 'm1' } });
		});
	}

	it('binary upload without the binary property fails clearly', async () => {
		await assert.rejects(
			runAction({ params: { operation: 'sendPhoto', chatId: 'c1', inputSource: 'binary', binaryPropertyName: 'missing' } }),
			/missing/,
		);
	});

	it('invalid Text Styles JSON raises NodeOperationError', async () => {
		await assert.rejects(
			runAction({ params: { operation: 'sendMessage', chatId: 'c1', text: 'hi', messageOptions: { textStyles: '{oops' } } }),
			NodeOperationError,
		);
	});

	it('trims whitespace around the bot token', async () => {
		const { requests } = await runAction({ params: { operation: 'getMe' }, token: ` ${BOT_TOKEN} \n` });
		assert.equal(requests[0].url, `${API_BASE}/getMe`);
	});

	it('runs once per input item, with per-item parameters', async () => {
		const { out, requests } = await runAction({
			items: [{ json: {} }, { json: {} }],
			params: (i) => ({ operation: 'sendMessage', chatId: `c${i}`, text: 't' }),
		});
		assert.deepEqual(requests.map((r) => r.body.chat_id), ['c0', 'c1']);
		assert.deepEqual(out.map((o) => o.pairedItem), [{ item: 0 }, { item: 1 }]);
	});
});

describe('ZaloBot: replying from the trigger', () => {
	// The reported bug: the bot answered a group message in the sender's private
	// inbox. Mapping Chat ID from message.chat.id keeps the reply in the group.
	it('chat.id of a real group message sends the reply to the group', async () => {
		const [trigger] = await runTrigger({ body: fixture('group-text') });
		const { requests } = await runAction({ params: { operation: 'sendMessage', chatId: trigger.message.chat.id, text: 'ok' } });
		assert.equal(requests[0].body.chat_id, trigger.message.chat.id);
		assert.notEqual(requests[0].body.chat_id, trigger.message.from.id);
	});
});

describe('ZaloBot: errors', () => {
	it('ok:false raises NodeApiError with Zalo\'s description', async () => {
		await assert.rejects(
			runAction({ params: { operation: 'sendMessage', chatId: 'c', text: 't' }, respond: () => ({ ok: false, error_code: 400, description: 'chat not found' }) }),
			(e) => e instanceof NodeApiError && e.message === 'Zalo Bot API error: chat not found (error_code 400)',
		);
	});

	it('wraps a network failure in NodeApiError', async () => {
		await assert.rejects(
			runAction({
				params: { operation: 'getMe' },
				respond: () => {
					throw new Error('ECONNRESET');
				},
			}),
			NodeApiError,
		);
	});

	it('an unknown operation raises NodeOperationError', async () => {
		await assert.rejects(runAction({ params: { operation: 'nope' } }), NodeOperationError);
	});

	it('continueOnFail turns the failure into an error item and keeps going', async () => {
		const { out } = await runAction({
			items: [{ json: {} }, { json: {} }],
			params: (i) => ({ operation: 'sendMessage', chatId: `c${i}`, text: 't' }),
			respond: (req) => (req.body.chat_id === 'c0' ? { ok: false, description: 'blocked' } : { ok: true, result: { message_id: 'm' } }),
			continueOnFail: true,
		});
		assert.equal(out.length, 2);
		assert.match(out[0].json.error, /blocked/);
		assert.deepEqual(out[1].json, { ok: true, result: { message_id: 'm' } });
	});
});

describe('ZaloBot: parameter layout', () => {
	const { NodeHelpers } = require('n8n-workflow');
	const { ZaloBot } = require('./helpers');
	const description = new ZaloBot().description;

	// Resolve parameters the way the n8n editor and executor do, then collect issues.
	function resolve(values) {
		const node = { id: '1', name: 'Zalo Bot', type: 'zaloBot', typeVersion: 1, position: [0, 0], parameters: values };
		node.parameters = NodeHelpers.getNodeParameters(description.properties, values, true, false, node, description);
		return { params: node.parameters, issues: NodeHelpers.getNodeParametersIssues(description.properties, node, description) };
	}

	it('defaults to Message > Send Message', () => {
		const { params } = resolve({});
		assert.equal(params.resource, 'message');
		assert.equal(params.operation, 'sendMessage');
	});

	it('covers every Zalo Bot API method, each exactly once', () => {
		const ops = description.properties.filter((p) => p.name === 'operation').flatMap((p) => p.options.map((o) => o.value));
		assert.deepEqual([...ops].sort(), [
			'deleteWebhook', 'getMe', 'getUpdates', 'getWebhookInfo', 'sendChatAction', 'sendFile',
			'sendMessage', 'sendPhoto', 'sendSticker', 'sendVoice', 'setWebhook', 'testWebhook',
		]);
	});

	const filled = {
		setWebhook: ['webhook', { webhookUrl: 'https://h/w', secretToken: 'secret123' }],
		testWebhook: ['webhook', {}],
		deleteWebhook: ['webhook', {}],
		getWebhookInfo: ['webhook', {}],
		getMe: ['bot', {}],
		getUpdates: ['bot', { timeout: 5 }],
		sendMessage: ['message', { chatId: '={{ $json.message.chat.id }}', text: 'hi' }],
		sendPhoto: ['message', { chatId: 'c', photo: 'https://x/y.jpg', caption: 'cap' }],
		sendVoice: ['message', { chatId: 'c', voiceUrl: 'https://x/v.aac' }],
		sendFile: ['message', { chatId: 'c', inputSource: 'binary', binaryPropertyName: 'data' }],
		sendSticker: ['message', { chatId: 'c', stickerId: 's1' }],
		sendChatAction: ['message', { chatId: 'c', action: 'typing' }],
	};

	for (const [operation, [resource, fields]] of Object.entries(filled)) {
		it(`${resource} > ${operation} keeps the filled values and has no issues`, () => {
			const { params, issues } = resolve({ resource, operation, ...fields });
			for (const [k, v] of Object.entries(fields)) assert.deepEqual(params[k], v, k);
			assert.equal(issues, null);
		});
	}

	it('send operations report a missing Chat ID', () => {
		const { issues } = resolve({ resource: 'message', operation: 'sendMessage', text: 'hi' });
		assert.ok(issues.parameters.chatId);
	});
});
