/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

export default getViteConfig({
    test: {
        environment: 'jsdom',
        coverage: {
            provider: 'v8',
            reporter: ['html'],
            include: ['src/**/*.{ts,js}'],
            exclude: ['node_modules', 'dist', 'tests'],
        },
    },
});
