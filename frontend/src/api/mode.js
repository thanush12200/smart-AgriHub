// The one switch: a build without the address of the server runs completely in the browser.
export const API_URL = import.meta.env.VITE_API_URL || '';
export const IS_DEMO = !API_URL;
