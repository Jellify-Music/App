import { ViewInsets } from './ViewInsets.nitro'

const viewInsets = new ViewInsets()

export const getTextInsets = (testID: string): number[] => viewInsets.getTextInsets(testID)
