import { Component, type ErrorInfo, type ReactNode } from 'react'
import { ErrorState } from '@/components/ui/States'

interface Props { children: ReactNode }
interface State { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('UI error', error, info.componentStack)
  }

  render() {
    if (this.state.error) {
      const chunkFailed = /Failed to fetch dynamically imported module|Loading chunk/i.test(this.state.error.message)
      return (
        <ErrorState
          className="min-h-[60vh] justify-center"
          title={chunkFailed ? 'A new version is available' : 'This page hit a snag'}
          message={chunkFailed ? 'Reload to get the latest version of the app.' : 'An unexpected error occurred. Reloading usually fixes it.'}
          onRetry={() => (chunkFailed ? window.location.reload() : this.setState({ error: null }))}
        />
      )
    }
    return this.props.children
  }
}
