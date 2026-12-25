import { useState } from 'react'
import { Icon } from '../ui/Icon'
import { selectSession, useSessions } from './sessions'
import { SessionsDialog } from './SessionsDialog'

/** Switches between sets of times, e.g. one per cube or method. */
export const SessionPicker = () => {
  const { sessions, current } = useSessions()
  const [managing, setManaging] = useState(false)
  return (
    <div className="session-picker">
      <span className="select">
        <select
          aria-label="Session"
          value={current}
          onChange={(event) => {
            selectSession(event.target.value)
            event.target.blur()
          }}
        >
          {sessions.map((session) => (
            <option key={session.id} value={session.id}>
              {session.name || 'Unnamed'}
            </option>
          ))}
        </select>
        <Icon name="down" size={16} />
      </span>
      <button type="button" className="icon-btn" aria-label="Edit sessions" onClick={() => setManaging(true)}>
        <Icon name="settings" />
      </button>
      {managing && <SessionsDialog onClose={() => setManaging(false)} />}
    </div>
  )
}
