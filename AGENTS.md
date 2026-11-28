<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Impact analysis runs in the deterministic engine `src/lib/ripple/engine.ts` (no AI call) — keeps the hackathon demo reproducible offline; swap for a server function if a live model is added.
- Private workspace state uses authenticated server functions and TanStack Query in `src/lib/ripple/store.tsx`; never restore browser demo state into customer accounts, to preserve account isolation.
- Keep app pages under the client-only `_authenticated` layout and use the single root-mounted account subscriber, to avoid SSR session loops and competing session listeners.
- Workspace writes go through the owner-checked transactional `mutate_ripple` database function; clients cannot write audit events or grant roles, to prevent forged history and partial approvals.
- The React Flow graph is lazy-loaded behind `<ClientOnly>` — it is browser-only.
- `src/components/ui/chart.tsx` was removed — it is incompatible with Recharts v3; use Recharts directly.
- Heavy client deps are listed in vite optimizeDeps.include — late discovery reloaded the preview with a duplicate React and crashed it.
