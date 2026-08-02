import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CookiesProvider } from "react-cookie";
import { MemoryRouter } from "react-router-dom";
import apiClient from "../../api/client";
import { SingIn } from "./singIn";

jest.mock("../../api/client", () => ({
    __esModule: true,
    default: {
        post: jest.fn(),
    },
}));

beforeEach(() => {
    document.cookie = "token=; Max-Age=0";
    window.localStorage.clear();
    apiClient.post.mockReset();
});

test("login stores the auth token cookie and user id", async () => {
    apiClient.post.mockResolvedValue({
        data: {
            token: "test-token",
            userId: "user-1",
        },
    });

    const { container } = render(
        <CookiesProvider>
            <MemoryRouter>
                <SingIn />
            </MemoryRouter>
        </CookiesProvider>
    );

    fireEvent.change(container.querySelector('input[type="text"]'), {
        target: { value: "omar" },
    });
    fireEvent.change(container.querySelector('input[type="password"]'), {
        target: { value: "secret" },
    });
    fireEvent.click(screen.getByRole("button", { name: /login/i }));

    await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalledWith("/login", {
            username: "omar",
            password: "secret",
        });
        expect(document.cookie).toContain("token=test-token");
        expect(window.localStorage.getItem("userID")).toBe("user-1");
    });
});
