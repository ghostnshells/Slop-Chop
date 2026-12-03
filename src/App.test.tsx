import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("public list", () => {
  it("shows the named file, the later reported size, and named list changes", async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/AI slop posters on the list/i);
    expect(screen.getByRole("article", { name: "Accounts in the named file" })).toHaveTextContent("773");
    expect(screen.getByRole("article", { name: "Latest reported list size" })).toHaveTextContent("785");
    expect(screen.getByRole("article", { name: "Named accounts who left the list" })).toHaveTextContent("2");
    expect(screen.getByRole("article", { name: "Spam-only accounts in the wider public file" })).toHaveTextContent(
      "1,996",
    );
    expect(screen.getByRole("region", { name: "List changes" })).toHaveTextContent("@devvrathans");
    expect(screen.getByRole("region", { name: "List changes" })).toHaveTextContent("@stefano_caioni");
    expect(screen.getByRole("region", { name: "List changes" })).toHaveTextContent("list change");
    expect(screen.getByRole("button", { name: /December 3, 2026, 785 accounts reported/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    await user.type(screen.getByRole("searchbox"), "devvrathans");
    expect(screen.getByRole("link", { name: "@devvrathans" })).toBeInTheDocument();
    expect(screen.getByRole("cell", { name: /Left / })).toBeInTheDocument();

    const text = document.body.textContent ?? "";
    expect(text).not.toMatch(/ghostnshells/i);
    expect(text).not.toMatch(/\bblocked\b/i);
    expect(text).not.toMatch(/\bunblocks?\b/i);
    expect(text).not.toMatch(/block run/i);
    expect(text).not.toMatch(/\b943\b/);
  });

  it("renders a validation failure instead of invented numbers", () => {
    render(<App raw={{ schema_version: "nope" }} />);
    expect(screen.getByRole("heading", { name: /failed validation/i })).toBeInTheDocument();
  });
});
