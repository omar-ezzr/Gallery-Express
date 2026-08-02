import { fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import { PostCard } from "./PostCard";
import { CANVA_EDITOR_URL } from "../../config/externalLinks";

jest.mock("../../api/client", () => ({
    __esModule: true,
    default: {
        put: jest.fn(),
        get: jest.fn(),
    },
    getApiError: jest.fn(() => "Request failed"),
    hasAuthToken: jest.fn(() => false),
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
    LIKE: 2,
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

afterEach(() => {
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
