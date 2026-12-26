// The message takes room at the lower end of the screen. Once it is there, this rolls the wrong field out from behind it.
export function showWrongField(form) {
  // On a phone the keyboard would hide both. It closes when the field loses the focus.
  if (window.matchMedia('(pointer: coarse)').matches) document.activeElement.blur();
  requestAnimationFrame(() => form.querySelector(':invalid')?.scrollIntoView({ block: 'nearest' }));
}
