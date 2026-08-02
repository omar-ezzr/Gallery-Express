import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CookiesProvider } from "react-cookie";
import { MemoryRouter } from "react-router-dom";
import { Nav } from "./nav";

beforeEach(() => {
    document.cookie = "token=; Max-Age=0";
    window.localStorage.clear();
});

test("logout removes the auth token cookie and user id", async () => {
    document.cookie = "token=test-token";
    window.localStorage.setItem("userID", "user-1");

    render(
        <CookiesProvider>
            <MemoryRouter>
                <Nav />
            </MemoryRouter>
        </CookiesProvider>
    );

    fireEvent.click(screen.getByRole("button", { name: /logout/i }));

    await waitFor(() => {
        expect(document.cookie).not.toContain("token=");
        expect(window.localStorage.getItem("userID")).toBeNull();
    });
});
