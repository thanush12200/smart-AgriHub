// The answers have to be the same as those of the Python service, which rounds an exact half to the even digit.
export function roundLikePython(value, digits) {
  const exact = value.toFixed(100);
  const cut = exact.slice(0, digits - 100);
  const isHalf = /^50*$/.test(exact.slice(digits - 100));
  return Number(isHalf && Number(cut.at(-1)) % 2 === 0 ? cut : value.toFixed(digits));
}
