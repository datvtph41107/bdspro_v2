import React, { Suspense } from 'react';
import { useResources } from '../../../core/i18n/index.js';
import { Button } from '../Button/index.js';
import styles from './RuntimeBoundary.module.css';

function RuntimeFeedback({failed=false}) {
  const copy=useResources($ => $.app.RuntimeBoundary);
  return failed
    ? <section className={styles.feedback} role="alert">
        <p>{copy.failed}</p>
        <small>{copy.hint}</small>
        <Button variant="secondary" onClick={()=>location.reload()}>{copy.reload}</Button>
      </section>
    : <div className={styles.feedback} role="status" aria-busy="true">{copy.loading}</div>;
}

// React caches rejected lazy imports. A reload is explicit, not automatic:
// never discard one-time proof state or replay a mutation on a chunk failure.
// No raw exceptions, URL, credentials or stack are rendered to the user.
export default class RuntimeBoundary extends React.Component {
  state={failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  componentDidCatch() { this.props.onFailure?.(); }

  render() {
    const { children, beforeFallback, fallback = <RuntimeFeedback/>, errorFallback = <RuntimeFeedback failed/> } = this.props;
    if(this.state.failed)return <>{beforeFallback}{errorFallback}</>;
    return <Suspense fallback={<>{beforeFallback}{fallback}</>}>{children}</Suspense>;
  }
}
