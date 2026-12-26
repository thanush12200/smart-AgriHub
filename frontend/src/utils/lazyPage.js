import { lazy } from 'react';

// Marks a script that did not arrive, so that the visitor is told to look at the connection.
export const lazyPage = (load) => lazy(() => load().catch((reason) => {
  throw Object.assign(reason, { isNotLoaded: true });
}));
