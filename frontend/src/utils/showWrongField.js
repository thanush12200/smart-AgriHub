// The message takes room at the lower end of the screen. Once it is there, this rolls the wrong field out from behind it.
export const showWrongField = (form) =>
  requestAnimationFrame(() => form.querySelector(':invalid')?.scrollIntoView({ block: 'nearest' }));
