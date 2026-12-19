import { createFileRoute } from "@tanstack/react-router";

import { Chat } from "@/components/mbank/chat";

const title = "MBank · Converse com a Mia sobre suas finanças";
const description =
  "Chat financeiro do MBank: consulte contas, saldos e transações e entenda seus gastos em linguagem simples. Demonstração educacional com dados fictícios.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <Chat />;
}
