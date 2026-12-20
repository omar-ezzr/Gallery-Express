import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { CookiesProvider } from "react-cookie";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import apiClient from "../../api/client";
import { SingIn } from "./singIn";
import { SingUp } from "./singUp";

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
});

function renderSignUp() {
    return render(
        <CookiesProvider>
            <MemoryRouter initialEntries={["/Register"]}>
                <Routes>
                    <Route path="/Register" element={<SingUp />} />
                    <Route path="/Login" element={<SingIn />} />
                </Routes>
            </MemoryRouter>
        </CookiesProvider>
    );
}

test("renders redesigned register form with login link and password visibility toggles", () => {
    renderSignUp();

    expect(screen.getByRole("heading", { name: /create an account/i })).toBeInTheDocument();
    expect(within(screen.getByRole("main")).getByRole("link", { name: /^sign in$/i })).toHaveAttribute(
        "href",
        "/Login"
    );

    const passwordInput = screen.getByLabelText(/^password$/i);
    const confirmInput = screen.getByLabelText(/^confirm password$/i);

    expect(passwordInput).toHaveAttribute("type", "password");
    expect(confirmInput).toHaveAttribute("type", "password");

    fireEvent.click(screen.getByRole("button", { name: /^show password$/i }));
    expect(passwordInput).toHaveAttribute("type", "text");

    fireEvent.click(screen.getByRole("button", { name: /^show confirm password$/i }));
    expect(confirmInput).toHaveAttribute("type", "text");
});

test("shows inline validation feedback for missing fields, short password, and mismatch", () => {
    renderSignUp();

    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(screen.getByText(/username is required\./i)).toBeInTheDocument();
    expect(screen.getByText(/password is required\./i)).toBeInTheDocument();
    expect(screen.getByText(/please confirm your password\./i)).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/^username$/i), { target: { value: "salma" } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: "12345" } });
    fireEvent.change(screen.getByLabelText(/^confirm password$/i), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(screen.getByText(/password must be at least 6 characters\./i)).toBeInTheDocument();
    expect(screen.getByText(/passwords do not match\./i)).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();
});

test("submits credentials to POST /register, shows loading state, and navigates to Login", async () => {
    let resolveRegister;
    apiClient.post.mockImplementation(
        () =>
            new Promise((resolve) => {
                resolveRegister = resolve;
            })
    );

    renderSignUp();

    fireEvent.change(screen.getByLabelText(/^username$/i), { target: { value: "  salma  " } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: "morocco2026" } });
    fireEvent.change(screen.getByLabelText(/^confirm password$/i), { target: { value: "morocco2026" } });

    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    expect(screen.getByRole("button", { name: /creating account\.\.\./i })).toBeDisabled();

    resolveRegister({
        data: {
            message: "User created successfully",
        },
    });

    await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalledWith("/register", {
            username: "salma",
            password: "morocco2026",
        });
    });

    expect(await screen.findByRole("heading", { name: /^sign in$/i })).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/user created successfully/i);
});

test("displays server error alert when registration fails", async () => {
    apiClient.post.mockRejectedValueOnce({
        response: {
            data: {
                error: {
                    message: "user already exists!",
                },
            },
        },
    });

    renderSignUp();

    fireEvent.change(screen.getByLabelText(/^username$/i), { target: { value: "salma" } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: "morocco2026" } });
    fireEvent.change(screen.getByLabelText(/^confirm password$/i), { target: { value: "morocco2026" } });
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/user already exists!/i);
});
