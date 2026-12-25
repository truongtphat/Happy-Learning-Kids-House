// What people type into their AI tool. Commands stay in the history of a terminal, so a key is never part of one.
const NAME = 'dreamylearn';
const KEY_VARIABLE = 'DREAMYLEARN_KEY';

export function mcpAddress(): string {
  return `${import.meta.env.VITE_API_URL ?? ''}/mcp`;
}

export function claudeCommand(): string {
  return `claude mcp add --transport http ${NAME} ${mcpAddress()}`;
}

export function codexCommands(): string {
  return `codex mcp add ${NAME} --url ${mcpAddress()}\ncodex mcp login ${NAME}`;
}

/** `.mcp.json`; Claude Code fills in the variable itself. */
export function guestClaudeSettings(): string {
  const server = {
    type: 'http',
    url: `${mcpAddress()}/guest`,
    headers: { Authorization: `Bearer \${${KEY_VARIABLE}}` },
  };
  return JSON.stringify({ mcpServers: { [NAME]: server } }, null, 2);
}

export function guestCodexCommand(): string {
  return `codex mcp add ${NAME} --url ${mcpAddress()}/guest --bearer-token-env-var ${KEY_VARIABLE}`;
}
