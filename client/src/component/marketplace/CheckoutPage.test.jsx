import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import apiClient, { getApiError, hasAuthToken } from "../../api/client";
import { CheckoutPage } from "./CheckoutPage";

jest.mock("../../api/client", () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
        post: jest.fn(),
    },
    hasAuthToken: jest.fn(),
    getApiError: jest.fn((err, fallback) => err?.response?.data?.message || fallback || "Request failed"),
}));

jest.mock("../nav/nav", () => ({
    Nav: () => <nav>Nav</nav>,
}));

const pendingOrder = {
    orderId: "order-555",
    postId: "post-123",
    status: "PENDING",
    amountCentimes: 15000,
    currency: "MAD",
    post: {
        id: "post-123",
        title: "Essaouira Harbor",
        city: "Essaouira",
        previewImagePath: "essaouira-preview.jpg",
    },
};

function renderCheckout() {
    return render(
        <MemoryRouter initialEntries={["/checkout/order-555"]}>
            <Routes>
                <Route path="/checkout/:orderId" element={<CheckoutPage />} />
                <Route path="/posts/:id" element={<div>Post Detail Page</div>} />
                <Route path="/Login" element={<div>Login Page</div>} />
            </Routes>
        </MemoryRouter>
    );
}

beforeEach(() => {
    jest.clearAllMocks();
    hasAuthToken.mockReturnValue(true);
    getApiError.mockImplementation((err, fallback) => err?.response?.data?.message || fallback || "Request failed");
    window.URL.createObjectURL = jest.fn(() => "blob:original-url");
    window.URL.revokeObjectURL = jest.fn();
});

test("displays order summary, completes payment via Pay Now, and unlocks Download original", async () => {
    apiClient.get.mockImplementation((url) => {
        if (url === "/marketplace/orders/order-555") {
            return Promise.resolve({ data: pendingOrder });
        }
        if (url === "/marketplace/download/post-123") {
            return Promise.resolve({ data: new Blob(["original-image-bytes"]) });
        }
        return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    apiClient.post.mockResolvedValueOnce({
        data: {
            ...pendingOrder,
            status: "PAID",
            licenceGrantId: "grant-1",
            alreadyPaid: false,
        },
    });

    renderCheckout();

    expect(await screen.findByText("Essaouira Harbor")).toBeInTheDocument();
    expect(screen.getByText("150 MAD")).toBeInTheDocument();
    expect(screen.getByAltText("Essaouira Harbor")).toHaveAttribute("src", "/explore/essaouira-preview.jpg");

    fireEvent.click(screen.getByRole("button", { name: /pay now/i }));

    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith("/marketplace/checkout/order-555/pay"));
    expect(await screen.findByText(/payment successful/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /download original/i }));

    await waitFor(() =>
        expect(apiClient.get).toHaveBeenCalledWith("/marketplace/download/post-123", {
            responseType: "blob",
        })
    );
    expect(screen.getByRole("link", { name: /return to post/i })).toHaveAttribute("href", "/posts/post-123");
});

test("handles failed payment error cleanly without unlocking download", async () => {
    apiClient.get.mockResolvedValueOnce({ data: pendingOrder });
    apiClient.post.mockRejectedValueOnce({
        response: { data: { message: "Card declined" } },
    });

    renderCheckout();

    expect(await screen.findByText("Essaouira Harbor")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /pay now/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Card declined");
    expect(screen.queryByRole("button", { name: /download original/i })).not.toBeInTheDocument();
});
