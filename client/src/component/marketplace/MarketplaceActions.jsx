import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiClient, { getApiError, hasAuthToken } from "../../api/client";
import style from "./marketplace.module.css";

export function MarketplaceActions({ post, initialPurchased = false }) {
    const [purchased, setPurchased] = useState(Boolean(initialPurchased));
    const [message, setMessage] = useState("");
    const [isWorking, setIsWorking] = useState(false);
    const [currentUserId, setCurrentUserId] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        setCurrentUserId(localStorage.getItem("userID") || "");
    }, []);

    if (!post?.isForSale) {
        return null;
    }

    const postOwnerId = post.ownerId || post.userID || post.owner?._id || "";
    const isOwner = currentUserId === postOwnerId;
    const canDownload = isOwner || purchased;

    async function buyOriginal() {
        if (isWorking) {
            return;
        }

        if (!hasAuthToken()) {
            navigate(`/Login?redirect=${encodeURIComponent(`/posts/${post._id}#marketplace`)}`);
            return;
        }

        try {
            setIsWorking(true);
            setMessage("");
            await apiClient.post("/marketplace/purchases/manual", { postId: post._id });
            setPurchased(true);
            setMessage("Purchase completed.");
        } catch (error) {
            setMessage(getApiError(error, "Purchase failed"));
        } finally {
            setIsWorking(false);
        }
    }

    async function downloadOriginal() {
        if (isWorking) {
            return;
        }

        if (!hasAuthToken()) {
            navigate(`/Login?redirect=${encodeURIComponent(`/posts/${post._id}#marketplace`)}`);
            return;
        }

        try {
            setIsWorking(true);
            setMessage("");
            const response = await apiClient.get(`/marketplace/download/${post._id}`, {
                responseType: "blob",
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", post.articleImage || "original-photo");
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            setMessage(getApiError(error, "Download failed"));
        } finally {
            setIsWorking(false);
        }
    }

    return (
        <div className={style.marketplace}>
            <p className={style.price}>
                Original: {post.price || 0} {post.currency || "MAD"} / {post.licenseType || "personal"}
            </p>

            <div className={style.actions}>
                {!canDownload ? (
                    <button type="button" className={style.primaryButton} onClick={buyOriginal} disabled={isWorking}>
                        Buy original
                    </button>
                ) : null}

                {canDownload ? (
                    <button type="button" className={style.secondaryButton} onClick={downloadOriginal} disabled={isWorking}>
                        Download original
                    </button>
                ) : null}
            </div>

            {message ? <p className={style.message}>{message}</p> : null}
        </div>
    );
}
