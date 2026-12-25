import { Dialog } from './Dialog'

type ConfirmDialogProps = {
  title: string
  body: string
  confirmLabel: string
  /** Red for deleting, the accent colour for anything else. */
  tone?: 'danger' | 'primary'
  onConfirm: () => void
  onClose: () => void
}

export const ConfirmDialog = ({ title, body, confirmLabel, tone = 'danger', onConfirm, onClose }: ConfirmDialogProps) => (
  <Dialog title={title} onClose={onClose}>
    <p>{body}</p>
    <div className="dialog__actions">
      <button type="button" className="btn" onClick={onClose}>
        Cancel
      </button>
      <button
        type="button"
        className={`btn btn--${tone}`}
        onClick={() => {
          onConfirm()
          onClose()
        }}
      >
        {confirmLabel}
      </button>
    </div>
  </Dialog>
)
