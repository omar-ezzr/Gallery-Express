import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CookiesProvider } from "react-cookie";
import { MemoryRouter } from "react-router-dom";
import apiClient from "../../api/client";
import { Explore } from "./explore";

jest.mock("../../api/client", () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
        put: jest.fn(),
    },
    getApiError: jest.fn(() => "Request failed"),
    hasAuthToken: jest.fn(() => false),
}));

beforeEach(() => {
    jest.clearAllMocks();
    apiClient.get.mockResolvedValue({
        data: {
            posts: [],
            totalPages: 1,
        },
    });
});

function renderExplore(initialEntries = ["/ExploreContry"]) {
    return render(
        <CookiesProvider>
            <MemoryRouter initialEntries={initialEntries}>
                <Explore />
            </MemoryRouter>
        </CookiesProvider>
    );
}

test("renders Explore intro, search bar with clear button, and city filter chips", async () => {
    renderExplore();

    expect(screen.getByRole("heading", { name: /discover morocco\./i })).toBeInTheDocument();
    expect(screen.getByText(/explore beautiful places through the eyes of local photographers\./i)).toBeInTheDocument();

    for (const city of ["All", "Rabat", "Casablanca", "Marrakech", "Chefchaouen", "Essaouira"]) {
        expect(screen.getByRole("button", { name: city })).toBeInTheDocument();
    }

    const searchInput = screen.getByPlaceholderText(/search by title, city, category, or tags/i);
    expect(screen.queryByRole("button", { name: /clear search/i })).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: "medina" } });
    const clearBtn = screen.getByRole("button", { name: /clear search/i });
    expect(clearBtn).toBeInTheDocument();

    fireEvent.click(clearBtn);
    expect(searchInput).toHaveValue("");
});

test("toggles advanced filters panel and resets active filters", async () => {
    renderExplore();

    const filtersButton = screen.getByRole("button", { name: /filters/i });
    expect(filtersButton).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByLabelText(/^category$/i)).not.toBeInTheDocument();

    fireEvent.click(filtersButton);
    expect(filtersButton).toHaveAttribute("aria-expanded", "true");

    const categorySelect = screen.getByLabelText(/^category$/i);
    const sortSelect = screen.getByLabelText(/^sort by$/i);

    fireEvent.change(categorySelect, { target: { value: "Desert & Dunes" } });
    fireEvent.change(sortSelect, { target: { value: "mostLiked" } });

    await waitFor(() => {
        expect(apiClient.get).toHaveBeenLastCalledWith("/posts", expect.objectContaining({
            params: expect.objectContaining({
                category: "Desert & Dunes",
                sort: "mostLiked",
            }),
        }));
    });

    fireEvent.click(screen.getByRole("button", { name: /essaouira/i }));
    await waitFor(() => {
        expect(apiClient.get).toHaveBeenLastCalledWith("/posts", expect.objectContaining({
            params: expect.objectContaining({
                city: "Essaouira",
            }),
        }));
    });

    const resetButtons = screen.getAllByRole("button", { name: /reset filters/i });
    fireEvent.click(resetButtons[0]);

    expect(categorySelect).toHaveValue("");
    expect(sortSelect).toHaveValue("newest");
});

test.each([
    ["mobile", 375, 2],
    ["tablet", 768, 3],
    ["laptop", 1280, 4],
    ["desktop", 1500, 5],
])("renders %s masonry layout (%ipx -> %i columns)", async (_label, width, expectedColumns) => {
    Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: width });
    apiClient.get.mockResolvedValue({
        data: {
            posts: Array.from({ length: 6 }, (_, index) => ({
                _id: `post-${index + 1}`,
                title: `Photo ${index + 1}`,
                city: "Rabat",
                description: "Sample photo",
                articleImage: `photo-${index + 1}.jpg`,
                heartCount: index,
            })),
            totalPages: 1,
        },
    });

    renderExplore();

    const gallery = await screen.findByRole("list", { name: /photography gallery/i });
    expect(gallery.children).toHaveLength(expectedColumns);
});
