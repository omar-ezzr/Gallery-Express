import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import { PostCard } from "./PostCard";
import { CANVA_EDITOR_URL } from "../../config/externalLinks";
import { getApiError, toggleHeart } from "../../api/client";

jest.mock("../../api/client", () => ({
    __esModule: true,
    default: {
        put: jest.fn(),
        get: jest.fn(),
    },
    getApiError: jest.fn(() => "Request failed"),
    hasAuthToken: jest.fn(() => false),
    toggleHeart: jest.fn(),
}));

jest.mock("../boards/SaveToBoardButton", () => ({
    SaveToBoardButton: () => <button type="button">Save</button>,
}));

const basePost = {
    _id: "post-1",
    title: "Rabat rooftops",
    city: "Rabat",
    description: "A rooftop photo",
    category: "Architecture",
    articleImage: "photo.jpg",
    previewImagePath: "photo.jpg",
    userID: "owner-1",
    heartCount: 3,
    reactedByCurrentUser: false,
    Heart: 3,
    price: 100,
    currency: "MAD",
    isForSale: true,
    owner: {
        _id: "owner-1",
        username: "omar",
        displayName: "Omar",
        avatarUrl: "",
        instagramUsername: "omar_gallery",
    },
};

beforeEach(() => {
    getApiError.mockReturnValue("Request failed");
});

afterEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
});

function renderCard(post = basePost, props = {}) {
    return render(
        <MemoryRouter>
            <PostCard post={post} {...props} />
        </MemoryRouter>
    );
}

test("hover and focus overlay renders owner and actions", () => {
    renderCard();

    expect(screen.getByRole("button", { name: /edit this photo in canva/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /download options for rabat rooftops/i })).toBeInTheDocument();
    expect(screen.getByText("Omar")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /@omar_gallery/i })).toHaveAttribute("href", "https://www.instagram.com/omar_gallery/");
});

test("Canva action opens the configured external link", () => {
    const openSpy = jest.spyOn(window, "open").mockImplementation(() => null);
    renderCard();

    fireEvent.click(screen.getByRole("button", { name: /edit this photo in canva/i }));

    expect(openSpy).toHaveBeenCalledWith(CANVA_EDITOR_URL, "_blank", "noopener,noreferrer");
    openSpy.mockRestore();
});

test("Download action requests the parent modal without rendering a card-local dialog", () => {
    const onRequestDownload = jest.fn();
    renderCard(basePost, { onRequestDownload });

    fireEvent.click(screen.getByRole("button", { name: /download options for rabat rooftops/i }));

    expect(onRequestDownload).toHaveBeenCalledTimes(1);
    expect(onRequestDownload).toHaveBeenCalledWith(basePost);
    expect(screen.queryByRole("dialog", { name: /choose download quality/i })).not.toBeInTheDocument();
});

test("not-for-sale post does not display a purchase action", () => {
    renderCard({ ...basePost, isForSale: false, price: 0 });

    expect(screen.queryByText(/100 MAD/i)).not.toBeInTheDocument();
});

test("missing Instagram falls back to the SanpGallery profile link", () => {
    renderCard({
        ...basePost,
        owner: {
            ...basePost.owner,
            instagramUsername: "",
        },
    });

    expect(screen.getByRole("link", { name: /@omar/i })).toHaveAttribute("href", "/users/owner-1");
});

test("heart-only reaction control has no Like button and supports inactive and active states", () => {
    const { unmount } = renderCard(basePost);
    expect(screen.queryByRole("button", { name: /like post/i })).not.toBeInTheDocument();
    const addButton = screen.getByRole("button", { name: /add to favorites/i });
    expect(addButton).toHaveAttribute("aria-pressed", "false");
    expect(addButton).toHaveTextContent("3");
    expect(addButton.querySelector(".bx-heart")).toBeInTheDocument();

    unmount();
    renderCard({ ...basePost, reactedByCurrentUser: true });
    const removeButton = screen.getByRole("button", { name: /remove from favorites/i });
    expect(removeButton).toHaveAttribute("aria-pressed", "true");
    expect(removeButton).toHaveClass("heartActive");
    expect(removeButton.querySelector(".bxs-heart")).toBeInTheDocument();
});

test("clicking inactive Heart adds reaction from authoritative response once and pops", async () => {
    toggleHeart.mockResolvedValueOnce({ heartCount: 4, reactedByCurrentUser: true });
    const onReactionUpdate = jest.fn();
    renderCard(basePost, { onReactionUpdate });

    fireEvent.click(screen.getByRole("button", { name: /add to favorites/i }));

    expect(toggleHeart).toHaveBeenCalledWith("post-1");
    expect(screen.getByRole("button", { name: /add to favorites/i })).toBeDisabled();
    await waitFor(() => expect(screen.getByRole("button", { name: /remove from favorites/i })).toHaveAttribute("aria-pressed", "true"));
    expect(screen.getByRole("button", { name: /remove from favorites/i })).toHaveTextContent("4");
    expect(screen.getByRole("button", { name: /remove from favorites/i }).querySelector(".heartPop")).toBeInTheDocument();
    expect(onReactionUpdate).toHaveBeenCalledWith(expect.objectContaining({ heartCount: 4, reactedByCurrentUser: true }));
});

test("clicking active Heart removes reaction from authoritative response without pop", async () => {
    toggleHeart.mockResolvedValueOnce({ heartCount: 2, reactedByCurrentUser: false });
    renderCard({ ...basePost, reactedByCurrentUser: true });

    fireEvent.click(screen.getByRole("button", { name: /remove from favorites/i }));

    expect(toggleHeart).toHaveBeenCalledWith("post-1");
    await waitFor(() => expect(screen.getByRole("button", { name: /add to favorites/i })).toHaveAttribute("aria-pressed", "false"));
    expect(screen.getByRole("button", { name: /add to favorites/i })).toHaveTextContent("2");
    expect(screen.queryByRole("button", { name: /remove from favorites/i })).not.toBeInTheDocument();
});

test("pending Heart request disables rapid repeated clicks", async () => {
    let resolveRequest;
    toggleHeart.mockImplementationOnce(() => new Promise((resolve) => {
        resolveRequest = resolve;
    }));
    renderCard(basePost);

    const button = screen.getByRole("button", { name: /add to favorites/i });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(toggleHeart).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();

    resolveRequest({ heartCount: 4, reactedByCurrentUser: true });
    await waitFor(() => expect(screen.getByRole("button", { name: /remove from favorites/i })).toBeInTheDocument());
});

test("failed Heart request preserves current state and shows an error", async () => {
    toggleHeart.mockImplementationOnce(() => Promise.reject({ response: { data: { message: "Request failed" } } }));
    renderCard({ ...basePost, reactedByCurrentUser: true });

    fireEvent.click(screen.getByRole("button", { name: /remove from favorites/i }));

    await waitFor(() => expect(toggleHeart).toHaveBeenCalledWith("post-1"));
    await waitFor(() => expect(screen.getByText("Request failed")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: /remove from favorites/i })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /remove from favorites/i })).toHaveTextContent("3");
});
