import { promptInstall, useInstallState } from '../shell/install'
import { Icon } from '../ui/Icon'

export const InstallSection = () => {
  const state = useInstallState()
  switch (state) {
    case 'installed':
      return <p className="muted">CubeSnap is installed. It opens in its own window and works offline.</p>
    case 'promptable':
      return (
        <>
          <p className="muted">Opens in its own window, works offline and keeps your times on this device.</p>
          <button type="button" className="btn btn--primary" onClick={() => void promptInstall()}>
            <Icon name="download" />
            Install CubeSnap
          </button>
        </>
      )
    case 'ios':
      return (
        <ol className="steps">
          <li>Open this page in Safari and tap Share.</li>
          <li>Choose Add to Home Screen.</li>
          <li>Tap Add. CubeSnap opens full screen from then on.</li>
        </ol>
      )
    case 'manual':
      return (
        <p className="muted">
          In Chrome or Edge, open the browser menu and choose Install CubeSnap. In Safari on a Mac, choose File, then Add to
          Dock.
        </p>
      )
  }
}
