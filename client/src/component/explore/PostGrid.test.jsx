import { StrictMode } from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter } from "react-router-dom";
import apiClient, { hasAuthToken } from "../../api/client";
import { PostGrid } from "./PostGrid";

jest.mock("../../api/client", () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
        put: jest.fn(),
    },
    getApiError: jest.fn(() => "Request failed"),
    hasAuthToken: jest.fn(() => true),
}));

jest.mock("../boards/SaveToBoardButton", () => ({
    SaveToBoardButton: ({ wrapperClassName = "", triggerClassName = "" }) => (
        <div className={wrapperClassName}>
            <button type="button" className={triggerClassName}>Save</button>
        </div>
    ),
}));

const posts = [
    {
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
    },
    {
        _id: "post-2",
        title: "Casa street",
        city: "Casa",
        description: "A street photo",
        articleImage: "photo-2.jpg",
        previewImagePath: "photo-2.jpg",
        userID: "owner-2",
        heartCount: 0,
        reactedByCurrentUser: false,
        isForSale: false,
        owner: {
            _id: "owner-2",
            username: "amina",
            displayName: "Amina",
            avatarUrl: "",
            instagramUsername: "",
        },
    },
];

let anchorClickSpy;

function mockPostsResponse(nextPosts = posts) {
    apiClient.get.mockImplementation((url) => {
        if (url === "/posts") {
            return Promise.resolve({ data: { posts: nextPosts, totalPages: 1 } });
        }

        if (url.startsWith("/marketplace/download/")) {
            return Promise.resolve({ data: new Blob(["original"]) });
        }

        return Promise.reject(new Error(`Unexpected GET ${url}`));
    });
}

function renderGrid(ui = <PostGrid />) {
    return render(<MemoryRouter>{ui}</MemoryRouter>);
}

beforeEach(() => {
    jest.clearAllMocks();
    hasAuthToken.mockReturnValue(true);
    mockPostsResponse();
    window.localStorage.clear();
    global.fetch = jest.fn(() => Promise.resolve({
        ok: true,
        blob: () => Promise.resolve(new Blob(["preview"])),
    }));
    window.URL.createObjectURL = jest.fn(() => "blob:test");
    window.URL.revokeObjectURL = jest.fn();
    anchorClickSpy = jest.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
});

afterEach(() => {
    anchorClickSpy?.mockRestore();
});

test("download modal is not rendered initially, including in Strict Mode", async () => {
    renderGrid(
        <StrictMode>
            <PostGrid />
        </StrictMode>
    );

    expect(await screen.findByRole("button", { name: /download options for rabat rooftops/i })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: /choose download quality/i })).not.toBeInTheDocument();
});

test("clicking one card download renders exactly one dialog and does not request a download", async () => {
    renderGrid();

    fireEvent.click(await screen.findByRole("button", { name: /download options for rabat rooftops/i }));

    expect(screen.getAllByRole("dialog", { name: /choose download quality/i })).toHaveLength(1);
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    expect(apiClient.get).toHaveBeenCalledWith("/posts", expect.any(Object));
    expect(global.fetch).not.toHaveBeenCalled();
});

test("Cancel, X, backdrop, inside click, and Escape close behavior is controlled", async () => {
    renderGrid();

    fireEvent.click(await screen.findByRole("button", { name: /download options for rabat rooftops/i }));
    const dialog = screen.getByRole("dialog", { name: /choose download quality/i });
    fireEvent.mouseDown(dialog);
    expect(screen.getAllByRole("dialog")).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /download options for rabat rooftops/i }));
    fireEvent.click(screen.getByRole("button", { name: /close download options/i }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /download options for rabat rooftops/i }));
    fireEvent.mouseDown(screen.getByRole("presentation"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /download options for rabat rooftops/i }));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("preview download runs once and closes the modal without original download", async () => {
    renderGrid();

    fireEvent.click(await screen.findByRole("button", { name: /download options for rabat rooftops/i }));
    await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: /download preview/i }));
    });

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    expect(apiClient.get).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});

test("original download runs once for the owner and closes the modal", async () => {
    window.localStorage.setItem("userID", "owner-1");
    renderGrid();

    fireEvent.click(await screen.findByRole("button", { name: /download options for rabat rooftops/i }));
    await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: /download original/i }));
    });

    await waitFor(() => (
        expect(apiClient.get.mock.calls.filter(([url]) => url === "/marketplace/download/post-1")).toHaveLength(1)
    ));
    expect(global.fetch).not.toHaveBeenCalled();
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
});

test("rerendering posts after closing does not reopen the modal", async () => {
    const { rerender } = renderGrid();

    fireEvent.click(await screen.findByRole("button", { name: /download options for rabat rooftops/i }));
    fireEvent.click(screen.getByRole("button", { name: /cancel/i }));

    rerender(
        <MemoryRouter>
            <PostGrid city="Rabat" />
        </MemoryRouter>
    );

    await screen.findByRole("button", { name: /download options for rabat rooftops/i });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
