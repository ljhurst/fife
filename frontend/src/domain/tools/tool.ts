import type { ToolCategory } from '@/domain/tools/tool-category';

interface Tool {
    name: string;
    summary: string;
    route: string;
    icon: string;
    category: ToolCategory;
}

export type { Tool };
