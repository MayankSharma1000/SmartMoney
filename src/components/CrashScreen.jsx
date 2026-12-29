import { Component } from "react";

/** Shown instead of a blank page when a screen fails, or its code cannot be downloaded. */
class CrashScreen extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <main className="empty" role="alert">
        <h1>This screen could not open</h1>
        <p>Your records are safe. Reload the page to carry on.</p>
        <button className="main-button" onClick={() => window.location.assign("/")}>
          Reload
        </button>
      </main>
    );
  }
}

export default CrashScreen;
