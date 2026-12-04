import { QueryKeys } from '../../../enums/query-keys'
import type { JellifyUser } from '../../../types/JellifyUser'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models/base-item-dto'

const UserDataQueryKey = (user: JellifyUser, itemId: BaseItemDto['Id']) => [
	QueryKeys.UserData,
	user.id,
	itemId,
]

export default UserDataQueryKey
