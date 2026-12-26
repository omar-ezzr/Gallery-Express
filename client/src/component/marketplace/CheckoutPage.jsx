import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import apiClient, { getApiError, hasAuthToken } from "../../api/client";
import { Nav } from "../nav/nav";
import style from "./checkout.module.css";

function buildPreviewSrc(previewImage) {
    if (!previewImage) {
        return "";
    }
    if (/^https?:\/\//i.test(previewImage) || previewImage.startsWith("/")) {
        return previewImage;
    }
    return `/explore/${previewImage}`;
}

function formatMadPrice(amountCentimes, currency = "MAD") {
    const major = Number(amountCentimes || 0) / 100;
    const formatted = Number.isInteger(major) ? String(major) : major.toFixed(2);
    return `${formatted} ${currency}`;
}

export function CheckoutPage() {
    const { orderId } = useParams();
    const [searchParams] = useSearchParams();
    const navigate = useNavigate();
    const redirectStatus = (searchParams.get("status") || "").toLowerCase();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [paymentError, setPaymentError] = useState("");
    const [isPaying, setIsPaying] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);
    const [cancelledByUser, setCancelledByUser] = useState(redirectStatus === "cancelled");

    const [cardholder, setCardholder] = useState("SanpGallery Buyer");
    const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
    const [expiry, setExpiry] = useState("12/28");
    const [cvc, setCvc] = useState("123");

    useEffect(() => {
        if (!hasAuthToken()) {
            navigate(`/Login?redirect=${encodeURIComponent(`/checkout/${orderId}`)}`, { replace: true });
            return undefined;
        }

        let ignore = false;

        async function loadOrder() {
            try {
                setLoading(true);
                setLoadError("");
                const response = await apiClient.get(`/marketplace/orders/${orderId}`);
                let nextOrder = response.data;

                if (!nextOrder?.post && nextOrder?.postId) {
                    try {
                        const postResponse = await apiClient.get(`/posts/${nextOrder.postId}`);
                        nextOrder = {
                            ...nextOrder,
                            post: {
                                id: postResponse.data._id,
                                title: postResponse.data.title || postResponse.data.city || postResponse.data.name,
                                city: postResponse.data.city || postResponse.data.name || "",
                                previewImagePath: postResponse.data.previewImagePath || postResponse.data.articleImage || "",
                            },
                        };
                    } catch (_postError) {
                        // Keep order details even if post preview metadata fails
                    }
                }

                if (!ignore) {
                    setOrder(nextOrder);
                }
            } catch (error) {
                if (!ignore) {
                    setLoadError(getApiError(error, "Unable to load checkout order."));
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }

        loadOrder();

        return () => {
            ignore = true;
        };
    }, [orderId, navigate]);

    async function handlePayNow(event) {
        event.preventDefault();
        if (isPaying || !order) {
            return;
        }

        if (!cardholder.trim() || cardNumber.replace(/\s+/g, "").length < 12 || !expiry.trim() || cvc.trim().length < 3) {
            setPaymentError("Please complete all test card fields before paying.");
            return;
        }

        try {
            setIsPaying(true);
            setPaymentError("");
            setCancelledByUser(false);
            const response = await apiClient.post(`/marketplace/checkout/${order.orderId}/pay`);
            setOrder((current) => ({
                ...current,
                ...response.data,
                status: response.data?.status || "PAID",
            }));
        } catch (error) {
            setPaymentError(getApiError(error, "Payment could not be completed. Please try again."));
        } finally {
            setIsPaying(false);
        }
    }

    async function handleDownloadOriginal() {
        if (isDownloading || !order?.postId) {
            return;
        }

        try {
            setIsDownloading(true);
            setPaymentError("");
            const response = await apiClient.get(`/marketplace/download/${order.postId}`, {
                responseType: "blob",
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.download = `${(order.post?.title || "sanpgallery-original").toLowerCase().replace(/[^a-z0-9._-]+/g, "-")}-original.jpg`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (error) {
            setPaymentError(getApiError(error, "Original download failed."));
        } finally {
            setIsDownloading(false);
        }
    }

    const previewSrc = buildPreviewSrc(order?.post?.previewImagePath);
    const priceText = order ? formatMadPrice(order.amountCentimes, order.currency) : "";
    const status = String(order?.status || "").toUpperCase();
    const isPaid = status === "PAID";
    const isCancelled = cancelledByUser || status === "CANCELLED";
    const isFailed = status === "FAILED";

    return (
        <div className={style.page}>
            <div className={style.nav}>
                <Nav />
            </div>

            <main className={style.container}>
                <Link className={style.backLink} to={order?.postId ? `/posts/${order.postId}` : "/explore"}>
                    <i className="bx bx-arrow-back" aria-hidden="true"></i>
                    <span>{order?.postId ? "Back to photo" : "Back to Explore"}</span>
                </Link>

                {loading ? (
                    <div className={style.stateCard} role="status">
                        Loading checkout details...
                    </div>
                ) : null}

                {!loading && loadError ? (
                    <div className={style.stateCard} role="alert">
                        <h1 className={style.title}>Checkout unavailable</h1>
                        <p className={style.subtitle}>{loadError}</p>
                        <div className={style.actions}>
                            <Link className={style.secondaryButton} to="/explore">
                                Return to Explore
                            </Link>
                        </div>
                    </div>
                ) : null}

                {!loading && !loadError && order ? (
                    <div className={style.grid}>
                        <section className={style.summaryCard} aria-label="Order summary">
                            {previewSrc ? (
                                <img
                                    className={style.previewImage}
                                    src={previewSrc}
                                    alt={order.post?.title || "Photo preview"}
                                />
                            ) : null}
                            <p className={style.eyebrow}>Order summary</p>
                            <h1 className={style.title}>{order.post?.title || "Original Photo Licence"}</h1>
                            {order.post?.city ? <p className={style.subtitle}>{order.post.city}</p> : null}

                            <div className={style.priceRow}>
                                <span className={style.priceLabel}>Total</span>
                                <span className={style.priceValue}>{priceText}</span>
                            </div>

                            <p className={style.orderMeta}>Order #{order.orderId}</p>
                        </section>

                        <section className={style.paymentCard} aria-label="Payment details">
                            <p className={style.eyebrow}>Secure checkout</p>
                            <h2 className={style.title}>
                                {isPaid ? "Payment confirmed" : isCancelled ? "Checkout cancelled" : "Complete payment"}
                            </h2>

                            {isPaid ? (
                                <>
                                    <div className={style.successBanner} role="status">
                                        <p className={style.successTitle}>Payment successful</p>
                                        <p className={style.successText}>
                                            Your licence is active and the unwatermarked full-resolution original is ready to download.
                                        </p>
                                    </div>

                                    {paymentError ? <p className={style.errorBanner} role="alert">{paymentError}</p> : null}

                                    <div className={style.actions}>
                                        <button
                                            type="button"
                                            className={style.primaryButton}
                                            onClick={handleDownloadOriginal}
                                            disabled={isDownloading}
                                        >
                                            {isDownloading ? "Downloading..." : "Download original"}
                                        </button>
                                        <Link className={style.secondaryButton} to={`/posts/${order.postId}`}>
                                            Return to post
                                        </Link>
                                    </div>
                                </>
                            ) : isCancelled ? (
                                <>
                                    <p className={style.subtitle}>
                                        Your payment was cancelled. No licence has been issued yet.
                                    </p>
                                    <div className={style.actions}>
                                        {status === "PENDING" ? (
                                            <button
                                                type="button"
                                                className={style.primaryButton}
                                                onClick={() => setCancelledByUser(false)}
                                            >
                                                Resume payment
                                            </button>
                                        ) : null}
                                        <Link className={style.secondaryButton} to={`/posts/${order.postId}`}>
                                            Back to post
                                        </Link>
                                    </div>
                                </>
                            ) : isFailed ? (
                                <>
                                    <p className={style.errorBanner} role="alert">
                                        This order failed to process. Please start a new checkout from the photo page.
                                    </p>
                                    <div className={style.actions}>
                                        <Link className={style.secondaryButton} to={`/posts/${order.postId}`}>
                                            Back to post
                                        </Link>
                                    </div>
                                </>
                            ) : (
                                <form className={style.form} onSubmit={handlePayNow} noValidate>
                                    <p className={style.mockNotice}>
                                        Test payment mode: use the prefilled mock card details to unlock the full-resolution original.
                                    </p>

                                    <div className={style.field}>
                                        <label htmlFor="checkout-cardholder" className={style.label}>Cardholder name</label>
                                        <input
                                            id="checkout-cardholder"
                                            type="text"
                                            className={style.input}
                                            value={cardholder}
                                            onChange={(e) => setCardholder(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className={style.field}>
                                        <label htmlFor="checkout-card-number" className={style.label}>Card number</label>
                                        <input
                                            id="checkout-card-number"
                                            type="text"
                                            inputMode="numeric"
                                            className={style.input}
                                            value={cardNumber}
                                            onChange={(e) => setCardNumber(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className={style.row}>
                                        <div className={style.field}>
                                            <label htmlFor="checkout-expiry" className={style.label}>Expiry</label>
                                            <input
                                                id="checkout-expiry"
                                                type="text"
                                                className={style.input}
                                                value={expiry}
                                                onChange={(e) => setExpiry(e.target.value)}
                                                required
                                            />
                                        </div>
                                        <div className={style.field}>
                                            <label htmlFor="checkout-cvc" className={style.label}>CVC</label>
                                            <input
                                                id="checkout-cvc"
                                                type="text"
                                                inputMode="numeric"
                                                className={style.input}
                                                value={cvc}
                                                onChange={(e) => setCvc(e.target.value)}
                                                required
                                            />
                                        </div>
                                    </div>

                                    {paymentError ? <p className={style.errorBanner} role="alert">{paymentError}</p> : null}

                                    <p className={style.orderMeta}>
                                        By paying, you agree to the <Link to="/terms">Terms of Service</Link>, <Link to="/privacy">Privacy Policy</Link>, and <Link to="/licence">Photo Licence Terms</Link>.
                                    </p>

                                    <div className={style.actions}>
                                        <button type="submit" className={style.primaryButton} disabled={isPaying}>
                                            {isPaying ? "Processing payment..." : `Pay Now (${priceText})`}
                                        </button>
                                        <button
                                            type="button"
                                            className={style.secondaryButton}
                                            onClick={() => setCancelledByUser(true)}
                                            disabled={isPaying}
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                </form>
                            )}
                        </section>
                    </div>
                ) : null}
            </main>
        </div>
    );
}
