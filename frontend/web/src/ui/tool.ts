enum ToolCategory {
    WORK = 'Work',
}

interface Tool {
    name: string;
    summary: string;
    route: string;
    icon: string;
    category: ToolCategory;
}

export { ToolCategory };
export type { Tool };
