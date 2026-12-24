import { describe, expect, it } from 'vitest'
import { PAGES, parseRoute, pathTo } from './router'

describe('router', () => {
  it('round-trips every page', () => {
    for (const page of PAGES) expect(parseRoute(pathTo(page))).toEqual({ page })
    expect(parseRoute(pathTo('learn', 'white-cross'))).toEqual({ page: 'learn', param: 'white-cross' })
  })

  it('falls back to home for unknown addresses', () => {
    expect(parseRoute('')).toEqual({ page: 'home' })
    expect(parseRoute('#/nope/1')).toEqual({ page: 'home' })
  })
})
