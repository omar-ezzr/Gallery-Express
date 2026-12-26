import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { Nav } from "../nav/nav";
import style from "./marketplace.module.css";

export function MySales() {
    const [sales, setSales] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        let ignore = false;

        async function fetchSales() {
            try {
                setLoading(true);
                setErrorMessage("");
                const response = await apiClient.get("/marketplace/sales/mine");
                if (!ignore) {
                    setSales(Array.isArray(response.data) ? response.data : []);
                }
            } catch (error) {
                if (!ignore) {
                    setErrorMessage(getApiError(error, "Failed to load sales"));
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

        fetchSales();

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
                    <h1 className={style.title}>My Sales</h1>
                    <Link className={style.backLink} to="/explore">Back to Explore</Link>
                </div>

                {loading ? <div className={style.stateCard}>Loading sales...</div> : null}
                {!loading && errorMessage ? <div className={style.stateCard}>{errorMessage}</div> : null}
                {!loading && !errorMessage && !sales.length ? (
                    <div className={style.stateCard}>No sales yet.</div>
                ) : null}

                <div className={style.list}>
                    {sales.map((sale) => (
                        <article key={sale._id} className={style.listCard}>
                            {sale.post?.articleImage ? (
                                <img className={style.thumb} src={`/explore/${sale.post.articleImage}`} alt={sale.post.description || ""} />
                            ) : null}
                            <div className={style.listContent}>
                                <h2 className={style.listTitle}>{sale.post?.name || "Deleted post"}</h2>
                                <p className={style.listMeta}>
                                    Gross: {sale.amount} {sale.currency} / {sale.licenseType}
                                </p>
                                <p className={style.listMeta}>
                                    Platform fee: {sale.platformCommission ?? 0} {sale.currency} | Net payout: <strong>{sale.sellerNet ?? sale.amount} {sale.currency}</strong>
                                </p>
                                <p className={style.listMeta}>
                                    Order status: {sale.status} | Payout status: {sale.payoutStatus || "pending"}
                                </p>
                            </div>
                        </article>
                    ))}
                </div>
            </div>
        </div>
    );
}
