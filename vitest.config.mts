import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';

export default defineConfig({
    resolve: {
        alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    test: {
        include: ['tests/unit/**/*.test.ts'],
        environment: 'node',
        // Fixed timezone so day-boundary tests behave the same everywhere (IST, UTC+5:30).
        env: { TZ: 'Asia/Kolkata' },
    },
});
