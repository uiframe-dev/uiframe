# uiframe

Finds, reads and installs UIFrame components. It works from a terminal, or as an MCP server for a coding agent.
UIFrame items are React 19 components that you get as source files: TypeScript, CSS Modules and design tokens.

Needs Node.js 20 or newer. It has no dependencies.

## Use

Run it in the root of a React project, the folder with `package.json`.

```bash
npx uiframe search "date range"
npx uiframe info date-range-picker
npx uiframe add button date-range-picker
npx uiframe update
```

Files go to `src/components/uiframe/`, or to `components/uiframe/` when the project has no `src` folder. The tool then prints
the npm packages to install. Import `components/uiframe/tokens.css` once at the root of the app.

A file that you edited is never replaced, unless you add `--overwrite`. If an update would replace one, nothing is written.

## Coding agents

```bash
claude mcp add uiframe -- npx -y uiframe mcp
codex mcp add uiframe -- npx -y uiframe mcp
```

`npx uiframe skill` writes a short guide for agents into the project.

For a tool that always behaves the same, name its version: `npx -y uiframe@0.1.0 mcp`.

## Pro items

Set `UIFRAME_LICENSE_KEY` to your licence key. Keep it out of version control.

## What it sends

It asks `https://uiframe.dev` for the catalog and for the items you name. The licence key goes to that address only, and only
for Pro items. Nothing else about you or your project is sent.

| Setting | Meaning |
| --- | --- |
| `UIFRAME_LICENSE_KEY` | Your licence key, for Pro items |
| `UIFRAME_REGISTRY` | Another address to read items from. It must be https, or http on your own machine |
| `UIFRAME_LICENSE_REGISTRY` | The same address again, if your licence key may go there too |

Questions and security reports: hello@uiframe.dev
