import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CookiesProvider } from "react-cookie";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import apiClient, { getApiError, hasAuthToken } from "../api/client";
import Create from "./create";

jest.mock("../api/client", () => ({
    __esModule: true,
    default: {
        get: jest.fn(),
        post: jest.fn(),
    },
    getApiError: jest.fn((_err, fallback) => fallback || "Request failed"),
    hasAuthToken: jest.fn(),
}));

beforeEach(() => {
    jest.clearAllMocks();
    hasAuthToken.mockReturnValue(true);
    apiClient.get.mockResolvedValue({ data: { user: { username: "omar", displayName: "Omar" } } });
    apiClient.post.mockResolvedValue({ data: { _id: "post-new" } });
    window.URL.createObjectURL = jest.fn(() => "blob:preview-url");
    window.URL.revokeObjectURL = jest.fn();
});

function renderCreate() {
    return render(
        <CookiesProvider>
            <MemoryRouter initialEntries={["/create"]}>
                <Routes>
                    <Route path="/create" element={<Create />} />
                    <Route path="/ExploreContry" element={<div>Explore Feed</div>} />
                    <Route path="/Login" element={<div>Login Page</div>} />
                </Routes>
            </MemoryRouter>
        </CookiesProvider>
    );
}

test("renders redesigned create form with Essaouira city and Desert & Dunes category", () => {
    renderCreate();

    expect(screen.getByRole("heading", { name: /share a photograph/i })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Essaouira" })).toHaveValue("Essaouira");
    expect(screen.getByRole("option", { name: "Desert & Dunes" })).toHaveValue("Desert & Dunes");
});

test("shows inline validation feedback for missing fields and oversized/invalid files", () => {
    renderCreate();

    fireEvent.click(screen.getByRole("button", { name: /publish photo/i }));

    expect(screen.getByText(/title is required\./i)).toBeInTheDocument();
    expect(screen.getByText(/please select a moroccan city\./i)).toBeInTheDocument();
    expect(screen.getByText(/please select a category\./i)).toBeInTheDocument();
    expect(screen.getByText(/description is required\./i)).toBeInTheDocument();
    expect(screen.getByText(/please select an image to upload\./i)).toBeInTheDocument();
    expect(apiClient.post).not.toHaveBeenCalled();

    const fileInput = document.getElementById("articleImage");
    const badFile = new File(["hello"], "notes.txt", { type: "text/plain" });
    fireEvent.change(fileInput, { target: { files: [badFile] } });
    expect(screen.getByText(/please upload a jpg, png, webp, or gif image\./i)).toBeInTheDocument();

    const oversizedFile = new File(["x"], "huge.jpg", { type: "image/jpeg" });
    Object.defineProperty(oversizedFile, "size", { value: 6 * 1024 * 1024 });
    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });
    expect(screen.getByText(/image size must be 5 mb or less\./i)).toBeInTheDocument();
});

test("previews selected image and submits multipart/form-data to POST /createPost", async () => {
    renderCreate();

    const fileInput = document.getElementById("articleImage");
    const validFile = new File(["image-bytes"], "essaouira-sunset.jpg", { type: "image/jpeg" });
    fireEvent.change(fileInput, { target: { files: [validFile] } });

    expect(await screen.findByText("essaouira-sunset.jpg")).toBeInTheDocument();
    expect(screen.getByRole("img", { name: /essaouira-sunset\.jpg/i })).toHaveAttribute("src", "blob:preview-url");

    fireEvent.change(screen.getByLabelText(/^title$/i), { target: { value: "Golden dunes near Essaouira" } });
    fireEvent.change(screen.getByLabelText(/^city$/i), { target: { value: "Essaouira" } });
    fireEvent.change(screen.getByLabelText(/^category$/i), { target: { value: "Desert & Dunes" } });
    fireEvent.change(screen.getByLabelText(/^tags$/i), { target: { value: "sunset, coast, dunes" } });
    fireEvent.change(screen.getByLabelText(/^description$/i), { target: { value: "Warm Atlantic light over coastal dunes." } });

    fireEvent.click(screen.getByRole("button", { name: /publish photo/i }));

    await waitFor(() => expect(apiClient.post).toHaveBeenCalledTimes(1));

    const [endpoint, payload] = apiClient.post.mock.calls[0];
    expect(endpoint).toBe("/createPost");
    expect(payload).toBeInstanceOf(FormData);
    expect(payload.get("articleImage")).toBe(validFile);
    expect(payload.get("title")).toBe("Golden dunes near Essaouira");
    expect(payload.get("city")).toBe("Essaouira");
    expect(payload.get("category")).toBe("Desert & Dunes");
    expect(payload.get("description")).toBe("Warm Atlantic light over coastal dunes.");
    expect(payload.get("tags")).toBe("sunset, coast, dunes");
    expect(payload.get("isForSale")).toBe("false");
    expect(payload.get("currency")).toBe("MAD");

    expect(await screen.findByText("Explore Feed")).toBeInTheDocument();
});

test("displays API error message if upload fails", async () => {
    getApiError.mockReturnValue("Image size must be 5MB or less");
    apiClient.post.mockRejectedValueOnce(new Error("Upload failed"));

    renderCreate();

    const fileInput = document.getElementById("articleImage");
    const validFile = new File(["image-bytes"], "photo.jpg", { type: "image/jpeg" });
    fireEvent.change(fileInput, { target: { files: [validFile] } });

    fireEvent.change(screen.getByLabelText(/^title$/i), { target: { value: "Dunes" } });
    fireEvent.change(screen.getByLabelText(/^city$/i), { target: { value: "Essaouira" } });
    fireEvent.change(screen.getByLabelText(/^category$/i), { target: { value: "Desert & Dunes" } });
    fireEvent.change(screen.getByLabelText(/^description$/i), { target: { value: "Test" } });

    fireEvent.click(screen.getByRole("button", { name: /publish photo/i }));

    expect(await screen.findByText("Image size must be 5MB or less")).toBeInTheDocument();
});
