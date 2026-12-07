import { Component } from "react";

// If the 3D scene fails (context lost, shader error, chunk fetch failure),
// quietly show the CSS hero instead of breaking the page.
export default class SceneBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error) {
    console.warn("Suveetu 3D hero unavailable, using the CSS fallback:", error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
