import {
  createPipelineRequest,
  getClient,
  type Client,
  type HttpMethods,
  type PathParameters,
  type PathUnchecked,
  type PathUncheckedResponse,
  type RawHttpHeaders,
  type RequestParameters,
  type ResourceMethods,
  type StreamableMethod,
} from '@typespec/ts-http-runtime';

function buildRequestInit(
  method: HttpMethods,
  options: RequestParameters | undefined,
): RequestInit | undefined {
  const rawHeaders = options?.headers ?? {};
  const headers: Record<string, string> = {};
  for (const [name, value] of Object.entries(rawHeaders)) {
    if (typeof value === 'string') {
      headers[name] = value;
    }
  }
  const contentType =
    options?.contentType ??
    headers['content-type'] ??
    headers['Content-Type'] ??
    (options?.body !== undefined ? 'application/json' : undefined);
  if (contentType !== undefined) {
    delete headers['content-type'];
    delete headers['Content-Type'];
    headers['Content-Type'] = contentType;
  }

  const body = options?.body !== undefined ? JSON.stringify(options.body) : undefined;
  if (body === undefined && Object.keys(headers).length === 0) {
    return undefined;
  }
  const init: RequestInit = { method };
  if (Object.keys(headers).length > 0) {
    init.headers = headers;
  }
  if (body !== undefined) {
    init.body = body;
  }
  return init;
}

function parseResponseBody(contentType: string | undefined, text: string): unknown {
  if (text.length === 0) {
    return undefined;
  }
  const mediaType = (contentType ?? '').split(';')[0].trim().toLowerCase();
  if (mediaType === 'application/json' || mediaType.endsWith('+json')) {
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return text;
    }
  }
  return text;
}

function sendRequest(
  method: HttpMethods,
  path: string,
  options: RequestParameters | undefined,
): StreamableMethod<PathUncheckedResponse> {
  const init = buildRequestInit(method, options);
  const fetchPromise = init === undefined ? fetch(path) : fetch(path, init);

  const responsePromise = fetchPromise.then(async (response) => {
    const headers: RawHttpHeaders = {};
    response.headers.forEach((value, name) => {
      headers[name.toLowerCase()] = value;
    });
    const text = await response.text();
    return {
      request: createPipelineRequest({ url: path, method }),
      headers,
      status: String(response.status),
      body: parseResponseBody(headers['content-type'], text),
    } satisfies PathUncheckedResponse;
  });

  return Object.assign(responsePromise, {
    asNodeStream: async () => {
      throw new Error('Streaming responses are not supported');
    },
    asBrowserStream: async () => {
      throw new Error('Streaming responses are not supported');
    },
  });
}

function createResource(path: string): ResourceMethods<StreamableMethod<PathUncheckedResponse>> {
  const method =
    (httpMethod: HttpMethods) =>
    (options?: RequestParameters): StreamableMethod<PathUncheckedResponse> =>
      sendRequest(httpMethod, path, options);

  return {
    get: method('GET'),
    post: method('POST'),
    put: method('PUT'),
    patch: method('PATCH'),
    delete: method('DELETE'),
    head: method('HEAD'),
    options: method('OPTIONS'),
    trace: method('TRACE'),
  };
}

const pathUnchecked: PathUnchecked = <TPath extends string>(
  path: TPath,
  ..._args: PathParameters<TPath>
) => createResource(path);
const baseClient = getClient('');

export const apiClientContext: Client = {
  ...baseClient,
  path: pathUnchecked,
  pathUnchecked,
};
