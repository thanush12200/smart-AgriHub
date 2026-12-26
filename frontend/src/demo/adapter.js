import axios, { AxiosError } from 'axios';
import { HttpError } from './httpError.js';

// Takes the place of the network under the axios client of the website.
export const createAdapter = (answer) => async (config) => {
  const { pathname, searchParams } = new URL(axios.getUri(config), 'http://browser');
  const request = {
    method: config.method.toUpperCase(),
    path: pathname,
    query: Object.fromEntries(searchParams),
    body: typeof config.data === 'string' ? JSON.parse(config.data) : undefined
  };
  const respond = (status, data) => ({ status, data, statusText: '', headers: {}, config });

  try {
    return respond(200, await answer(request));
  } catch (reason) {
    if (!(reason instanceof HttpError)) throw reason;
    const response = respond(reason.status, { message: reason.message });
    throw new AxiosError(reason.message, AxiosError.ERR_BAD_RESPONSE, config, null, response);
  }
};
