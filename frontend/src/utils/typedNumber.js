// An empty number field stays empty while somebody types, Number('') would put a 0 there.
export const typedNumber = ({ target }) => (target.value === '' ? '' : Number(target.value));
