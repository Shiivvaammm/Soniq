import { Component } from "react";

export default class SceneBoundary extends Component {
  state = { failed: false, resetKey: this.props.resetKey };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  static getDerivedStateFromProps(props, state) {
    if (props.resetKey !== state.resetKey) {
      return { failed: false, resetKey: props.resetKey };
    }
    return null;
  }

  componentDidCatch(error) {
    console.error("3D scene failed:", error);
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}