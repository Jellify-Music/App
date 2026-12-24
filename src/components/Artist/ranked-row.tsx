import React from 'react'
import { View } from 'nitro-ui-renderer'
import JText from '../Global/components/text'
import { sizableTextMetrics } from '../../theme/tokens'

/** A track row with its place in the list in front. */
export default function RankedRow({ rank, children }: { rank: number; children: React.ReactNode }) {
	return (
		<View layout={{ flexDirection: 'row', alignItems: 'center' }}>
			<View layout={{ width: 32, alignItems: 'center' }}>
				<JText fontSize='3' fontWeight='6' {...sizableTextMetrics('3')}>
					{String(rank)}
				</JText>
			</View>
			<View layout={{ flex: 1 }}>{children}</View>
		</View>
	)
}
