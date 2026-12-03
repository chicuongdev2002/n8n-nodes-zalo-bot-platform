import {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class ZaloBotPlatformApi implements ICredentialType {
	name = 'zaloBotPlatformApi';
	displayName = 'Zalo Bot Platform API';
	documentationUrl = 'https://bot.zaloplatforms.com/docs/create-bot/';
	icon: Icon = {
		light: 'file:../nodes/ZaloBotPlatform/zalobot.svg',
		dark: 'file:../nodes/ZaloBotPlatform/zalobot.dark.svg',
	};

	properties: INodeProperties[] = [
		{
			displayName: 'Bot Token',
			name: 'botToken',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			placeholder: '12345689:abc-xyz',
			description: 'Bot token received after creating your bot with Zalo Bot Creator (see https://bot.zaloplatforms.com/docs/create-bot/). Format: {bot_id}:{secret_key}',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '=https://bot-api.zaloplatforms.com/bot{{$credentials.botToken}}',
			url: '/getMe',
			method: 'POST',
		},
	};
}
