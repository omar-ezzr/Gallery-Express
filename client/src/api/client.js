import axios from "axios";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:3001";

function getTokenFromCookie() {
    if (typeof document === "undefined") {
        return null;
    }

    const tokenCookie = document.cookie
        .split("; ")
        .find((item) => item.startsWith("token="));

    if (!tokenCookie) {
        return null;
    }

    return decodeURIComponent(tokenCookie.split("=")[1]);
}

export function hasAuthToken() {
    return Boolean(getTokenFromCookie());
}

const apiClient = axios.create({
    baseURL: API_BASE_URL,
});

apiClient.interceptors.request.use((config) => {
    const token = getTokenFromCookie();

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

export function getApiError(error, fallbackMessage = "Something went wrong") {
    return error?.response?.data?.error?.message
        || error?.response?.data?.message
        || fallbackMessage;
}

export async function toggleHeart(postId) {
    const response = await apiClient.put(`/reactions/${postId}/heart`);
    return response.data;
}

export default apiClient;
