// crypto.randomUUID exists only on https addresses, this works everywhere.
export const newId = (bytes = 12) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (byte) => byte.toString(16).padStart(2, '0')).join('');
