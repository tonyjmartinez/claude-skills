import { McpAgent } from 'agents/mcp';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

export interface Env {
  SKILLS: KVNamespace;
  MCP_OBJECT: DurableObjectNamespace;
}

export class SkillsMcpAgent extends McpAgent<Env> {
  server = new McpServer({
    name: 'claude-skills',
    version: '1.0.0',
  });

  async init() {
    this.server.tool(
      'list_skills',
      'List all available Claude skills',
      {},
      async () => {
        const list = await this.env.SKILLS.list();
        const names = list.keys.map((k) => k.name);
        return {
          content: [
            {
              type: 'text',
              text: names.length ? names.join('\n') : 'No skills found',
            },
          ],
        };
      }
    );

    this.server.tool(
      'get_skill',
      'Get a Claude skill by name',
      { name: z.string().describe('The skill name') },
      async ({ name }) => {
        const content = await this.env.SKILLS.get(name);
        if (!content) {
          return {
            content: [{ type: 'text', text: `Skill '${name}' not found` }],
          };
        }
        return { content: [{ type: 'text', text: content }] };
      }
    );

    this.server.tool(
      'write_skill',
      'Write or update a Claude skill file',
      {
        name: z.string().describe('Skill name (e.g. "commit" or "review-pr")'),
        content: z.string().describe('Full skill content in markdown format'),
      },
      async ({ name, content }) => {
        await this.env.SKILLS.put(name, content);
        return {
          content: [{ type: 'text', text: `Skill '${name}' saved successfully` }],
        };
      }
    );

    this.server.tool(
      'delete_skill',
      'Delete a Claude skill',
      { name: z.string().describe('The skill name to delete') },
      async ({ name }) => {
        await this.env.SKILLS.delete(name);
        return {
          content: [{ type: 'text', text: `Skill '${name}' deleted` }],
        };
      }
    );
  }
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: CORS_HEADERS });
    }

    const url = new URL(request.url);

    if (url.pathname === '/sse' || url.pathname === '/sse/message') {
      const response = await SkillsMcpAgent.serveSSE('/sse').fetch(request, env, ctx);
      const newHeaders = new Headers(response.headers);
      Object.entries(CORS_HEADERS).forEach(([k, v]) => newHeaders.set(k, v));
      return new Response(response.body, {
        status: response.status,
        headers: newHeaders,
      });
    }

    if (url.pathname === '/mcp') {
      const response = await SkillsMcpAgent.serve('/mcp').fetch(request, env, ctx);
      const newHeaders = new Headers(response.headers);
      Object.entries(CORS_HEADERS).forEach(([k, v]) => newHeaders.set(k, v));
      return new Response(response.body, {
        status: response.status,
        headers: newHeaders,
      });
    }

    return new Response(
      JSON.stringify({
        name: 'claude-skills-mcp',
        version: '1.0.0',
        endpoints: {
          sse: '/sse',
          mcp: '/mcp',
        },
        tools: ['list_skills', 'get_skill', 'write_skill', 'delete_skill'],
      }),
      {
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      }
    );
  },
};
