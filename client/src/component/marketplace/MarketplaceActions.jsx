import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiClient, { getApiError, hasAuthToken } from "../../api/client";
import style from "./marketplace.module.css";

export function MarketplaceActions({ post, initialPurchased = false }) {
    const [purchased, setPurchased] = useState(Boolean(initialPurchased || post?.viewerHasPurchased || post?.hasLicenceGrant));
    const [message, setMessage] = useState("");
    const [isWorking, setIsWorking] = useState(false);
    const [currentUserId, setCurrentUserId] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        setCurrentUserId(localStorage.getItem("userID") || "");
    }, []);

    useEffect(() => {
        setPurchased(Boolean(initialPurchased || post?.viewerHasPurchased || post?.hasLicenceGrant));
    }, [initialPurchased, post?.viewerHasPurchased, post?.hasLicenceGrant]);

    if (!post?.isForSale) {
        return null;
    }

    const postOwnerId = post.ownerId || post.userID || post.owner?._id || "";
    const isOwner = Boolean(currentUserId && currentUserId === postOwnerId);
    const canDownload = isOwner || purchased;
    const priceLabel = `${post.price || 0} ${post.currency || "MAD"}`;

    async function buyOriginal() {
        if (isWorking) {
            return;
        }

        if (!hasAuthToken()) {
            navigate(`/Login?redirect=${encodeURIComponent(`/posts/${post._id}`)}`);
            return;
        }

        try {
            setIsWorking(true);
            setMessage("");
            const response = await apiClient.post("/marketplace/checkout", { postId: post._id });
            const checkoutUrl = response?.data?.checkoutUrl || `/checkout/${response?.data?.orderId}`;
            navigate(checkoutUrl);
        } catch (error) {
            setMessage(getApiError(error, "Unable to start checkout"));
        } finally {
            setIsWorking(false);
        }
    }

    async function downloadOriginal() {
        if (isWorking) {
            return;
        }

        if (!hasAuthToken()) {
            navigate(`/Login?redirect=${encodeURIComponent(`/posts/${post._id}`)}`);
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
                Original: {priceLabel} / {post.licenseType || "personal"}
            </p>

            <div className={style.actions}>
                {!canDownload ? (
                    <button type="button" className={style.primaryButton} onClick={buyOriginal} disabled={isWorking}>
                        {isWorking ? "Starting checkout..." : `Buy original (${priceLabel})`}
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
