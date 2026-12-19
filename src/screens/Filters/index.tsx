import Filters from '../../components/Filters/index'
import type { FiltersProps } from '../Library/types'

export default function FiltersSheet({ route }: FiltersProps): React.JSX.Element {
	return <Filters currentTab={route.params?.currentTab} />
}
