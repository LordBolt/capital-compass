import { Component } from 'react';
import { Compass } from 'lucide-react';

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
          <span className="w-14 h-14 rounded-2xl bg-fill flex items-center justify-center mb-5">
            <Compass className="text-accent" size={28} strokeWidth={2} />
          </span>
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
