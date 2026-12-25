import { useRef, useState } from 'react'
import { ConfirmDialog } from '../ui/ConfirmDialog'
import { Icon } from '../ui/Icon'
import { showToast } from '../ui/toast'
import { fromBackup, readAppData, restoreAndReload, toBackup, type AppData } from './backup'

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

const download = () => {
  const now = new Date()
  const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
  const url = URL.createObjectURL(new Blob([toBackup(readAppData(), now)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `cubesnap-backup-${day}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  showToast('Backup saved to your downloads')
}

const messageOf = (error: unknown) => (error instanceof Error ? error.message : String(error))

export const BackupSection = () => {
  const picker = useRef<HTMLInputElement>(null)
  const [found, setFound] = useState<AppData>()
  const [error, setError] = useState<string>()

  const open = async (file: File) => {
    setError(undefined)
    try {
      setFound(fromBackup(await file.text()))
    } catch (cause) {
      setError(messageOf(cause))
    }
  }

  const restore = (data: AppData) => {
    try {
      restoreAndReload(data)
    } catch (cause) {
      setError(messageOf(cause))
    }
  }

  return (
    <div className="settings__body">
      <div className="settings__buttons">
        <button type="button" className="btn" onClick={download}>
          <Icon name="download" />
          Save a backup
        </button>
        <button type="button" className="btn" onClick={() => picker.current?.click()}>
          <Icon name="upload" />
          Restore from a file
        </button>
      </div>
      <input
        ref={picker}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          // Lets the same file be chosen again.
          event.target.value = ''
          if (file) void open(file)
        }}
      />
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      {found && (
        <ConfirmDialog
          title="Restore this backup?"
          body={`It has ${plural(found.times.length, 'time')}, ${plural(found.lessons.length, 'finished lesson')} and ${plural(found.trainer.times.length, 'practice try', 'practice tries')}. They are added to what is here. Your current cube, its colours and your chosen algorithms are replaced.`}
          confirmLabel="Restore"
          tone="primary"
          onConfirm={() => restore(found)}
          onClose={() => setFound(undefined)}
        />
      )}
    </div>
  )
}
