import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { App } from "./App";

describe("public list", () => {
  it("shows the full list, both size series, and the AI filter", async () => {
    const user = userEvent.setup({ delay: null });
    render(<App />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("2,808");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/accounts on the full list/i);
    expect(screen.getByRole("article", { name: "AI-flagged accounts" })).toHaveTextContent("785");
    expect(screen.getByRole("article", { name: "Spam-only accounts" })).toHaveTextContent("2,023");
    expect(screen.getByText(/Flags are sampled signals, not proof/)).toBeInTheDocument();

    const full = screen.getByRole("list", { name: "Full list observations" });
    expect(full).toHaveTextContent("November 8, 2026: 2,769");
    expect(full).toHaveTextContent("December 3, 2026: 2,808");
    expect(screen.getAllByText(/not tracked daily/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Nov 7 has no observation/)).toBeInTheDocument();
    expect(document.querySelectorAll('[data-series="all"]')).toHaveLength(2);
    expect(document.querySelectorAll('polyline[data-series="ai"]')).toHaveLength(1);
    expect(document.querySelector('polyline[data-series="all"]')).toBeNull();
    expect(document.querySelectorAll('[data-series="ai-point"]')).toHaveLength(28);

    expect(screen.getByText(/Showing 40 of 2,808/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "AI-flagged" }));
    expect(screen.getByText(/Showing 40 of 785/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Spam-only" }));
    expect(screen.getByText(/Showing 40 of 2,023/)).toBeInTheDocument();

    expect(screen.getByRole("region", { name: "Sampled replies" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Time frame" })).toBeInTheDocument();
    expect(screen.getByText(/not a lifetime post total/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Before Dec 3" }));
    expect(screen.getByText(/No accounts in this file were first or last seen/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Latest file" }));

    expect(screen.getByRole("region", { name: "List changes" })).toHaveTextContent("@grok");
    expect(screen.getByRole("region", { name: "List changes" })).toHaveTextContent("@devvrathans");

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
