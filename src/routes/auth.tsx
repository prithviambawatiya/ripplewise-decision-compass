import { createFileRoute } from "@tanstack/react-router";
import { AuthScreen } from "@/components/account/auth-screen";
export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign in — Ripple OS" },
    { name: "description", content: "Sign in or create an account for your private Ripple OS workspace." },
    { property: "og:title", content: "Sign in — Ripple OS" },
    { property: "og:description", content: "Secure access to saved decisions and actions." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: AuthScreen,
});
