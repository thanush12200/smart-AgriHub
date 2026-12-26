// The Python service refuses other numbers, see ml-service/app/schemas.py.
export const CROP_LIMITS = {
  N: { min: 0, max: 150 },
  P: { min: 0, max: 150 },
  K: { min: 0, max: 210 },
  temperature: { min: -10, max: 60 },
  humidity: { min: 0, max: 100 },
  ph: { min: 0, max: 14 },
  rainfall: { min: 0, max: 500 }
};

export const FERTILIZER_LIMITS = {
  temperature: { min: 0, max: 60 },
  humidity: { min: 0, max: 100 },
  moisture: { min: 0, max: 100 },
  nitrogen: { min: 0, max: 150 },
  phosphorous: { min: 0, max: 150 },
  potassium: { min: 0, max: 150 }
};
