import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import apiClient, { hasAuthToken } from "../../api/client";
import { PostDownloadModal } from "./PostDownloadModal";

jest.mock("../../api/client", () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
        post: jest.fn(),
    },
    hasAuthToken: jest.fn(),
    getApiError: jest.fn((_err, fallback) => fallback || "Request failed"),
}));

const samplePost = {
    _id: "post-123",
    title: "Essaouira Sunset",
    city: "Essaouira",
    previewImagePath: "essaouira-preview.jpg",
    articleImage: "essaouira-preview.jpg",
    isForSale: true,
    price: 150,
    currency: "MAD",
    ownerId: "owner-1",
    viewerHasPurchased: false,
};

beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    global.fetch = jest.fn();
    window.URL.createObjectURL = jest.fn(() => "blob:mock-url");
    window.URL.revokeObjectURL = jest.fn();
});

test("clicking Download preview downloads the public preview without calling checkout or original download", async () => {
    const onClose = jest.fn();
    global.fetch.mockResolvedValueOnce({
        ok: true,
        blob: async () => new Blob(["preview-bytes"], { type: "image/jpeg" }),
    });

    render(
        <MemoryRouter>
            <PostDownloadModal open post={samplePost} onClose={onClose} />
        </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /download preview/i }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(global.fetch).toHaveBeenCalledWith("/explore/essaouira-preview.jpg");
    expect(apiClient.post).not.toHaveBeenCalled();
    expect(apiClient.get).not.toHaveBeenCalled();
});

test("unpaid logged-in user clicking Buy original calls POST /marketplace/checkout and navigates to /checkout/:orderId", async () => {
    hasAuthToken.mockReturnValue(true);
    apiClient.post.mockResolvedValueOnce({
        data: {
            orderId: "order-999",
            amountCentimes: 15000,
            currency: "MAD",
            checkoutUrl: "/checkout/order-999",
        },
    });
    const onClose = jest.fn();

    render(
        <MemoryRouter initialEntries={["/posts/post-123"]}>
            <Routes>
                <Route path="/posts/:id" element={<PostDownloadModal open post={samplePost} onClose={onClose} />} />
                <Route path="/checkout/:orderId" element={<div>Checkout Page order-999</div>} />
            </Routes>
        </MemoryRouter>
    );

    const buyButton = screen.getByRole("button", { name: /buy original \(150 mad\)/i });
    fireEvent.click(buyButton);

    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith("/marketplace/checkout", { postId: "post-123" }));
    expect(apiClient.get).not.toHaveBeenCalled();
    expect(await screen.findByText("Checkout Page order-999")).toBeInTheDocument();
});

test("unauthenticated user clicking Buy original is redirected to login with return path", async () => {
    hasAuthToken.mockReturnValue(false);

    render(
        <MemoryRouter initialEntries={["/posts/post-123"]}>
            <Routes>
                <Route path="/posts/:id" element={<PostDownloadModal open post={samplePost} onClose={jest.fn()} />} />
                <Route path="/Login" element={<div>Login Page</div>} />
            </Routes>
        </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /buy original \(150 mad\)/i }));

    expect(apiClient.post).not.toHaveBeenCalled();
    expect(await screen.findByText("Login Page")).toBeInTheDocument();
});

test("purchased user sees Download original and downloads from GET /marketplace/download/:postId", async () => {
    hasAuthToken.mockReturnValue(true);
    apiClient.get.mockResolvedValueOnce({ data: new Blob(["original-bytes"]) });
    const onClose = jest.fn();

    render(
        <MemoryRouter>
            <PostDownloadModal
                open
                post={{ ...samplePost, viewerHasPurchased: true }}
                onClose={onClose}
            />
        </MemoryRouter>
    );

    fireEvent.click(screen.getByRole("button", { name: /download original/i }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(apiClient.get).toHaveBeenCalledWith("/marketplace/download/post-123", {
        responseType: "blob",
    });
    expect(apiClient.post).not.toHaveBeenCalled();
});
