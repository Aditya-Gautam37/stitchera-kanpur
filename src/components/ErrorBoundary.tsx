import { Component, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: { componentStack: string }) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="error-boundary">
          <p className="eyebrow">Something went wrong</p>
          <h1 className="page-title" style={{ fontSize: 24 }}>This page hit a snag</h1>
          <p className="page-desc" style={{ margin: '0 auto 20px' }}>
            {this.state.error.message || 'An unexpected error occurred.'}
          </p>
          <button className="btn btn-primary" onClick={() => window.location.assign('/')}>
            Back to home
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
