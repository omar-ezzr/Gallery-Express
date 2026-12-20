import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CookiesProvider } from "react-cookie";
import { MemoryRouter } from "react-router-dom";
import apiClient from "../../api/client";
import { Nav } from "./nav";

jest.mock("../../api/client", () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
    },
}));

beforeEach(() => {
    document.cookie = "token=; Max-Age=0";
    window.localStorage.clear();
    apiClient.get.mockResolvedValue({ data: { user: { username: "omar", displayName: "Omar" } } });
});

test("logout from profile dropdown removes the auth token cookie and user id", async () => {
    document.cookie = "token=test-token";
    window.localStorage.setItem("userID", "user-1");

    render(
        <CookiesProvider>
            <MemoryRouter initialEntries={["/ExploreContry"]}>
                <Nav />
            </MemoryRouter>
        </CookiesProvider>
    );

    const exploreLink = screen.getByRole("link", { name: /^explore$/i });
    expect(exploreLink).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: /upload a photo/i })).toHaveAttribute("href", "/create");

    fireEvent.click(screen.getByRole("button", { name: /account menu/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /logout/i }));

    await waitFor(() => {
        expect(document.cookie).not.toContain("token=");
        expect(window.localStorage.getItem("userID")).toBeNull();
    });
});
