const levelOrder = { error: 0, warn: 1, info: 2, debug: 3 };
const current = process.env.LOG_LEVEL || (process.env.NODE_ENV === 'production' ? 'info' : 'debug');
const should = (lvl) => (levelOrder[lvl] ?? 2) <= (levelOrder[current] ?? 2);

const fmt = (level, msg, meta = {}) => {
  const entry = { ts: new Date().toISOString(), level, msg, ...meta };
  return JSON.stringify(entry);
};

export const logger = {
  error: (msg, meta) => should('error') && console.error(fmt('error', msg, meta)),
  warn: (msg, meta) => should('warn') && console.warn(fmt('warn', msg, meta)),
  info: (msg, meta) => should('info') && console.log(fmt('info', msg, meta)),
  debug: (msg, meta) => should('debug') && console.log(fmt('debug', msg, meta)),
};