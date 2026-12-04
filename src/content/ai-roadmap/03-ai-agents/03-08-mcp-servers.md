---
title: "MCP Servers in AI Agents — From Basics to Practical Usage"
order: 308
subsection: "Area 03: AI Agents"
tags: [ai-roadmap, agents, area-03, concept-08]
---

# MCP Servers in AI Agents — From Basics to Practical Usage

An **MCP (Model Context Protocol) server** is a service/process that exposes **tools, resources (data/context), and prompt templates** through a standardized protocol interface so compatible AI applications and agents can discover and invoke capabilities consistently—without writing custom one-off glue code for every single model/client combination.

Instead of building bespoke integration wrappers from scratch for each app-to-data-source pair, an MCP server standardizes how capabilities are advertised and executed.

## 1. Real-world example: Exposing internal runbooks & ticket lookup via MCP
Suppose your engineering team wants agents and IDEs to query internal runbooks and check incident status safely:
* You build an **MCP server** (e.g., `incident-tools-mcp`) that exposes:
  * **Tools:** `get_incident(incident_id)` and `search_runbooks(query)`
  * **Resources:** readable runbook/config items with clear URIs/metadata
  * **Prompts:** reusable structured prompt templates for incident triage
* Any MCP-compatible client/agent can connect, inspect available tools/resources, and call them through the standard protocol.

## 2. Why MCP servers help in agent architectures
* **Standardized capability exposure:** Decouples *where tools/data live* (an MCP server wrapping an API, DB, file/doc service, or internal tool) from *which agent/client uses them*.
* **Cleaner modularity & reuse:** Multiple agents, workflows, or developer tools can reuse well-tested server capabilities rather than duplicating integration logic.

## 3. Core responsibilities & security hygiene of an MCP server
1. **Clear capability schemas & descriptions:** Define exact tool names, input schemas, clear descriptions, and clean structured error responses.
2. **Authentication, authorization & least privilege:** Authenticate callers, enforce permissions/scopes on every operation, and expose only the tools/data actually needed—never hand over broad admin credentials blindly.
3. **Input validation & safe execution:** Validate arguments, enforce timeouts/rate limits, avoid shell/SQL injection, and never store secrets inside prompts or logs.
4. **Trust boundary:** Only connect to MCP servers you trust/vet—a compromised or untrusted MCP server can return malicious/injected text or exfiltrate data if over-privileged.

## 4. Practical example: Read-only vs. write tools on an MCP server
Suppose an MCP server wraps a production database:
* Exposing a read-only `get_order_summary(order_id)` tool with strict parameter validation and row/field limits is much safer than exposing arbitrary raw SQL execution.
* Any mutating/high-impact action should still require strict authorization and human approval where appropriate.

## 5. MCP Servers in Agents, Skills & Security
* **Pairs with MCP Clients & Agent Skills:** MCP servers provide standardized tools/resources/prompts; MCP clients connect and invoke them; Agent Skills package task-specific instructions/scripts that agents load when needed.
* **Security checklist:** Treat external/tool responses as untrusted data, audit tool calls, and verify server trust before enabling.

## 6. Practical: Build a clean MCP-style tool server handler in Python
```python
from dataclasses import dataclass
from typing import Callable

@dataclass
class McpToolSpec:
    name: str
    description: str
    input_schema: dict
    handler: Callable[[dict], dict]

class MinimalMcpServer:
    def __init__(self, server_name: str):
        self.server_name = server_name
        self._tools: dict[str, McpToolSpec] = {}

    def register_tool(self, spec: McpToolSpec) -> None:
        self._tools[spec.name] = spec

    def list_tools(self) -> list[dict]:
        return [
            {
                "name": t.name,
                "description": t.description,
                "input_schema": t.input_schema,
            }
            for t in self._tools.values()
        ]

    def call_tool(self, name: str, arguments: dict) -> dict:
        tool = self._tools.get(name)
        if not tool:
            return {"isError": True, "error": f"Unknown tool '{name}'"}
        try:
            result = tool.handler(arguments)
            return {"isError": False, "result": result}
        except ValueError as exc:
            return {"isError": True, "error": str(exc)}

def fetch_service_health(args: dict) -> dict:
    svc = args.get("service_name", "").strip()
    if not svc:
        raise ValueError("service_name is required")
    return {"service_name": svc, "status": "healthy", "p95_ms": 142}

server = MinimalMcpServer("ops-health-mcp")
server.register_tool(
    McpToolSpec(
        name="fetch_service_health",
        description="Return current health status and p95 latency for a service.",
        input_schema={"type": "object", "properties": {"service_name": {"type": "string"}}, "required": ["service_name"]},
        handler=fetch_service_health,
    )
)

print("Tools:", server.list_tools())
print("Call result:", server.call_tool("fetch_service_health", {"service_name": "checkout-api"}))
```
*(For full protocol transport, sessions, resources, and prompts, use the official Model Context Protocol SDK for your language.)*

## 7. Common misconceptions

| Misconception | Reality |
| :--- | :--- |
| An MCP server is an LLM itself | An MCP server exposes tools, resources, and/or prompts over a standard protocol for clients/agents to use |
| Connecting to any MCP server is automatically safe | Only use trusted/vetted MCP servers; enforce least privilege, input validation, auth, and audit logging |
| MCP servers eliminate the need for input validation and permissions | You must still validate inputs, enforce authorization, and guard risky actions on the server/backend |
| Every MCP server must expose write/admin capabilities | Many valuable MCP servers are safe, read-only wrappers around docs, metrics, or query endpoints |

## 8. SDE2 / AI engineering interview questions
* **Q1. What is an MCP (Model Context Protocol) server and what can it expose?** It is a server implementing the Model Context Protocol to expose tools, resources (contextual data), and prompts in a standard format that compatible clients/agents can discover and invoke.
* **Q2. Why use MCP servers instead of hardcoding custom tool integrations inside every client?** It standardizes capability discovery and invocation across clients and agents, making tools/resources reusable and modular rather than re-implementing bespoke glue everywhere.
* **Q3. What security controls should you apply when building or connecting to an MCP server?** Vet server trustworthiness, enforce authentication/authorization and least-privilege scopes, validate tool inputs strictly, handle errors cleanly, and log tool calls for auditing.
* **Q4. How do MCP servers and MCP clients relate?** An MCP server offers tools/resources/prompts, while an MCP client connects to the server, lists available capabilities, and invokes them on behalf of an application or agent.

## 9. Test your understanding
1. What three main things can an MCP server standardize/offer? *(Tools, resources, and prompts.)*
2. Should an MCP server validate inputs and enforce least-privilege access? *(Yes.)*
3. Is it safe to blindly trust an unverified third-party MCP server with sensitive data/tools? *(No—only connect to trusted MCP servers and scope permissions tightly.)*
4. What does an MCP server return if a tool receives invalid arguments? *(A structured error response rather than crashing.)*

**Key mental model:** An MCP server standardizes how tools, resources, and prompts are exposed to agents—keep schemas clear, permissions tight, and server trust verified.
