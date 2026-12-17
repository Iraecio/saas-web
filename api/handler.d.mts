import type { IncomingMessage, ServerResponse } from 'node:http';

export type SsrHandlerLoader = () => Promise<{
  reqHandler: (req: IncomingMessage, res: ServerResponse) => unknown;
}>;

export declare function handleVercelRequest(
  req: IncomingMessage,
  res: ServerResponse,
  loadHandler?: SsrHandlerLoader,
): Promise<unknown>;

export default handleVercelRequest;
