/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

// Both roots are pinned so a run from the workspace root stays inside this package.
export default getViteConfig(
    {
        test: {
            root: import.meta.dirname,
            environment: 'jsdom',
        },
    },
    { root: import.meta.dirname },
);
