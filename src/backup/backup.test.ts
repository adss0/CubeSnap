import { describe, expect, it } from 'vitest'
import { STANDARD_SCHEME, parseScheme } from '../cube/scheme'
import { solvedColors } from '../cube/state'
import { parseSessions } from '../practice/sessions'
import { parseTrainer } from '../trainer/record'
import { fromBackup, mergeData, toBackup, type AppData } from './backup'

const data = (change: Partial<AppData> = {}): AppData => ({
  cube: { colors: solvedColors(), mode: 'beginner', solution: undefined },
  scheme: STANDARD_SCHEME,
  lessons: ['cross'],
  sessions: parseSessions(null),
  times: [{ ms: 9000, scramble: 'R U', at: 1, penalty: '+2' }],
  trainer: parseTrainer({ chosen: ['sune'], times: [{ case: 'sune', ms: 2000, at: 5 }] }),
  ...change,
})

describe('backup', () => {
  it('comes back the same', () => {
    expect(fromBackup(toBackup(data()))).toEqual(data())
  })

  it('explains files it cannot use', () => {
    expect(() => fromBackup('not json')).toThrow('could not be read')
    for (const text of ['null', '[]', '{"app":"other"}', '{"app":"cubesnap","version":1}']) {
      expect(() => fromBackup(text)).toThrow('not a CubeSnap backup')
    }
    expect(() => fromBackup('{"app":"cubesnap","version":2,"data":{}}')).toThrow('newer version')
  })

  it('adds history without doubling it', () => {
    const theirs = data({ times: [...data().times, { ms: 8000, scramble: 'F', at: 2 }], lessons: ['cross', 'middle'] })
    const merged = mergeData(data(), theirs)
    expect(merged.times.map((t) => t.at)).toEqual([1, 2])
    expect(merged.lessons).toEqual(['cross', 'middle'])
    expect(mergeData(merged, theirs)).toEqual(merged)
  })

  it('brings sessions along, and never hides a time', () => {
    const theirs = data({
      sessions: parseSessions({ sessions: [{ id: 'oh', name: 'One-handed' }], current: 'oh' }),
      times: [
        { ms: 1, scramble: '', at: 7, session: 'oh' },
        { ms: 1, scramble: '', at: 8, session: 'lost' },
      ],
    })
    const merged = mergeData(data(), theirs)
    expect(merged.sessions.sessions.map((s) => s.id)).toEqual(['main', 'oh'])
    expect(merged.times.map((t) => t.session)).toEqual([undefined, 'oh', 'main'])
  })

  it('takes the colours from the backup', () => {
    const scheme = parseScheme({ orange: { name: 'pink', hex: '#ff69b4' } })
    expect(mergeData(data(), data({ scheme })).scheme.orange.name).toBe('pink')
  })
})
