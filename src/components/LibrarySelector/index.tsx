import React, { useState } from 'react'
import { View } from 'nitro-ui-renderer'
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
import { backgroundColorClass, borderColorClass } from '../../theme/classes'
import { radiusTokens, sizableTextMetrics, spaceTokens } from '../../theme/tokens'
import OneLibraryMessage from './components/one-library'
import Heading from './components/heading'
import NoLibrariesMessage from './components/no-libraries'
import LoadErrorMessage from './components/loading-error'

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
			className={[
				backgroundColorClass[isSelected ? 'primary' : 'background'],
				borderColorClass[isSelected ? 'primary' : 'borderColor'],
			].join(' ')}
			layout={{
				width: '100%',
				height: TOGGLE_ITEM_HEIGHT,
				alignItems: 'center',
				justifyContent: 'center',
				borderWidth: hasMultipleLibraries ? 1 : 0,
			}}
			style={{ cornerRadius: radiusTokens['2'] }}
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
			layout={{ flex: 1, margin: spaceTokens['4'], justifyContent: 'flex-end' }}
			testID='library_selection_screen'>
			<Heading title={title ?? t('librarySelector.title')} />

			{!hasMultipleLibraries && !isOnboarding && <OneLibraryMessage />}

			{hasMultipleLibraries && (
				<JText
					fontSize='3'
					color='borderColor'
					textAlign='center'
					lineHeight={hintMetrics.lineHeight}
					layout={{ ...hintMetrics.layout, marginBottom: spaceTokens['4'] }}
					testID='library_filter_hint'>
					{!selectedLibraryId
						? t('librarySelector.showingAll')
						: t('librarySelector.tapForAll')}
				</JText>
			)}

			<View layout={{ flexShrink: 1 }}>
				{isPending ? (
					<View testID='library_selection_loading' layout={{ alignItems: 'center' }}>
						<Spinner size='large' />
					</View>
				) : isError ? (
					<LoadErrorMessage />
				) : libraries.length === 0 ? (
					<NoLibrariesMessage />
				) : (
					<View
						layout={{ marginVertical: spaceTokens['4'] }}
						style={{ cornerRadius: radiusTokens['2'] }}>
						{libraryToggleItems}
					</View>
				)}

				<View
					layout={{
						flexDirection: 'row',
						flexShrink: 1,
						alignItems: 'flex-end',
						gap: spaceTokens['3'],
					}}>
					{showCancelButton && (
						<Button
							variant='outlined'
							borderColor='borderColor'
							icon={<Icon name={cancelButtonIcon} size='7' />}
							onPress={onCancel}
							layout={{ flex: 1 }}
							borderWidth='1'>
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
						borderWidth='1'>
						<JText
							color='primary'
							fontWeight='6'
							fontSize='3'
							{...sizableTextMetrics('3')}>
							{primaryButtonText}
						</JText>
					</Button>
				</View>
			</View>
		</View>
	)
}
