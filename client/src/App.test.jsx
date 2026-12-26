import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { CookiesProvider } from "react-cookie";
import { MemoryRouter } from "react-router-dom";
import apiClient from "./api/client";
import { AppRoutes } from "./App";

jest.mock("./api/client", () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
        post: jest.fn(),
        put: jest.fn(),
    },
    getApiError: jest.fn(() => "Request failed"),
    hasAuthToken: jest.fn(() => false),
}));

beforeEach(() => {
    jest.clearAllMocks();
    apiClient.get.mockResolvedValue({
        data: { posts: [], totalPages: 1 },
    });
});

function renderAt(path) {
    return render(
        <CookiesProvider>
            <MemoryRouter initialEntries={[path]}>
                <AppRoutes />
            </MemoryRouter>
        </CookiesProvider>
    );
}

test("redirects legacy /ExploreContry typo route to canonical Explore page with SanpGallery branding", async () => {
    renderAt("/ExploreContry");

    expect(await screen.findByRole("heading", { name: /discover morocco\./i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /sanpgallery home/i })).toBeInTheDocument();
    expect(screen.queryByText(/atlas gallery/i)).not.toBeInTheDocument();
});

test("redirects legacy /ExploreMarakkech typo route to canonical Marrakech stories page", async () => {
    renderAt("/ExploreMarakkech");

    expect(await screen.findByRole("heading", { name: /marrakech stories/i })).toBeInTheDocument();
});

test("renders styled 404 NotFound page for unknown routes", () => {
    renderAt("/some/non-existent/route");

    expect(screen.getByRole("heading", { name: /page not found/i })).toBeInTheDocument();
    expect(screen.getByText("404")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /explore gallery/i })).toHaveAttribute("href", "/explore");
    expect(screen.getByRole("link", { name: /go home/i })).toHaveAttribute("href", "/");
});

test.each([
    ["/terms", /terms of service/i],
    ["/privacy", /privacy policy/i],
    ["/licence", /photo licence terms/i],
])("renders legal page at %s", (route, headingPattern) => {
    renderAt(route);
    expect(screen.getByRole("heading", { name: headingPattern })).toBeInTheDocument();
});
