export type RatioId = '9:16' | '4:5' | '3:4' | '1:1' | '4:3' | '16:9'

export const RATIOS: { id: RatioId; label: string; value: number }[] = [
  { id: '9:16', label: 'Story', value: 9 / 16 },
  { id: '4:5', label: '4:5', value: 4 / 5 },
  { id: '3:4', label: '3:4', value: 3 / 4 },
  { id: '1:1', label: '1:1', value: 1 },
  { id: '4:3', label: '4:3', value: 4 / 3 },
  { id: '16:9', label: '16:9', value: 16 / 9 },
]

export const findRatio = (id: RatioId) => RATIOS.find((r) => r.id === id)!

/** Longer than this and phones can no longer hold the picture in a canvas. */
const LONG_SIDE = 3840

/** Pixel size of a picture whose shorter side is `short`, shrunk if the longer one would pass the limit. */
export function outputSize(ratio: number, short: number): [number, number] {
  const width = ratio >= 1 ? short * ratio : short
  const height = ratio >= 1 ? short : short / ratio
  const fit = Math.min(1, LONG_SIDE / Math.max(width, height))
  return [Math.round(width * fit), Math.round(height * fit)]
}
