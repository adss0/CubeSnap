import { FACES, FACE_COLOR, type Face } from '../cube/colors'
import { colorHex } from '../cube/scheme'
import { IsoCube } from '../ui/IsoCube'
import type { Lesson } from './lessons'
import { LastLayerGlyph } from './LastLayerGlyph'

/** A picture of what is solved by the end of a lesson. */
export const LessonGlyph = ({ lesson }: { lesson: Lesson }) => {
  const done = new Set(lesson.done)
  if (lesson.lastLayer) return <LastLayerGlyph done={done} />
  const side = (face: Face) => {
    const start = FACES.indexOf(face) * 9
    return Array.from({ length: 9 }, (_, i) => (done.has(start + i) ? colorHex(FACE_COLOR[face]) : undefined))
  }
  return <IsoCube className="lesson-glyph" sides={{ up: side('U'), front: side('F'), right: side('R') }} />
}
