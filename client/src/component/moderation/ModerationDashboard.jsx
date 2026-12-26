import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { Nav } from "../nav/nav";
import style from "./moderation.module.css";

export function ModerationDashboard() {
    const [activeTab, setActiveTab] = useState("reports");
    const [reports, setReports] = useState([]);
    const [takedowns, setTakedowns] = useState([]);
    const [auditLogs, setAuditLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [statusMessage, setStatusMessage] = useState("");
    const [busyId, setBusyId] = useState("");

    const loadQueue = useCallback(async () => {
        try {
            setLoading(true);
            setErrorMessage("");
            const [reportsRes, logsRes] = await Promise.all([
                apiClient.get("/moderation/reports"),
                apiClient.get("/moderation/audit-logs"),
            ]);
            setReports(reportsRes.data?.reports || []);
            setAuditLogs(logsRes.data?.logs || []);

            try {
                const takedownsRes = await apiClient.get("/moderation/takedowns");
                setTakedowns(takedownsRes.data?.takedowns || []);
            } catch (_takedownErr) {
                setTakedowns([]);
            }
        } catch (error) {
            setErrorMessage(getApiError(error, "Unable to load moderation queue. Moderator or admin access is required."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadQueue();
    }, [loadQueue]);

    async function handleReviewReport(reportId, action) {
        try {
            setBusyId(reportId);
            setErrorMessage("");
            setStatusMessage("");
            await apiClient.patch(`/moderation/reports/${reportId}`, { action });
            setStatusMessage(`Report updated (${action}).`);
            await loadQueue();
        } catch (error) {
            setErrorMessage(getApiError(error, "Failed to update report."));
        } finally {
            setBusyId("");
        }
    }

    async function handleReviewTakedown(takedownId, decision) {
        try {
            setBusyId(takedownId);
            setErrorMessage("");
            setStatusMessage("");
            await apiClient.patch(`/moderation/takedowns/${takedownId}`, { decision });
            setStatusMessage(`Takedown request ${decision === "approve" ? "approved and post delisted" : "rejected"}.`);
            await loadQueue();
        } catch (error) {
            setErrorMessage(getApiError(error, "Failed to review takedown request."));
        } finally {
            setBusyId("");
        }
    }

    return (
        <div className={style.page}>
            <div className={style.nav}>
                <Nav />
            </div>

            <main className={style.container}>
                <div className={style.header}>
                    <h1 className={style.title}>Moderation Queue</h1>
                    <Link className={style.secondaryButton} to="/explore">Back to Explore</Link>
                </div>

                <div className={style.tabs} role="tablist" aria-label="Moderation sections">
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "reports"}
                        className={activeTab === "reports" ? style.tabActive : style.tab}
                        onClick={() => setActiveTab("reports")}
                    >
                        Reports ({reports.length})
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "takedowns"}
                        className={activeTab === "takedowns" ? style.tabActive : style.tab}
                        onClick={() => setActiveTab("takedowns")}
                    >
                        DMCA Takedowns ({takedowns.length})
                    </button>
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === "audit"}
                        className={activeTab === "audit" ? style.tabActive : style.tab}
                        onClick={() => setActiveTab("audit")}
                    >
                        Audit Log ({auditLogs.length})
                    </button>
                </div>

                {errorMessage ? <div className={style.errorBanner} role="alert">{errorMessage}</div> : null}
                {statusMessage ? <div className={style.statusBanner} role="status">{statusMessage}</div> : null}

                {loading ? <div className={style.stateCard}>Loading moderation queue...</div> : null}

                {!loading && activeTab === "reports" ? (
                    <div className={style.list}>
                        {reports.length === 0 ? (
                            <div className={style.stateCard}>No reports in queue.</div>
                        ) : (
                            reports.map((report) => (
                                <article key={report._id} className={style.card}>
                                    <div className={style.cardHeader}>
                                        <strong>{report.targetType.toUpperCase()} — {report.reason}</strong>
                                        <span className={style.badge}>{report.status}</span>
                                    </div>
                                    <p className={style.meta}>Target ID: {report.targetId}</p>
                                    {report.details ? <p className={style.meta}>{report.details}</p> : null}

                                    <div className={style.actions}>
                                        {report.targetType === "post" ? (
                                            <>
                                                <button
                                                    type="button"
                                                    className={style.dangerButton}
                                                    disabled={busyId === report._id}
                                                    onClick={() => handleReviewReport(report._id, "hide_post")}
                                                >
                                                    Hide post
                                                </button>
                                                <button
                                                    type="button"
                                                    className={style.secondaryButton}
                                                    disabled={busyId === report._id}
                                                    onClick={() => handleReviewReport(report._id, "restore_post")}
                                                >
                                                    Restore post
                                                </button>
                                            </>
                                        ) : null}
                                        <button
                                            type="button"
                                            className={style.dangerButton}
                                            disabled={busyId === report._id}
                                            onClick={() => handleReviewReport(report._id, "suspend_user")}
                                        >
                                            Suspend account
                                        </button>
                                        <button
                                            type="button"
                                            className={style.secondaryButton}
                                            disabled={busyId === report._id}
                                            onClick={() => handleReviewReport(report._id, "dismiss")}
                                        >
                                            Dismiss
                                        </button>
                                    </div>
                                </article>
                            ))
                        )}
                    </div>
                ) : null}

                {!loading && activeTab === "takedowns" ? (
                    <div className={style.list}>
                        {takedowns.length === 0 ? (
                            <div className={style.stateCard}>No copyright takedown requests.</div>
                        ) : (
                            takedowns.map((item) => (
                                <article key={item._id} className={style.card}>
                                    <div className={style.cardHeader}>
                                        <strong>{item.claimantName} ({item.claimantEmail})</strong>
                                        <span className={style.badge}>{item.status}</span>
                                    </div>
                                    <p className={style.meta}>Post ID: {item.postId}</p>
                                    <p className={style.meta}>{item.workDescription}</p>

                                    {item.status === "pending" ? (
                                        <div className={style.actions}>
                                            <button
                                                type="button"
                                                className={style.dangerButton}
                                                disabled={busyId === item._id}
                                                onClick={() => handleReviewTakedown(item._id, "approve")}
                                            >
                                                Approve &amp; delist
                                            </button>
                                            <button
                                                type="button"
                                                className={style.secondaryButton}
                                                disabled={busyId === item._id}
                                                onClick={() => handleReviewTakedown(item._id, "reject")}
                                            >
                                                Reject
                                            </button>
                                        </div>
                                    ) : null}
                                </article>
                            ))
                        )}
                    </div>
                ) : null}

                {!loading && activeTab === "audit" ? (
                    <div className={style.list}>
                        {auditLogs.length === 0 ? (
                            <div className={style.stateCard}>No moderation audit entries yet.</div>
                        ) : (
                            auditLogs.map((entry) => (
                                <article key={entry._id} className={style.card}>
                                    <div className={style.cardHeader}>
                                        <strong>{entry.action}</strong>
                                        <span className={style.badge}>{entry.targetType}</span>
                                    </div>
                                    <p className={style.meta}>Target: {entry.targetId} | Actor: {entry.actorId}</p>
                                    {entry.reason ? <p className={style.meta}>Reason: {entry.reason}</p> : null}
                                </article>
                            ))
                        )}
                    </div>
                ) : null}
            </main>
        </div>
    );
}
