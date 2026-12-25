import { BackupSection } from '../backup/BackupSection'
import { ColorSchemeEditor } from './ColorSchemeEditor'
import { InstallSection } from './InstallSection'

export const SettingsPage = () => (
  <div className="page settings">
    <header className="page-head">
      <h1>Settings</h1>
    </header>
    <section>
      <div>
        <h2>Cube colours</h2>
        <p className="muted">
          If your cube does not use the standard colours, set each face to match it. Every move, lesson and scan follows. The
          camera reads colours relative to the centres, so any six distinct colours work.
        </p>
      </div>
      <ColorSchemeEditor />
    </section>
    <section>
      <div>
        <h2>Backup</h2>
        <p className="muted">
          Everything is kept in this browser, so clearing its data deletes it. Save a file now and then, or use one to move to
          another device.
        </p>
      </div>
      <BackupSection />
    </section>
    <section>
      <div>
        <h2>Install</h2>
      </div>
      <div className="settings__body">
        <InstallSection />
      </div>
    </section>
    <section>
      <div>
        <h2>Privacy</h2>
      </div>
      <p className="muted">
        Photos are read on this device and never uploaded. Your cube, times and lesson progress are stored only in this
        browser.
      </p>
    </section>
  </div>
)
