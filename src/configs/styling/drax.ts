import type { DragItemProps } from '../../hooks/gestures/reorder'

export const itemDraxViewProps: Partial<DragItemProps> = {
	dragHandle: true,
	hoverStyle: {
		opacity: 0.9,
		transform: [
			{
				scale: 1.05,
			},
		],
	},
}
