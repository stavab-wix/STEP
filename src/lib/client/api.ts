// Browser-side RPC. Requests are sent one at a time so the server sees them in order.
export class RpcError extends Error { constructor(public status: number, message: string) { super(message); } }

let chain: Promise<unknown> = Promise.resolve();
let inFlight = 0;
export const busy = () => inFlight > 0;

export function rpc<T = Record<string, unknown>>(method: string, params: Record<string, unknown> = {}): Promise<T> {
  const run = async () => {
    try {
      const res = await fetch('/api/rpc', { method: 'POST', headers: { 'content-type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ method, params }) });
      const body = await res.json().catch(() => ({ error: 'Unexpected response from the server' }));
      if (!res.ok) throw new RpcError(res.status, body.error ?? 'Request failed');
      return body as T;
    } finally { inFlight--; }
  };
  inFlight++;
  const p = chain.then(run, run);
  chain = p.catch(() => {});
  return p;
}
