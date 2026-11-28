import { Component, type ReactNode } from 'react'

type FallbackBoundaryProps = { fallback: ReactNode; children: ReactNode; onError?: () => void }

/** Shows `fallback` instead of crashing the page, e.g. when the 3D view cannot load or WebGL is missing. */
export class FallbackBoundary extends Component<FallbackBoundaryProps, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onError?.()
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
