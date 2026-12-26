import { lazy } from 'react';

const Nothing = { default: () => null };

const canShow = () =>
  window.matchMedia('(min-width: 1024px)').matches && Boolean(document.createElement('canvas').getContext('webgl2'));

// The scenes are only decoration and need a library of almost 1 MB: phones and browsers without WebGL go without them.
export const lazyScene = (load) => lazy(() => (canShow() ? load().catch(() => Nothing) : Promise.resolve(Nothing)));
