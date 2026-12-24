import { describe, expect, it } from 'vitest'
import { defaultSquare } from './colorDetection'
import { fitMedia } from './fitMedia'

const phone = { width: 390, height: 560 }

describe('fitMedia', () => {
  it('fills a phone screen with a portrait camera', () => {
    const size = fitMedia({ width: 720, height: 1280 }, phone, 'fill')
    expect(size.width).toBeGreaterThanOrEqual(phone.width - 0.01)
    expect(size.height).toBeGreaterThanOrEqual(phone.height - 0.01)
  })

  it('never crops the guide square, even with a landscape camera on a phone', () => {
    const size = fitMedia({ width: 1280, height: 720 }, phone, 'fill')
    expect(defaultSquare(size.width, size.height).size).toBeLessThanOrEqual(phone.width)
  })

  it('shows the whole picture in contain mode', () => {
    expect(fitMedia({ width: 1000, height: 500 }, phone, 'contain')).toEqual({ width: 390, height: 195 })
  })
})
