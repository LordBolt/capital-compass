import { Component } from 'react';
import AppLogo from './AppLogo';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('App error:', error, info);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <section className="min-h-screen bg-bgDeep flex flex-col items-center justify-center p-6 text-center">
          <AppLogo size="md" className="mb-5" />
          <h1 className="text-xl font-bold text-textMain mb-2">Something Went Wrong</h1>
          <p className="text-textMuted text-sm max-w-xs mb-6">
            Reload the app. Your data in Firebase is unchanged.
          </p>
          <button type="button" onClick={this.handleReload} className="btn-primary px-6 py-3 text-sm">
            Reload
          </button>
        </section>
      );
    }

    return this.props.children;
  }
}
