import { render, screen, fireEvent } from "@testing-library/react";
import App from "./App";

test("shows archived reports without a default prediction", () => {
  render(<App />);
  expect(
    screen.getAllByRole("link").filter((a) => a.href.endsWith(".pdf")),
  ).toHaveLength(4);
  expect(screen.queryByText(/model classification only/i)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "KIC 10797460" }));
  expect(screen.getByLabelText("Target ID")).toHaveValue("10797460");
  expect(screen.queryByRole("checkbox")).toBeNull();
});

test("sends TESS duration in hours and shows pipeline errors", async () => {
  global.fetch = jest
    .fn()
    .mockResolvedValue({
      ok: false,
      json: async () => ({ error: "No observations" }),
    });
  AbortSignal.timeout = jest.fn();
  render(<App />);
  fireEvent.click(screen.getByRole("button", { name: "TIC 261108232" }));
  fireEvent.click(screen.getByRole("checkbox"));
  screen
    .getAllByRole("spinbutton")
    .forEach((el, i) =>
      fireEvent.change(el, { target: { value: ["2", "1300", "3"][i] } }),
    );
  fireEvent.click(screen.getByText("Run analysis"));
  expect(await screen.findByText(/No observations/)).toBeInTheDocument();
  expect(JSON.parse(fetch.mock.calls[0][1].body).duration_override).toBe(3);
});
