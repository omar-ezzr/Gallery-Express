import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CookiesProvider } from "react-cookie";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import apiClient from "../../api/client";
import { SingIn } from "./singIn";

jest.mock("../../api/client", () => {
    const actual = jest.requireActual("../../api/client");
    return {
        __esModule: true,
        default: {
            get: jest.fn(),
            post: jest.fn(),
        },
        getApiError: actual.getApiError,
    };
});

beforeEach(() => {
    document.cookie = "token=; path=/; Max-Age=0";
    document.cookie = "token=; Max-Age=0";
    window.localStorage.clear();
    apiClient.get.mockReset();
    apiClient.post.mockReset();
    apiClient.get.mockResolvedValue({
        data: { user: { username: "omar", displayName: "Omar" } },
    });
});

function renderSignIn(initialEntries = ["/Login"]) {
    return render(
        <CookiesProvider>
            <MemoryRouter initialEntries={initialEntries}>
                <Routes>
                    <Route path="/Login" element={<SingIn />} />
                    <Route path="/Register" element={<div>Register Page</div>} />
                    <Route path="/create" element={<div>Create Page</div>} />
                    <Route path="/" element={<div>Home Page</div>} />
                </Routes>
            </MemoryRouter>
        </CookiesProvider>
    );
}

test("renders redesigned login form with register link and password toggle", () => {
    renderSignIn();

    expect(screen.getByRole("heading", { name: /^sign in$/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /create an account/i })).toHaveAttribute("href", "/Register");

    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute("type", "password");

    const toggleButton = screen.getByRole("button", { name: /show password/i });
    expect(toggleButton).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(toggleButton);
    expect(passwordInput).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: /hide password/i })).toHaveAttribute("aria-pressed", "true");
});

test("shows inline validation errors when submitting empty login form", () => {
    renderSignIn();

    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    expect(screen.getByText(/username is required\./i)).toBeInTheDocument();
    expect(screen.getByText(/password is required\./i)).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
});

test("login stores the auth token cookie and user id, then navigates to redirect target", async () => {
    let resolveLogin;
    apiClient.post.mockImplementation(
        () =>
            new Promise((resolve) => {
                resolveLogin = resolve;
            })
    );

    renderSignIn(["/Login?redirect=%2Fcreate"]);

    fireEvent.change(screen.getByLabelText(/^username$/i), {
        target: { value: "  omar  " },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
        target: { value: "secret" },
    });

    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    const submittingButton = screen.getByRole("button", { name: /signing in\.\.\./i });
    expect(submittingButton).toBeDisabled();

    resolveLogin({
        data: {
            token: "test-token",
            userId: "user-1",
        },
    });

    await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalledWith("/login", {
            username: "omar",
            password: "secret",
        });
        expect(document.cookie).toContain("token=test-token");
        expect(window.localStorage.getItem("userID")).toBe("user-1");
    });

    expect(await screen.findByText("Create Page")).toBeInTheDocument();
});

test("displays server error alert when login fails", async () => {
    apiClient.post.mockRejectedValueOnce({
        response: {
            data: {
                error: {
                    message: "Username or password is incorrect",
                },
            },
        },
    });

    renderSignIn();

    fireEvent.change(screen.getByLabelText(/^username$/i), {
        target: { value: "omar" },
    });
    fireEvent.change(screen.getByLabelText(/^password$/i), {
        target: { value: "wrongpass" },
    });
    fireEvent.click(screen.getByRole("button", { name: /^sign in$/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/username or password is incorrect/i);
    expect(document.cookie).not.toContain("token=");
});

test("displays registration success message passed through route state", () => {
    renderSignIn([
        {
            pathname: "/Login",
            state: { registeredMessage: "User created successfully" },
        },
    ]);

    expect(screen.getByRole("status")).toHaveTextContent(/user created successfully/i);
});

test("logout via header navigation removes the token cookie after login", async () => {
    document.cookie = "token=active-token; path=/";
    window.localStorage.setItem("userID", "user-1");

    renderSignIn();

    fireEvent.click(screen.getByRole("button", { name: /account menu/i }));
    fireEvent.click(screen.getByRole("menuitem", { name: /logout/i }));

    await waitFor(() => {
        expect(document.cookie).not.toContain("token=");
        expect(window.localStorage.getItem("userID")).toBeNull();
    });
});
