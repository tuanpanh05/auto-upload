import { describe, expect, it } from 'vitest';
import { ALLOWED_IPC_CHANNELS, IPC_CHANNELS } from '@shared/ipc-channels';

describe('IPC Channel Whitelist', () => {
  it('includes all defined IPC channels', () => {
    for (const channel of Object.values(IPC_CHANNELS)) {
      expect(ALLOWED_IPC_CHANNELS.has(channel)).toBe(true);
    }
  });

  it('rejects arbitrary or undeclared channels', () => {
    expect(ALLOWED_IPC_CHANNELS.has('shell:exec')).toBe(false);
    expect(ALLOWED_IPC_CHANNELS.has('fs:readFile')).toBe(false);
    expect(ALLOWED_IPC_CHANNELS.has('*')).toBe(false);
  });
});
