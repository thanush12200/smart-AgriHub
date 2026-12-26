import { IS_DEMO } from './mode';

// Loads a model while the visitor still looks at the form. If that fails, the button tries again and says so.
export const prepareModel = (name) => {
  if (IS_DEMO) import('../demo').then(({ loadModel }) => loadModel(name)).catch(() => {});
};
