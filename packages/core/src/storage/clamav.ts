import net from 'node:net';

export type MalwareScanResult = 'CLEAN' | 'INFECTED' | 'UNAVAILABLE';

export function parseClamAvResponse(response: string): MalwareScanResult {
  const result = response.trim();
  if (/^stream:\s*OK$/i.test(result)) return 'CLEAN';
  if (/^stream:\s*.+\sFOUND$/i.test(result)) return 'INFECTED';
  return 'UNAVAILABLE';
}

export function scanWithClamAv(
  bytes: Buffer,
  options: { enabled?: boolean; host?: string; port?: number; timeoutMs?: number } = {},
): Promise<MalwareScanResult> {
  const enabled = options.enabled ?? process.env.CLAMAV_ENABLED === 'true';
  if (!enabled) return Promise.resolve('UNAVAILABLE');
  const host = options.host ?? process.env.CLAMAV_HOST;
  const port = options.port ?? Number(process.env.CLAMAV_PORT ?? 3310);
  if (!host || !Number.isInteger(port) || port < 1 || port > 65535) {
    return Promise.resolve('UNAVAILABLE');
  }

  return new Promise((resolve) => {
    const socket = net.createConnection({ host, port });
    let response = '';
    let settled = false;

    const finish = (result: MalwareScanResult) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };

    socket.setTimeout(options.timeoutMs ?? 5000);
    socket.once('connect', () => {
      socket.write('zINSTREAM\0');
      for (let offset = 0; offset < bytes.length; offset += 64 * 1024) {
        const chunk = bytes.subarray(offset, Math.min(offset + 64 * 1024, bytes.length));
        const length = Buffer.alloc(4);
        length.writeUInt32BE(chunk.length);
        socket.write(length);
        socket.write(chunk);
      }
      socket.write(Buffer.alloc(4));
    });
    socket.on('data', (chunk) => {
      response += chunk.toString('utf8');
      if (/\b(?:OK|FOUND|ERROR)\b/.test(response)) finish(parseClamAvResponse(response));
    });
    socket.once('timeout', () => finish('UNAVAILABLE'));
    socket.once('error', () => finish('UNAVAILABLE'));
    socket.once('end', () => finish(parseClamAvResponse(response)));
  });
}