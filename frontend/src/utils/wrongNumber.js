const NAMES = {
  N: 'Nitrogen', P: 'Phosphorus', K: 'Potassium', nitrogen: 'Nitrogen', phosphorous: 'Phosphorus', potassium: 'Potassium',
  temperature: 'Temperature', humidity: 'Humidity', moisture: 'Soil moisture', ph: 'Soil pH', rainfall: 'Rainfall'
};

// Says what is wrong with the first number outside its limits. An empty field is not a 0.
export function wrongNumber(limits, input) {
  const wrong = Object.entries(limits).find(([name, { min, max }]) => {
    const value = input[name];
    return value === '' || value === null || !(Number(value) >= min && Number(value) <= max);
  });
  if (!wrong) return undefined;
  const [name, { min, max }] = wrong;
  return `${NAMES[name]} must be a number from ${min} to ${max}.`;
}
