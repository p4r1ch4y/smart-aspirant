import { z } from 'zod';

/**
 * Import Zod from here, not from 'zod'. The Content-Security-Policy (src/utils/securityHeaders.ts)
 * blocks eval, and Zod otherwise probes for it with `Function("")` before its first object parse.
 * The probe is caught, so nothing breaks, but the browser logs a CSP issue on every page that
 * validates data. Jitless mode skips the probe and uses the regular parser, which is plenty here.
 * ES module order guarantees this runs before any importing module defines or parses a schema.
 */
z.config({ jitless: true });

export { z };
