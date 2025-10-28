type ReqInit = {
  method?: string;
  query?: Record<string, any>;
  headers?: Record<string, any>;
  body?: any;
};

export function createMocks<TReq = any, TRes = any>(init: ReqInit = {}): { req: TReq; res: TRes } {
  const req: any = {
    method: init.method || 'GET',
    query: init.query || {},
    headers: init.headers || {},
    body: init.body,
    cookies: {},
  };

  let statusCode = 200;
  const headers: Record<string, any> = {};
  let data: any = '';

  const res: any = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    setHeader(name: string, value: any) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name: string) {
      return headers[name.toLowerCase()];
    },
    json(obj: any) {
      this.setHeader('content-type', 'application/json');
      data = JSON.stringify(obj);
      return this.end();
    },
    _getJSONData() {
      try {
        return typeof data === 'string' ? JSON.parse(data) : data;
      } catch {
        return undefined;
      }
    },
    send(body: any) {
      data = body;
      return this.end();
    },
    end(body?: any) {
      if (body !== undefined) data = body;
      return this;
    },
    _getStatusCode() {
      return statusCode;
    },
    _getHeaders() {
      return headers;
    },
    _getData() {
      return data;
    },
    // next.js api compatibility
    get statusCode() {
      return statusCode;
    },
    set statusCode(code: number) {
      statusCode = code;
    },
  };

  return { req, res } as { req: TReq; res: TRes };
}

export type RequestMethod = string;


