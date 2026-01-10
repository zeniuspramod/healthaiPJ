
export type ToolFunction = (args: any) => Promise<string>;

export interface ToolDefinition {
    name: string;
    description: string;
    parameters: any; // JSON Schema
    handler: ToolFunction;
}

export class ToolRegistry {
    private tools: Map<string, ToolDefinition> = new Map();

    register(tool: ToolDefinition) {
        this.tools.set(tool.name, tool);
    }

    get(name: string): ToolDefinition | undefined {
        return this.tools.get(name);
    }

    getAllTools(): ToolDefinition[] {
        return Array.from(this.tools.values());
    }

    async execute(name: string, args: any): Promise<string> {
        const tool = this.tools.get(name);
        if (!tool) {
            throw new Error(`Tool not found: ${name}`);
        }
        console.log(`[ToolRegistry] Executing tool: ${name} with args:`, args);
        try {
            return await tool.handler(args);
        } catch (error: any) {
            console.error(`[ToolRegistry] Error executing tool ${name}:`, error);
            return JSON.stringify({ error: error.message || "Failed to execute tool" });
        }
    }
}
