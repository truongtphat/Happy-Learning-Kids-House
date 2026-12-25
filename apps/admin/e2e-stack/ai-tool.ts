import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';

import type { Page } from '@playwright/test';

export const API = process.env.API_URL ?? 'http://localhost:5080';
const CLAUDE_CODE = 'https://claude.ai/oauth/claude-code-client-metadata';

type Answer = Record<string, unknown> & { error?: string };

/** What an AI tool does, without an AI: it signs in through the browser and calls our tools. */
export class AiTool {
  constructor(
    private readonly address: string,
    private readonly credential: string,
  ) {}

  static guest = (key: string) => new AiTool(`${API}/mcp/guest`, key);

  /** `allow` answers the question that opens in the browser of the person. */
  static async connect(page: Page, allow: () => Promise<void>): Promise<AiTool> {
    const verifier = randomBytes(32).toString('base64url');
    const { wayBack, code } = await waitForCode();
    const query = new URLSearchParams({
      response_type: 'code',
      client_id: CLAUDE_CODE,
      redirect_uri: wayBack,
      code_challenge: createHash('sha256').update(verifier).digest('base64url'),
      code_challenge_method: 'S256',
      scope: 'studio offline_access',
      resource: `${API}/mcp`,
      state: 'e2e',
    });
    await page.goto(`${API}/connect/authorize?${query}`);
    await allow();
    const response = await fetch(`${API}/connect/token`, {
      method: 'POST',
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        client_id: CLAUDE_CODE,
        code: await code,
        redirect_uri: wayBack,
        code_verifier: verifier,
      }),
    });
    if (!response.ok) throw new Error(`No token: ${response.status}`);
    const { access_token: token } = (await response.json()) as { access_token: string };
    return new AiTool(`${API}/mcp`, token);
  }

  async call<T = Answer>(name: string, args: object = {}): Promise<T> {
    const response = await this.send('tools/call', { name, arguments: args });
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    const { result } = readMessage(await response.text());
    return result.structuredContent as T;
  }

  /** Throws when our server refuses it. */
  async make<T extends Answer>(name: string, args: object = {}): Promise<T> {
    const answer = await this.call<T>(name, args);
    if (answer.error) throw new Error(`${name}: ${JSON.stringify(answer)}`);
    return answer;
  }

  /** Does what the answer of start_picture_upload says, and returns the file name. */
  async upload(use: string, name: string, picture: Buffer): Promise<string> {
    const { address } = await this.make<Answer & { address: string }>('start_picture_upload', {
      name,
      use,
      source: 'Drawn for a test',
      tool: 'Canvas',
    });
    const response = await fetch(address, { method: 'PUT', body: new Uint8Array(picture) });
    if (!response.ok) throw new Error(`Upload: ${response.status} ${await response.text()}`);
    return ((await response.json()) as { file: string }).file;
  }

  status = async (): Promise<number> => (await this.send('tools/list', {})).status;

  private send(method: string, params: object): Promise<Response> {
    return fetch(this.address, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.credential}`,
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        'MCP-Protocol-Version': '2025-11-25',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    });
  }
}

function readMessage(text: string): { result: { structuredContent: unknown } } {
  const event = text.split('\n').find((line) => line.startsWith('data: '));
  const message = JSON.parse(event ? event.slice('data: '.length) : text);
  if (message.error) throw new Error(message.error.message);
  return message;
}

/** The small server that a tool on the person's computer waits with. */
async function waitForCode(): Promise<{ wayBack: string; code: Promise<string> }> {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const wayBack = `http://127.0.0.1:${(server.address() as AddressInfo).port}/callback`;
  const code = new Promise<string>((resolve, reject) => {
    server.on('request', (request, response) => {
      const found = new URL(request.url!, wayBack).searchParams.get('code');
      response.end('You can close this page.');
      if (!request.url!.startsWith('/callback')) return;
      server.close();
      if (found) resolve(found);
      else reject(new Error('The person did not allow it.'));
    });
  });
  return { wayBack, code };
}
