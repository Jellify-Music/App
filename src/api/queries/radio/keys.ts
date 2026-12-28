export enum InternetRadiosQueryKeys {
	All = 'INTERNET_RADIOS',
}

export const InternetRadiosQueryKey = (
	serverId: string | undefined,
	userId: string | undefined,
) => [InternetRadiosQueryKeys.All, serverId, userId]
