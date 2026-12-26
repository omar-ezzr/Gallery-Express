import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { ModerationDashboard } from "./ModerationDashboard";

jest.mock("../../api/client", () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
        patch: jest.fn(),
    },
    getApiError: jest.fn(),
}));

jest.mock("../nav/nav", () => ({
    Nav: () => <nav>Nav</nav>,
}));

beforeEach(() => {
    jest.clearAllMocks();
    getApiError.mockImplementation((_err, fallback) => fallback || "Request failed");
    apiClient.get.mockImplementation((url) => {
        if (url === "/moderation/reports") {
            return Promise.resolve({
                data: {
                    reports: [
                        {
                            _id: "rep-1",
                            targetType: "post",
                            targetId: "post-1",
                            reason: "inappropriate",
                            details: "Off-topic spam",
                            status: "open",
                        },
                    ],
                },
            });
        }
        if (url === "/moderation/takedowns") {
            return Promise.resolve({
                data: {
                    takedowns: [
                        {
                            _id: "td-1",
                            postId: "post-2",
                            claimantName: "Alice",
                            claimantEmail: "alice@example.com",
                            workDescription: "Original photo belongs to Alice",
                            status: "pending",
                        },
                    ],
                },
            });
        }
        if (url === "/moderation/audit-logs") {
            return Promise.resolve({
                data: {
                    logs: [
                        {
                            _id: "log-1",
                            action: "takedown:approved",
                            targetType: "takedown",
                            targetId: "td-1",
                            actorId: "admin-1",
                            reason: "Verified proof",
                        },
                    ],
                },
            });
        }
        return Promise.reject(new Error(`Unexpected GET ${url}`));
    });
    apiClient.patch.mockResolvedValue({ data: {} });
});

test("renders reports queue, reviews a report, and approves a DMCA takedown", async () => {
    render(
        <MemoryRouter>
            <ModerationDashboard />
        </MemoryRouter>
    );

    expect(await screen.findByText(/off-topic spam/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /hide post/i }));
    await waitFor(() =>
        expect(apiClient.patch).toHaveBeenCalledWith("/moderation/reports/rep-1", { action: "hide_post" })
    );

    fireEvent.click(screen.getByRole("tab", { name: /dmca takedowns/i }));
    expect(await screen.findByText(/original photo belongs to alice/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /approve & delist/i }));
    await waitFor(() =>
        expect(apiClient.patch).toHaveBeenCalledWith("/moderation/takedowns/td-1", { decision: "approve" })
    );

    fireEvent.click(screen.getByRole("tab", { name: /audit log/i }));
    expect(await screen.findByText(/takedown:approved/i)).toBeInTheDocument();
});
