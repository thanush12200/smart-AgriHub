import { wrongNumber } from '../utils/wrongNumber.js';
import { HttpError } from './httpError.js';

// The limits come from the Python service, which refuses the same values.
export function checkNumbers(limits, input) {
  const message = wrongNumber(limits, input);
  if (message) throw new HttpError(400, message);
  return Object.fromEntries(Object.keys(limits).map((name) => [name, Number(input[name])]));
}
