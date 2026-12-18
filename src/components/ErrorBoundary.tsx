import { Component, type ReactNode } from 'react';

/** Keeps a rendering error on one page from blanking the whole site. */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  componentDidUpdate(prev: { resetKey?: string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div role="alert" className="mx-auto max-w-lg py-16 text-center">
        <h1 className="font-display text-3xl">This page failed to load</h1>
        <p className="mt-3 text-mist">Something in the page data could not be shown. Reload the page or go back to the god list.</p>
        <p className="mt-2 font-cond text-sm text-fog">{this.state.error.message}</p>
      </div>
    );
  }
}
