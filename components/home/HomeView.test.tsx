import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { HomeView } from "./HomeView";

describe("<HomeView>", () => {
  it("starts with Başla, then shows the four menu options", async () => {
    render(<HomeView level="A2" streak={3} />);
    expect(screen.queryByRole("navigation", { name: /ana menü/i })).not.toBeInTheDocument();

    await userEvent.setup().click(screen.getByRole("button", { name: /başla/i }));

    const links = screen.getAllByRole("link").map((a) => a.getAttribute("href"));
    expect(links).toEqual(["/chat", "/speak", "/test", "/progress"]);
    expect(screen.getByText(/3 gün/)).toBeInTheDocument();
  });
});
