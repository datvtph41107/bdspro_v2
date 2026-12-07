import React, { Suspense } from 'react';
import type { ReactNode } from 'react';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../Button/index.js';
import styles from './RuntimeBoundary.module.css';
import LoadingIndicator from '../LoadingIndicator';

function RuntimeFailure() {
  const copy=useResources($ => $.app.RuntimeBoundary);
  return <section className={styles.feedback} role="alert">
        <p>{copy.failed}</p>
        <small>{copy.hint}</small>
        <Button variant="secondary" onClick={()=>location.reload()}>{copy.reload}</Button>
      </section>;
}

// React caches rejected lazy imports. A reload is explicit, not automatic:
// never discard one-time proof state or replay a mutation on a chunk failure.
// No raw exceptions, URL, credentials or stack are rendered to the user.
type RuntimeBoundaryProps = {
  children?: ReactNode;
  beforeFallback?: ReactNode;
  fallback?: ReactNode;
  errorFallback?: ReactNode;
  onFailure?: () => void;
};

export default class RuntimeBoundary extends React.Component<RuntimeBoundaryProps, { failed: boolean }> {
  state={failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  componentDidCatch() { this.props.onFailure?.(); }

  render() {
    const { children, beforeFallback, fallback = <LoadingIndicator/>, errorFallback = <RuntimeFailure/> } = this.props;
    if(this.state.failed)return <>{beforeFallback}{errorFallback}</>;
    return <Suspense fallback={<>{beforeFallback}{fallback}</>}>{children}</Suspense>;
  }
}
