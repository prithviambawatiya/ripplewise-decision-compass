import { createFileRoute } from "@tanstack/react-router";
import { AuthScreen } from "@/components/account/auth-screen";
export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Ripple OS — Decision Impact Intelligence" },
    { name: "description", content: "Access your private Ripple OS decision intelligence workspace." },
    { property: "og:title", content: "Ripple OS — Decision Impact Intelligence" },
    { property: "og:description", content: "Private decision analysis, action tracking, and accountable history." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: AuthScreen,
});
