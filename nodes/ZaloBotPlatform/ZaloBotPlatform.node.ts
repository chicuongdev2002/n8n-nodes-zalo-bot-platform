import {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeProperties,
	INodeType,
	INodeTypeDescription,
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	JsonObject,
	IHttpRequestOptions,
} from 'n8n-workflow';

export const API_HOST = 'https://bot-api.zaloplatforms.com';
const DOCS = 'See https://bot.zaloplatforms.com/docs/';

/** Operations that send something to a chat and therefore need a Chat ID. */
const CHAT_OPERATIONS = ['sendChatAction', 'sendFile', 'sendMessage', 'sendPhoto', 'sendSticker', 'sendVoice'];

/** Source picker shared by Send Photo / Send Voice / Send File. */
function inputSourceField(operation: string, what: string): INodeProperties {
	return {
		displayName: 'Input Source',
		name: 'inputSource',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'URL', value: 'url', description: `Public HTTPS URL of the ${what}` },
			{ name: 'Binary File', value: 'binary', description: `Upload the ${what} from a binary property of the input item` },
		],
		default: 'url',
		displayOptions: { show: { operation: [operation] } },
	};
}

function binaryPropertyField(operation: string): INodeProperties {
	return {
		displayName: 'Input Binary Field',
		name: 'binaryPropertyName',
		type: 'string',
		required: true,
		default: 'data',
		hint: 'The name of the input binary field containing the file to be uploaded',
		displayOptions: { show: { operation: [operation], inputSource: ['binary'] } },
	};
}

export class ZaloBotPlatform implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Zalo Bot Platform',
		name: 'zaloBotPlatform',
		icon: { light: 'file:zalobot.svg', dark: 'file:zalobot.dark.svg' },
		group: ['output'],
		version: 1,
		usableAsTool: true,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Send messages, photos, files, voice, stickers and manage webhooks via Zalo Bot Platform',
		defaults: {
			name: 'Zalo Bot Platform',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'zaloBotPlatformApi',
				required: true,
			},
		],
		properties: [
			// ------ Resource ------
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Bot', value: 'bot' },
					{ name: 'Message', value: 'message' },
					{ name: 'Webhook', value: 'webhook' },
				],
				default: 'message',
			},

			// ------ Operations ------
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['bot'] } },
				options: [
					{
						name: 'Get Info',
						value: 'getMe',
						description: 'Get information about the bot',
						action: 'Get bot info',
					},
					{
						name: 'Get Updates',
						value: 'getUpdates',
						description: 'Fetch incoming messages via long polling (only when no webhook is set)',
						action: 'Get updates',
					},
				],
				default: 'getMe',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['message'] } },
				options: [
					{
						name: 'Send Chat Action',
						value: 'sendChatAction',
						description: 'Display a typing indicator in a conversation',
						action: 'Send a chat action',
					},
					{
						name: 'Send File',
						value: 'sendFile',
						description: 'Send a document, archive, image, audio or video file',
						action: 'Send a file',
					},
					{
						name: 'Send Message',
						value: 'sendMessage',
						description: 'Send a text message to a user or group',
						action: 'Send a message',
					},
					{
						name: 'Send Photo',
						value: 'sendPhoto',
						description: 'Send a JPEG, PNG or WebP photo to a user or group',
						action: 'Send a photo',
					},
					{
						name: 'Send Sticker',
						value: 'sendSticker',
						description: 'Send a sticker to a user or group',
						action: 'Send a sticker',
					},
					{
						name: 'Send Voice',
						value: 'sendVoice',
						description: 'Send an .aac voice message to a user or group',
						action: 'Send a voice message',
					},
				],
				default: 'sendMessage',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: { show: { resource: ['webhook'] } },
				options: [
					{
						name: 'Delete',
						value: 'deleteWebhook',
						description: 'Remove the current webhook configuration',
						action: 'Delete webhook',
					},
					{
						name: 'Get Info',
						value: 'getWebhookInfo',
						description: 'Get information about the current webhook',
						action: 'Get webhook info',
					},
					{
						name: 'Set',
						value: 'setWebhook',
						description: 'Configure a webhook URL to receive updates',
						action: 'Set webhook',
					},
					{
						name: 'Test',
						value: 'testWebhook',
						description: 'Ask Zalo to call the current webhook URL and report the outcome (daily limit)',
						action: 'Test webhook',
					},
				],
				default: 'setWebhook',
			},

			// ------ Chat ID (all send operations) ------
			{
				displayName: 'Chat ID',
				name: 'chatId',
				type: 'string',
				required: true,
				default: '',
				placeholder: '1234567890',
				description:
					'User ID or Group ID to send to. To reply from the trigger, map <b>message → chat → ID</b>, not <b>message → from → ID</b>: the sender ID always points to their private inbox, even for a group message.',
				displayOptions: { show: { operation: CHAT_OPERATIONS } },
			},

			// ------ Send Message ------
			{
				displayName: 'Text',
				name: 'text',
				type: 'string',
				required: true,
				default: '',
				typeOptions: { rows: 4 },
				placeholder: 'Hello from n8n!',
				description: 'Text message content (1-2000 characters)',
				displayOptions: { show: { operation: ['sendMessage'] } },
			},
			{
				displayName: 'Options',
				name: 'messageOptions',
				type: 'collection',
				placeholder: 'Add option',
				default: {},
				displayOptions: { show: { operation: ['sendMessage'] } },
				options: [
					{
						displayName: 'Parse Mode',
						name: 'parseMode',
						type: 'options',
						options: [
							{ name: 'Markdown', value: 'markdown' },
							{ name: 'HTML', value: 'html' },
						],
						default: 'markdown',
						description: 'Format the text with Markdown or HTML. Takes priority over Text Styles.',
					},
					{
						displayName: 'Text Styles (JSON)',
						name: 'textStyles',
						type: 'json',
						default: '[]',
						placeholder: '[{"start":0,"len":5,"st":["b","c_db342e"]}]',
						description:
							'Array of style runs: start/len in UTF-16 code units, st = list of codes such as b, i, u, s, f_13, f_15, f_18, f_20, c_15a85f, c_f7b503, c_f27806, c_db342e, lst_1, lst_2, ind_1..ind_5. Ignored when Parse Mode is set.',
					},
				],
			},

			// ------ Send Photo ------
			inputSourceField('sendPhoto', 'photo'),
			{
				displayName: 'Photo URL',
				name: 'photo',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'https://example.com/image.jpg',
				description: 'Public HTTPS URL of a JPEG, PNG or WebP image (max 2MB by URL)',
				displayOptions: { show: { operation: ['sendPhoto'], inputSource: ['url'] } },
			},
			binaryPropertyField('sendPhoto'),

			// ------ Send Voice ------
			inputSourceField('sendVoice', 'voice file'),
			{
				displayName: 'Voice URL',
				name: 'voiceUrl',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'https://example.com/voice.aac',
				description: 'Public HTTPS URL of an .aac file (max 16MB)',
				displayOptions: { show: { operation: ['sendVoice'], inputSource: ['url'] } },
			},
			binaryPropertyField('sendVoice'),

			// ------ Send File ------
			inputSourceField('sendFile', 'file'),
			{
				displayName: 'File URL',
				name: 'fileUrl',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'https://example.com/report.pdf',
				description: 'Public HTTPS URL of the file (max 20MB by URL)',
				displayOptions: { show: { operation: ['sendFile'], inputSource: ['url'] } },
			},
			binaryPropertyField('sendFile'),
			{
				displayName: 'File Name',
				name: 'fileName',
				type: 'string',
				default: '',
				placeholder: 'report.pdf',
				description:
					'Name shown to the recipient (max 255 characters). Leave empty to use the name from the URL or the binary data. The extension must match the file.',
				displayOptions: { show: { operation: ['sendFile'] } },
			},

			// ------ Caption (photo + file) ------
			{
				displayName: 'Caption',
				name: 'caption',
				type: 'string',
				default: '',
				placeholder: 'Optional caption...',
				description: 'Caption shown with the photo or file (max 2000 characters)',
				displayOptions: { show: { operation: ['sendPhoto', 'sendFile'] } },
			},

			// ------ Send Sticker ------
			{
				displayName: 'Sticker ID',
				name: 'stickerId',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'bfe458bf64fa8da4d4eb',
				description: 'Sticker identifier, taken from https://stickers.zaloapp.com/',
				displayOptions: { show: { operation: ['sendSticker'] } },
			},

			// ------ Send Chat Action ------
			{
				displayName: 'Action',
				name: 'action',
				type: 'options',
				required: true,
				options: [
					{
						name: 'Typing',
						value: 'typing',
						description: 'Bot is typing a message',
						action: 'Bot is typing a message',
					},
					{
						name: 'Upload Photo',
						value: 'upload_photo',
						description: 'Bot is uploading a photo (marked "coming soon" by Zalo)',
						action: 'Bot is uploading a photo',
					},
				],
				default: 'typing',
				description: 'Type of action to display to the user',
				displayOptions: { show: { operation: ['sendChatAction'] } },
			},

			// ------ Get Updates ------
			{
				displayName: 'Timeout (Seconds)',
				name: 'timeout',
				type: 'number',
				default: 30,
				description: 'Timeout in seconds for long polling. Use 0 for short polling.',
				displayOptions: { show: { operation: ['getUpdates'] } },
			},

			// ------ Set Webhook ------
			{
				displayName: 'Webhook URL',
				name: 'webhookUrl',
				type: 'string',
				required: true,
				default: '',
				placeholder: 'https://your-domain.com/webhook',
				description: 'Public HTTPS URL to receive events (localhost and private IPs are rejected)',
				displayOptions: { show: { operation: ['setWebhook'] } },
			},
			{
				displayName: 'Secret Token',
				name: 'secretToken',
				type: 'string',
				typeOptions: { password: true },
				required: true,
				default: '',
				description: 'Secret token (8-256 characters) sent in X-Bot-Api-Secret-Token header to verify requests',
				displayOptions: { show: { operation: ['setWebhook'] } },
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const credentials = await this.getCredentials('zaloBotPlatformApi');
		const botToken = (credentials.botToken as string).trim();
		const baseUrl = `${API_HOST}/bot${botToken}`;

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;
				const request = await buildRequest.call(this, operation, i);
				const responseData = await apiRequest.call(this, baseUrl, request);

				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(responseData as IDataObject),
					{ itemData: { item: i } },
				);
				returnData.push(...executionData);
			} catch (error) {
				// Errors we raised ourselves already carry node context; anything else
				// (network, timeout, malformed response) gets wrapped so the HTTP
				// details survive into the n8n UI instead of surfacing as a raw throw.
				const nodeError =
					error instanceof NodeApiError || error instanceof NodeOperationError
						? error
						: new NodeApiError(this.getNode(), error as JsonObject, { itemIndex: i, description: DOCS });

				if (this.continueOnFail()) {
					const executionErrorData = this.helpers.constructExecutionMetaData(
						this.helpers.returnJsonArray({ error: nodeError.message }),
						{ itemData: { item: i } },
					);
					returnData.push(...executionErrorData);
					continue;
				}
				throw nodeError;
			}
		}

		return [returnData];
	}
}

interface ZaloRequest {
	endpoint: string;
	/** JSON body. */
	body?: IDataObject;
	/** Multipart upload: text fields plus one file. */
	upload?: { fields: IDataObject; fileField: string; data: Buffer; fileName: string; mimeType: string };
}

async function buildRequest(this: IExecuteFunctions, operation: string, i: number): Promise<ZaloRequest> {
	const param = <T>(name: string, fallback?: T) => this.getNodeParameter(name, i, fallback) as T;

	switch (operation) {
		case 'getMe':
		case 'deleteWebhook':
		case 'getWebhookInfo':
		case 'testWebhook':
			return { endpoint: `/${operation}` };

		case 'getUpdates': {
			const timeout = param<number>('timeout', 30);
			// Zalo documents timeout as a string of seconds; 30 is its default.
			return { endpoint: '/getUpdates', body: timeout !== 30 ? { timeout: String(timeout) } : undefined };
		}

		case 'sendMessage': {
			const body: IDataObject = { chat_id: param<string>('chatId'), text: param<string>('text') };
			const options = param<IDataObject>('messageOptions', {});
			if (options.parseMode) body.parse_mode = options.parseMode;
			if (options.textStyles !== undefined && !options.parseMode) {
				const styles = parseJsonArray.call(this, options.textStyles, 'Text Styles', i);
				if (styles.length) body.text_styles = styles;
			}
			return { endpoint: '/sendMessage', body };
		}

		case 'sendPhoto': {
			const fields: IDataObject = { chat_id: param<string>('chatId') };
			const caption = param<string>('caption', '');
			if (caption) fields.caption = caption;
			if (param<string>('inputSource', 'url') === 'binary') {
				return { endpoint: '/sendPhoto', upload: await binaryUpload.call(this, i, fields, 'photo') };
			}
			return { endpoint: '/sendPhoto', body: { ...fields, photo: param<string>('photo') } };
		}

		case 'sendVoice': {
			const fields: IDataObject = { chat_id: param<string>('chatId') };
			if (param<string>('inputSource', 'url') === 'binary') {
				return { endpoint: '/sendVoice', upload: await binaryUpload.call(this, i, fields, 'voice') };
			}
			return { endpoint: '/sendVoice', body: { ...fields, voice_url: param<string>('voiceUrl') } };
		}

		case 'sendFile': {
			const fields: IDataObject = { chat_id: param<string>('chatId') };
			const caption = param<string>('caption', '');
			const fileName = param<string>('fileName', '');
			if (caption) fields.caption = caption;
			if (fileName) fields.file_name = fileName;
			if (param<string>('inputSource', 'url') === 'binary') {
				return { endpoint: '/sendFile', upload: await binaryUpload.call(this, i, fields, 'file', fileName) };
			}
			return { endpoint: '/sendFile', body: { ...fields, file_url: param<string>('fileUrl') } };
		}

		case 'sendSticker':
			return { endpoint: '/sendSticker', body: { chat_id: param<string>('chatId'), sticker: param<string>('stickerId') } };

		case 'sendChatAction':
			return { endpoint: '/sendChatAction', body: { chat_id: param<string>('chatId'), action: param<string>('action') } };

		case 'setWebhook':
			return {
				endpoint: '/setWebhook',
				body: { url: param<string>('webhookUrl'), secret_token: param<string>('secretToken') },
			};

		default:
			throw new NodeOperationError(this.getNode(), `Unknown operation: ${operation}`, { itemIndex: i });
	}
}

async function binaryUpload(
	this: IExecuteFunctions,
	i: number,
	fields: IDataObject,
	fileField: string,
	fileNameOverride = '',
): Promise<NonNullable<ZaloRequest['upload']>> {
	const propertyName = this.getNodeParameter('binaryPropertyName', i, 'data') as string;
	const binary = this.helpers.assertBinaryData(i, propertyName);
	const data = await this.helpers.getBinaryDataBuffer(i, propertyName);
	return {
		fields,
		fileField,
		data,
		fileName: fileNameOverride || binary.fileName || fileField,
		mimeType: binary.mimeType || 'application/octet-stream',
	};
}

function parseJsonArray(this: IExecuteFunctions, value: unknown, label: string, i: number): unknown[] {
	let parsed = value;
	if (typeof value === 'string') {
		if (!value.trim()) return [];
		try {
			parsed = JSON.parse(value);
		} catch {
			throw new NodeOperationError(this.getNode(), `${label} is not valid JSON`, { itemIndex: i });
		}
	}
	if (!Array.isArray(parsed)) {
		throw new NodeOperationError(this.getNode(), `${label} must be a JSON array`, { itemIndex: i });
	}
	return parsed;
}

/** Builds a multipart/form-data body by hand so it does not depend on the HTTP client's FormData support. */
export function buildMultipart(upload: NonNullable<ZaloRequest['upload']>): { body: Buffer; contentType: string } {
	const boundary = `----n8nZaloBot${Date.now().toString(16)}${Math.random().toString(16).slice(2)}`;
	const quote = (s: string) => s.replace(/["\r\n]/g, '_');
	const parts: Buffer[] = [];
	for (const [key, value] of Object.entries(upload.fields)) {
		if (value === undefined || value === null) continue;
		parts.push(
			Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="${quote(key)}"\r\n\r\n${String(value)}\r\n`, 'utf8'),
		);
	}
	parts.push(
		Buffer.from(
			`--${boundary}\r\nContent-Disposition: form-data; name="${quote(upload.fileField)}"; filename="${quote(upload.fileName)}"\r\nContent-Type: ${upload.mimeType}\r\n\r\n`,
			'utf8',
		),
		upload.data,
		Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8'),
	);
	return { body: Buffer.concat(parts), contentType: `multipart/form-data; boundary=${boundary}` };
}

async function apiRequest(this: IExecuteFunctions, baseUrl: string, request: ZaloRequest): Promise<unknown> {
	const options: IHttpRequestOptions = {
		method: 'POST',
		url: `${baseUrl}${request.endpoint}`,
		json: true,
	};

	if (request.upload) {
		const { body, contentType } = buildMultipart(request.upload);
		options.body = body;
		options.headers = { 'Content-Type': contentType };
		options.json = false;
	} else if (request.body && Object.keys(request.body).length > 0) {
		options.body = request.body;
	}

	let response = await this.helpers.httpRequest(options);
	if (typeof response === 'string') {
		try {
			response = JSON.parse(response);
		} catch {
			// leave as text; the ok-check below will not match
		}
	}

	if (response && typeof response === 'object' && 'ok' in response && !response.ok) {
		const res = response as { description?: string; error?: string; error_code?: number };
		const msg = res.description ?? res.error ?? 'Unknown error';
		const code = res.error_code !== undefined ? ` (error_code ${res.error_code})` : '';
		throw new NodeApiError(this.getNode(), response as JsonObject, {
			message: `Zalo Bot API error: ${msg}${code}`,
			description: DOCS,
		});
	}

	return response;
}
