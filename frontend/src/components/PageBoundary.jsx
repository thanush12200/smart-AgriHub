import { Component, useState } from 'react';

function Failure({ isNotLoaded }) {
  const [isOffline, setIsOffline] = useState(false);

  // Without a connection a reload would replace the whole website by an error page of the browser.
  const tryAgain = () => fetch(window.location.href, { cache: 'no-store' })
    .then(() => window.location.reload(), () => setIsOffline(true));

  return (
    <section className="card mx-auto max-w-xl p-6 text-center md:p-8" role="alert">
      <h2 className="section-title">{isNotLoaded ? 'This page could not be loaded' : 'Something went wrong on this page'}</h2>
      <p className="section-subtitle">
        {isNotLoaded && !isOffline && 'Check your internet connection and try again.'}
        {isNotLoaded && isOffline && 'There is still no internet connection. Try again in a moment.'}
        {!isNotLoaded && 'Load it again or open another page.'}
      </p>
      <button className="btn-primary mt-5" type="button" onClick={tryAgain}>Try again</button>
    </section>
  );
}

// Keeps a failure within the page, so that the menu stays.
export default class PageBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    const { error } = this.state;
    return error ? <Failure isNotLoaded={error.isNotLoaded} /> : this.props.children;
  }
}
