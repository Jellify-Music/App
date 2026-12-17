import React, { useState } from 'react'
import type { BaseItemDto } from '@jellyfin/sdk/lib/generated-client/models'
import { useTranslation } from 'react-i18next'
import type { EventHandler } from '../../types/Events'
import Button from '../Global/utils/button'
import Icon, { type MaterialDesignIconsIconName } from '../Global/components/icon'
import Spinner from '../Global/components/spinner'
import JText from '../Global/components/text'
import { useJellifyLibrary } from '../../stores/auth'
import { useLibraries } from '../../api/queries/libraries'
import { BUTTON_PRESS_STYLES } from '../../configs/styling/elements'
import { usePressable } from '../../theme/pressable'
import { sizableTextMetrics } from '../../theme/tokens'
import OneLibraryMessage from './components/one-library'
import Heading from './components/heading'
import NoLibrariesMessage from './components/no-libraries'
import LoadErrorMessage from './components/loading-error'
import { ScrollView, ScrollViewContent } from 'nitro-ui-renderer'
import { View } from 'unistyles'
import { useTabBarInset } from '../Global/components/Lists/tab-bar-inset'
import { shared, themed } from '../../theme/styles'

const TOGGLE_ITEM_HEIGHT = 38

const hintMetrics = sizableTextMetrics('3')

interface LibrarySelectorProps {
	/**
	 * Called with the selected music library, or `undefined` when no library is selected,
	 * in which case all music libraries are used
	 */
	onLibrarySelected: (selectedLibrary: BaseItemDto | undefined) => void
	onCancel: EventHandler
	primaryButtonText: string
	primaryButtonIcon: MaterialDesignIconsIconName
	cancelButtonText: string
	cancelButtonIcon: MaterialDesignIconsIconName
	title?: string
	showCancelButton?: boolean
	isOnboarding?: boolean
}

interface LibraryToggleItemProps {
	library: BaseItemDto
	isSelected: boolean
	hasMultipleLibraries: boolean
	disabled: boolean
	onPress: () => void
}

function LibraryToggleItem({
	library,
	isSelected,
	hasMultipleLibraries,
	disabled,
	onPress,
}: LibraryToggleItemProps): React.JSX.Element {
	const { t } = useTranslation()

	const press = usePressable({ onPress, disabled, scale: BUTTON_PRESS_STYLES.press })

	return (
		<View
			layout={{
				width: '100%',
				height: TOGGLE_ITEM_HEIGHT,
				alignItems: 'center',
				justifyContent: 'center',
				borderWidth: hasMultipleLibraries ? 1 : 0,
			}}
			style={[
				themed.background(isSelected ? 'primary' : 'background'),
				themed.border(isSelected ? 'primary' : 'borderColor'),
				shared.pill,
			]}
			accessibilityLabel={library.Name!}
			gestureRecognizers={press}>
			<JText
				fontWeight={isSelected ? '8' : '4'}
				color={isSelected ? 'background' : 'neutral'}
				fontSize='3'
				{...sizableTextMetrics('3')}>
				{library.Name ?? t('placeholders.unnamedLibrary')}
			</JText>
		</View>
	)
}

export default function LibrarySelector({
	onLibrarySelected,
	onCancel,
	primaryButtonText,
	primaryButtonIcon,
	cancelButtonText,
	cancelButtonIcon,
	title,
	showCancelButton = true,
	isOnboarding = false,
}: LibrarySelectorProps): React.JSX.Element {
	const { t } = useTranslation()

	const [library] = useJellifyLibrary()

	const { data: libraries = [], isError, isPending } = useLibraries()

	// The selected library filters the user's music. Without one, Jellify uses every music library
	const [selectedLibraryId, setSelectedLibraryId] = useState<string | undefined>(
		library?.musicLibraryId,
	)

	const handleLibrarySelection = () => {
		if (!selectedLibraryId) return onLibrarySelected(undefined)

		const selectedLibrary = libraries?.find((lib) => lib.Id === selectedLibraryId)

		if (selectedLibrary) {
			onLibrarySelected(selectedLibrary)
		}
	}

	const tabBarInset = useTabBarInset(false)

	const hasMultipleLibraries = libraries.length > 1

	const toggleDisabled = !hasMultipleLibraries && !isOnboarding

	const libraryToggleItems = libraries.map((library) => {
		const isSelected: boolean = selectedLibraryId === library.Id!

		return (
			<LibraryToggleItem
				key={library.Id}
				library={library}
				isSelected={isSelected}
				hasMultipleLibraries={hasMultipleLibraries}
				disabled={toggleDisabled}
				onPress={() => setSelectedLibraryId(isSelected ? '' : library.Id!)}
			/>
		)
	})

	return (
		<View
			layout={{ flex: 1, margin: 18, justifyContent: 'flex-end' }}
			testID='library_selection_screen'>
			<Heading title={title ?? t('librarySelector.title')} />

			{!hasMultipleLibraries && !isOnboarding && <OneLibraryMessage />}

			{hasMultipleLibraries && (
				<JText
					fontSize='3'
					color='borderColor'
					textAlign='center'
					lineHeight={hintMetrics.lineHeight}
					layout={{ ...hintMetrics.layout, marginBottom: 18 }}
					testID='library_filter_hint'>
					{!selectedLibraryId
						? t('librarySelector.showingAll')
						: t('librarySelector.tapForAll')}
				</JText>
			)}

			{isPending ? (
				<View
					testID='library_selection_loading'
					layout={{ alignItems: 'center', marginVertical: 18 }}>
					<Spinner size='large' />
				</View>
			) : isError ? (
				<LoadErrorMessage />
			) : libraries.length === 0 ? (
				<NoLibrariesMessage />
			) : (
				// flex 0 sizes it to the libraries (ScrollView defaults to flex 1), and it scrolls once they outgrow the screen
				<ScrollView
					layout={{ flex: 0, flexShrink: 1, marginVertical: 18 }}
					showsVerticalScrollIndicator={false}>
					<ScrollViewContent layout={{ gap: 7 }}>{libraryToggleItems}</ScrollViewContent>
				</ScrollView>
			)}

			<View
				layout={{
					flexDirection: 'row',
					alignItems: 'flex-end',
					gap: 13,
				}}>
				{showCancelButton && (
					<Button
						variant='outlined'
						borderColor='borderColor'
						icon={<Icon name={cancelButtonIcon} size='7' />}
						onPress={onCancel}
						layout={{ flex: 1 }}
						borderWidth={2}>
						{cancelButtonText}
					</Button>
				)}

				<Button
					variant='outlined'
					borderColor='primary'
					disabled={libraries.length === 0}
					icon={<Icon name={primaryButtonIcon} size='7' color='primary' />}
					onPress={handleLibrarySelection}
					testID='let_s_go_button'
					layout={{ flex: 1 }}
					borderWidth={2}>
					<JText color='primary' fontWeight='6' fontSize='3' {...sizableTextMetrics('3')}>
						{primaryButtonText}
					</JText>
				</Button>
			</View>

			{/* Keeps the buttons above the tab bar and miniplayer */}
			{tabBarInset}
		</View>
	)
}
