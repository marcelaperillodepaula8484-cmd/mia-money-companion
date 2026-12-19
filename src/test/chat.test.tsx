import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const getAccounts = vi.fn();

vi.mock("@/lib/finance/data-source", () => ({
  financeSource: {
    kind: "local-sample",
    getAccounts: () => getAccounts(),
    getTransactions: async () => [],
  },
}));

import { Chat } from "@/components/mbank/chat";

describe("chat da Mia", () => {
  beforeEach(() => {
    window.localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    getAccounts.mockReset();
  });

  it("mostra uma mensagem amigável e permite tentar de novo quando a consulta falha", async () => {
    getAccounts.mockRejectedValueOnce(new Error("fonte indisponível"));
    getAccounts.mockResolvedValue([]);
    render(<Chat />);

    fireEvent.click(screen.getByRole("button", { name: "Mostrar minhas contas" }));
    expect(await screen.findByRole("status", { name: "Mia está respondendo" })).toBeTruthy();
    expect(
      await screen.findByText(/Não consegui consultar os dados agora/, {}, { timeout: 3000 }),
    ).toBeTruthy();
    expect(screen.queryByText(/fonte indisponível/)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    expect(await screen.findByText(/Você tem 0 contas/, {}, { timeout: 3000 })).toBeTruthy();
  });

  it("mantém o aviso de dados fictícios e o rodapé durante a conversa", async () => {
    getAccounts.mockResolvedValue([]);
    render(<Chat />);
    fireEvent.click(screen.getByRole("button", { name: "Mostrar minhas contas" }));
    await screen.findByText(/Você tem 0 contas/, {}, { timeout: 3000 });
    expect(screen.getByText("Demonstração · Dados fictícios")).toBeTruthy();
    expect(screen.getByText("Desenvolvido por Marcela Perillo | Projeto DIO")).toBeTruthy();
  });
});
