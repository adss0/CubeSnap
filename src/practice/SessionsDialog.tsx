import { Dialog } from '../ui/Dialog'
import { Icon } from '../ui/Icon'
import { addSession, renameSession, useSessions } from './sessions'
import { sessionOf } from './stats'
import { deleteSession, useAllTimes } from './times'

export const SessionsDialog = ({ onClose }: { onClose: () => void }) => {
  const { sessions } = useSessions()
  const times = useAllTimes()
  return (
    <Dialog title="Sessions" onClose={onClose}>
      <p>Each session keeps its own times and averages.</p>
      <ul className="session-list">
        {sessions.map(({ id, name }) => {
          const count = times.filter((time) => sessionOf(time) === id).length
          return (
            <li key={id}>
              <input
                type="text"
                className="field"
                aria-label="Session name"
                maxLength={30}
                value={name}
                onChange={(event) => renameSession(id, event.target.value)}
              />
              <span className="num">{count === 1 ? '1 solve' : `${count} solves`}</span>
              <button
                type="button"
                className="icon-btn"
                aria-label={`Delete ${name} and its times`}
                disabled={sessions.length === 1}
                onClick={() => {
                  deleteSession(id)
                  onClose()
                }}
              >
                <Icon name="trash" size={18} />
              </button>
            </li>
          )
        })}
      </ul>
      <div className="dialog__actions">
        <button type="button" className="btn" onClick={addSession}>
          <Icon name="plus" />
          New session
        </button>
        <button type="button" className="btn btn--primary" onClick={onClose}>
          Done
        </button>
      </div>
    </Dialog>
  )
}
