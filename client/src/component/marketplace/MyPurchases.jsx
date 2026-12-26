import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { Nav } from "../nav/nav";
import { MarketplaceActions } from "./MarketplaceActions";
import style from "./marketplace.module.css";

export function MyPurchases() {
    const [purchases, setPurchases] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        let ignore = false;

        async function fetchPurchases() {
            try {
                setLoading(true);
                setErrorMessage("");
                const response = await apiClient.get("/marketplace/purchases/mine");
                if (!ignore) {
                    setPurchases(Array.isArray(response.data) ? response.data : []);
                }
            } catch (error) {
                if (!ignore) {
                    setErrorMessage(getApiError(error, "Failed to load purchases"));
                }
                if (error?.response?.status === 401) {
                    navigate("/Login");
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }

        fetchPurchases();

        return () => {
            ignore = true;
        };
    }, [navigate]);

    return (
        <div className={style.page}>
            <div className={style.nav}>
                <Nav />
            </div>
            <div className={style.container}>
                <div className={style.header}>
                    <h1 className={style.title}>My Purchases</h1>
                    <Link className={style.backLink} to="/explore">Back to Explore</Link>
                </div>

                {loading ? <div className={style.stateCard}>Loading purchases...</div> : null}
                {!loading && errorMessage ? <div className={style.stateCard}>{errorMessage}</div> : null}
                {!loading && !errorMessage && !purchases.length ? (
                    <div className={style.stateCard}>No purchases yet.</div>
                ) : null}

                <div className={style.list}>
                    {purchases.map((purchase) => (
                        <article key={purchase._id} className={style.listCard}>
                            {purchase.post?.articleImage ? (
                                <img className={style.thumb} src={`/explore/${purchase.post.articleImage}`} alt={purchase.post.description || ""} />
                            ) : null}
                            <div className={style.listContent}>
                                <h2 className={style.listTitle}>{purchase.post?.name || "Deleted post"}</h2>
                                <p className={style.listMeta}>
                                    {purchase.amount} {purchase.currency} / {purchase.licenseType} (<Link to="/licence">Licence terms</Link>)
                                </p>
                                {purchase.licenceTerms ? (
                                    <p className={style.listMeta}>{purchase.licenceTerms}</p>
                                ) : null}
                                {purchase.post && purchase.status !== "refunded" ? (
                                    <MarketplaceActions post={{ ...purchase.post, isForSale: true }} initialPurchased />
                                ) : null}
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </div>
    );
}
