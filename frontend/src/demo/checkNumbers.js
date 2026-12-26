import { HttpError } from './httpError.js';

const NAMES = {
  N: 'Nitrogen', P: 'Phosphorus', K: 'Potassium', nitrogen: 'Nitrogen', phosphorous: 'Phosphorus', potassium: 'Potassium',
  temperature: 'Temperature', humidity: 'Humidity', moisture: 'Soil moisture', ph: 'Soil pH', rainfall: 'Rainfall'
};

// The limits come from the Python service, which refuses the same values.
export function checkNumbers(limits, input) {
  const numbers = {};
  for (const [name, { min, max }] of Object.entries(limits)) {
    const value = input[name];
    const number = value === '' || value === null ? NaN : Number(value);
    if (!(number >= min && number <= max)) {
      throw new HttpError(400, `${NAMES[name]} must be a number from ${min} to ${max}.`);
    }
    numbers[name] = number;
  }
  return numbers;
}
