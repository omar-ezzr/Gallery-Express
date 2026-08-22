import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import apiClient, { toggleHeart } from "../../api/client";
import { PostDetail } from "./PostDetail";

jest.mock("../../api/client", () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
        put: jest.fn(),
    },
    getApiError: jest.fn(() => "Request failed"),
    toggleHeart: jest.fn(),
}));

jest.mock("../nav/nav", () => ({
    Nav: () => <nav>Nav</nav>,
}));

jest.mock("../boards/SaveToBoardButton", () => ({
    SaveToBoardButton: () => <button type="button">Save</button>,
}));

jest.mock("../marketplace/MarketplaceActions", () => ({
    MarketplaceActions: () => <div>Marketplace</div>,
}));

jest.mock("../explore/PostDownloadModal", () => ({
    PostDownloadModal: () => null,
}));

const post = {
    _id: "post-1",
    title: "Rabat rooftops",
    city: "Rabat",
    description: "A rooftop photo",
    articleImage: "photo.jpg",
    previewImagePath: "photo.jpg",
    heartCount: 2,
    reactedByCurrentUser: true,
    owner: {
        _id: "owner-1",
        username: "omar",
        displayName: "Omar",
    },
};

function renderDetail() {
    return render(
        <MemoryRouter initialEntries={["/posts/post-1"]}>
            <Routes>
                <Route path="/posts/:id" element={<PostDetail />} />
            </Routes>
        </MemoryRouter>
    );
}

beforeEach(() => {
    jest.clearAllMocks();
    apiClient.get.mockImplementation((url) => {
        if (url === "/posts/post-1") {
            return Promise.resolve({ data: post });
        }
        if (url === "/posts") {
            return Promise.resolve({ data: { posts: [], totalPages: 1 } });
        }
        return Promise.reject(new Error(`Unexpected GET ${url}`));
    });
});

test("PostDetail exposes only the Heart reaction control", async () => {
    renderDetail();

    const heart = await screen.findByRole("button", { name: /remove from favorites/i });
    expect(screen.queryByRole("button", { name: /like post/i })).not.toBeInTheDocument();
    expect(heart).toHaveAttribute("aria-pressed", "true");
    expect(heart).toHaveClass("heartActive");
    expect(heart.querySelector(".bxs-heart")).toBeInTheDocument();
});

test("PostDetail toggles Heart from authoritative response", async () => {
    toggleHeart.mockResolvedValueOnce({ heartCount: 1, reactedByCurrentUser: false });
    renderDetail();

    fireEvent.click(await screen.findByRole("button", { name: /remove from favorites/i }));

    expect(toggleHeart).toHaveBeenCalledWith("post-1");
    await waitFor(() => expect(screen.getByRole("button", { name: /add to favorites/i })).toHaveAttribute("aria-pressed", "false"));
    expect(screen.getByRole("button", { name: /add to favorites/i })).toHaveTextContent("1");
});
