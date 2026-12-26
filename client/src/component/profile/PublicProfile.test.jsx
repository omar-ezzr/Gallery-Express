import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import apiClient, { getApiError, hasAuthToken } from "../../api/client";
import { PublicProfile } from "./PublicProfile";

jest.mock("../../api/client", () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
        post: jest.fn(),
        delete: jest.fn(),
    },
    hasAuthToken: jest.fn(),
    getApiError: jest.fn(),
}));

jest.mock("../nav/nav", () => ({
    Nav: () => <nav>Nav</nav>,
}));

beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    hasAuthToken.mockReturnValue(true);
    getApiError.mockImplementation((_err, fallback) => fallback || "Request failed");
});

test("displays follower counts and toggles Follow / Following on public profile", async () => {
    apiClient.get.mockResolvedValueOnce({
        data: {
            user: {
                _id: "creator-1",
                username: "nadia",
                displayName: "Nadia",
                bio: "Travel photographer",
            },
            posts: [],
            boards: [],
            followStats: {
                followerCount: 4,
                followingCount: 2,
                followedByCurrentUser: false,
            },
        },
    });
    apiClient.post.mockResolvedValueOnce({
        data: {
            following: true,
            followerCount: 5,
            followingCount: 2,
        },
    });
    apiClient.delete.mockResolvedValueOnce({
        data: {
            following: false,
            followerCount: 4,
            followingCount: 2,
        },
    });

    render(
        <MemoryRouter initialEntries={["/users/creator-1"]}>
            <Routes>
                <Route path="/users/:id" element={<PublicProfile />} />
            </Routes>
        </MemoryRouter>
    );

    expect(await screen.findByText("Nadia")).toBeInTheDocument();
    const followBtn = screen.getByRole("button", { name: /^follow$/i });
    fireEvent.click(followBtn);

    await waitFor(() => expect(apiClient.post).toHaveBeenCalledWith("/follows/creator-1"));
    const followingBtn = await screen.findByRole("button", { name: /^following$/i });
    expect(screen.getByText(/followers/i)).toHaveTextContent("5 followers");

    fireEvent.click(followingBtn);
    await waitFor(() => expect(apiClient.delete).toHaveBeenCalledWith("/follows/creator-1"));
    expect(await screen.findByRole("button", { name: /^follow$/i })).toBeInTheDocument();
});
