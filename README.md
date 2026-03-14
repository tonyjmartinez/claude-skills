# claude-skills MCP Server

A Cloudflare Workers MCP server for managing Claude skills. Read and write skill files from Claude desktop or mobile.

## Tools

| Tool | Description |
|------|-------------|
| `list_skills` | List all available skill names |
| `get_skill` | Retrieve a skill's content by name |
| `write_skill` | Create or update a skill |
| `delete_skill` | Delete a skill |

## Deploy

### 1. Create KV namespace

```bash
wrangler kv:namespace create SKILLS
```

Copy the `id` from the output and update `wrangler.toml`:

```toml
[[kv_namespaces]]
binding = "SKILLS"
id = "your-kv-namespace-id"
```

### 2. Deploy

```bash
npm run deploy
```

### 3. Connect Claude

Add to your Claude desktop `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "claude-skills": {
      "url": "https://claude-skills-mcp.<your-subdomain>.workers.dev/sse"
    }
  }
}
```

Or use the `/mcp` endpoint for streamable HTTP transport.