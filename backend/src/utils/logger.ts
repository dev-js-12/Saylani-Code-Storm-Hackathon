export const logger = {
  info: (...args: unknown[]) => {
    if (process.env.NODE_ENV !== 'test') {
      console.log('[info]', ...args);
    }
  },
  warn: (...args: unknown[]) => {
    if (process.env.NODE_ENV !== 'test') {
      console.warn('[warn]', ...args);
    }
  },
  error: (...args: unknown[]) => {
    console.error('[error]', ...args);
  },
};
