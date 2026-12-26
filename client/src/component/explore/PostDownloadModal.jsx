import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiClient, { getApiError, hasAuthToken } from "../../api/client";
import style from "./post-download-modal.module.css";

function getPreviewImage(post) {
    return post?.previewImagePath || post?.articleImage || "";
}

function buildPreviewSrc(previewImage) {
    if (!previewImage) {
        return "";
    }

    if (/^https?:\/\//i.test(previewImage) || previewImage.startsWith("/")) {
        return previewImage;
    }

    return `/explore/${previewImage}`;
}

function safeFilename(post, suffix = "preview") {
    const title = post?.title || post?.city || post?.name || "sanpgallery-photo";
    const extension = (getPreviewImage(post).match(/\.[a-z0-9]+$/i)?.[0] || ".jpg").toLowerCase();
    return `${title}-${suffix}${extension}`
        .toLowerCase()
        .replace(/[^a-z0-9._-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 100);
}

export function PostDownloadModal({ open, post, onClose }) {
    const [errorMessage, setErrorMessage] = useState("");
    const [isWorking, setIsWorking] = useState(false);
    const dialogRef = useRef(null);
    const navigate = useNavigate();
    const currentUserId = typeof window !== "undefined" ? localStorage.getItem("userID") || "" : "";
    const postOwnerId = post?.ownerId || post?.userID || post?.owner?._id || "";
    const isOwner = Boolean(currentUserId && currentUserId === postOwnerId);
    const hasLicenceGrant = Boolean(post?.hasLicenceGrant || post?.viewerHasPurchased);
    const canDownloadOriginal = isOwner || hasLicenceGrant;
    const priceLabel = `${post?.price || 0} ${post?.currency || "MAD"}`;

    useEffect(() => {
        if (!open) {
            return undefined;
        }

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        window.setTimeout(() => dialogRef.current?.focus(), 0);

        function handleKeyDown(event) {
            if (event.key === "Escape") {
                onClose();
            }
        }

        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open, onClose]);

    useEffect(() => {
        if (open) {
            setErrorMessage("");
        }
    }, [open, post?._id]);

    if (!open || !post) {
        return null;
    }

    function handleBackdropClick(event) {
        if (event.target === event.currentTarget) {
            onClose();
        }
    }

    async function downloadPreview() {
        if (isWorking) {
            return;
        }

        const previewSrc = buildPreviewSrc(getPreviewImage(post));

        if (!previewSrc) {
            setErrorMessage("Preview image is unavailable.");
            return;
        }

        try {
            setIsWorking(true);
            setErrorMessage("");
            const response = await fetch(previewSrc);

            if (!response.ok) {
                throw new Error("Preview download failed");
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = safeFilename(post, "preview");
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            onClose();
        } catch (error) {
            setErrorMessage("The preview could not be downloaded. Try opening the post and downloading again.");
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
            setErrorMessage("");
            const response = await apiClient.get(`/marketplace/download/${post._id}`, {
                responseType: "blob",
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.download = safeFilename(post, "original");
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            onClose();
        } catch (error) {
            setErrorMessage(getApiError(error, "Original download failed"));
        } finally {
            setIsWorking(false);
        }
    }

    async function startOriginalCheckout() {
        if (isWorking) {
            return;
        }

        if (!hasAuthToken()) {
            navigate(`/Login?redirect=${encodeURIComponent(`/posts/${post._id}`)}`);
            return;
        }

        try {
            setIsWorking(true);
            setErrorMessage("");
            const response = await apiClient.post("/marketplace/checkout", {
                postId: post._id,
            });
            const checkoutUrl = response?.data?.checkoutUrl || `/checkout/${response?.data?.orderId}`;
            onClose();
            navigate(checkoutUrl);
        } catch (error) {
            setErrorMessage(getApiError(error, "Unable to start checkout. Please try again."));
        } finally {
            setIsWorking(false);
        }
    }

    return (
        <div className={style.backdrop} role="presentation" onMouseDown={handleBackdropClick}>
            <section
                className={style.dialog}
                role="dialog"
                aria-modal="true"
                aria-labelledby={`download-title-${post._id}`}
                tabIndex={-1}
                ref={dialogRef}
                onMouseDown={(event) => event.stopPropagation()}
            >
                <div className={style.header}>
                    <h2 id={`download-title-${post._id}`} className={style.title}>Choose download quality</h2>
                    <button type="button" className={style.closeButton} aria-label="Close download options" onClick={onClose}>
                        <i className="bx bx-x" aria-hidden="true"></i>
                    </button>
                </div>

                {canDownloadOriginal ? (
                    <p className={style.message}>
                        You have access to the full-resolution original. Download the watermarked preview or the unlocked original file below.
                    </p>
                ) : post.isForSale ? (
                    <p className={style.message}>
                        Download the watermarked preview for free now, or purchase the unwatermarked full-resolution original for {priceLabel}.
                    </p>
                ) : (
                    <p className={style.message}>
                        You can download the public watermarked preview now. The original is not currently available for purchase.
                    </p>
                )}

                {errorMessage ? <p className={style.error} role="alert">{errorMessage}</p> : null}

                <div className={style.actions}>
                    <button type="button" className={style.secondaryButton} onClick={onClose}>
                        Cancel
                    </button>
                    <button type="button" className={style.secondaryButton} onClick={downloadPreview} disabled={isWorking}>
                        Download preview
                    </button>
                    {canDownloadOriginal ? (
                        <button type="button" className={style.primaryButton} onClick={downloadOriginal} disabled={isWorking}>
                            Download original
                        </button>
                    ) : post.isForSale ? (
                        <button type="button" className={style.primaryButton} onClick={startOriginalCheckout} disabled={isWorking}>
                            {isWorking ? "Redirecting..." : `Buy original (${priceLabel})`}
                        </button>
                    ) : null}
                </div>
            </section>
        </div>
    );
}
