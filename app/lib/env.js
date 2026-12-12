// Load app/.env if it exists, before any module reads process.env.
// Existing environment variables win. Imported first in server.js.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

try { process.loadEnvFile(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.env')); }
catch (e) { if (e.code !== 'ENOENT') throw e; }
