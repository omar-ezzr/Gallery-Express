import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import apiClient, { getApiError, toggleHeart as toggleHeartRequest } from "../../api/client";
import { Nav } from "../nav/nav";
import { SaveToBoardButton } from "../boards/SaveToBoardButton";
import { MarketplaceActions } from "../marketplace/MarketplaceActions";
import { PostCard } from "../explore/PostCard";
import { PostDownloadModal } from "../explore/PostDownloadModal";
import { buildInstagramUrl } from "../../config/externalLinks";
import style from "./post-detail.module.css";

export function PostDetail() {
    const { id } = useParams();
    const [post, setPost] = useState(null);
    const [relatedPosts, setRelatedPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [selectedDownloadPost, setSelectedDownloadPost] = useState(null);
    const [reactionUpdating, setReactionUpdating] = useState(false);
    const [heartPopKey, setHeartPopKey] = useState(0);
    const [safetyMessage, setSafetyMessage] = useState("");
    const [safetyBusy, setSafetyBusy] = useState(false);

    useEffect(() => {
        let ignore = false;

        async function fetchPost() {
            try {
                setLoading(true);
                setErrorMessage("");
                const response = await apiClient.get(`/posts/${id}`);

                if (!ignore) {
                    setPost(response.data);
                }

                const relatedResponse = await apiClient.get("/posts", {
                    params: {
                        city: response.data.city || response.data.name || undefined,
                        category: response.data.category || undefined,
                        page: 1,
                        limit: 6,
                    },
                });

                if (!ignore) {
                    setRelatedPosts((relatedResponse.data?.posts || []).filter((item) => item._id !== id));
                }
            } catch (error) {
                if (!ignore) {
                    setErrorMessage(getApiError(error, "Failed to load post"));
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }

        fetchPost();

        return () => {
            ignore = true;
        };
    }, [id]);

    async function toggleHeart() {
        try {
            setReactionUpdating(true);
            setErrorMessage("");
            const wasActive = Boolean(post.reactedByCurrentUser);
            const response = await toggleHeartRequest(post._id);
            if (!wasActive && response.reactedByCurrentUser) {
                setHeartPopKey((current) => current + 1);
            }
            setPost((currentPost) => ({
                ...currentPost,
                ...response,
                Heart: response.heartCount,
            }));
        } catch (error) {
            setErrorMessage(getApiError(error, "Failed to update reaction"));
        } finally {
            setReactionUpdating(false);
        }
    }

    async function handleReportPost() {
        try {
            setSafetyBusy(true);
            setSafetyMessage("");
            await apiClient.post("/reports", {
                targetType: "post",
                targetId: post._id,
                reason: "inappropriate",
            });
            setSafetyMessage("Report submitted for moderation review.");
        } catch (error) {
            setSafetyMessage(getApiError(error, "Sign in to report this post."));
        } finally {
            setSafetyBusy(false);
        }
    }

    async function handleBlockOwner() {
        const ownerId = post?.owner?._id || post?.ownerId;
        if (!ownerId) {
            return;
        }
        try {
            setSafetyBusy(true);
            setSafetyMessage("");
            await apiClient.post(`/blocks/${ownerId}`);
            setSafetyMessage("User blocked. Their posts will be hidden from your feed.");
        } catch (error) {
            setSafetyMessage(getApiError(error, "Unable to block user."));
        } finally {
            setSafetyBusy(false);
        }
    }

    return (
        <div className={style.page}>
            <div className={style.nav}>
                <Nav />
            </div>

            <div className={style.container}>
                <Link className={style.backLink} to="/explore">Back to Explore</Link>

                {loading ? <div className={style.stateCard}>Loading post...</div> : null}
                {!loading && errorMessage ? <div className={style.stateCard}>{errorMessage}</div> : null}

                {!loading && !errorMessage && post ? (
                    <>
                        <div className={style.detailCard}>
                            <div className={style.imagePane}>
                                <img className={style.image} src={`/explore/${post.previewImagePath || post.articleImage}`} alt={post.description || post.title} />
                            </div>
                            <aside className={style.content}>
                                <div className={style.header}>
                                    <div>
                                        <p className={style.eyebrow}>Photo detail</p>
                                        <h1 className={style.title}>{post.title || post.city || post.name}</h1>
                                        <p className={style.location}>{post.city || post.name}{post.category ? ` / ${post.category}` : ""}</p>
                                    </div>
                                    <SaveToBoardButton postId={post._id} />
                                </div>

                                {post.owner ? (
                                    <div className={style.ownerCard}>
                                        {post.owner.avatarUrl ? (
                                            <img className={style.ownerAvatar} src={post.owner.avatarUrl} alt="" />
                                        ) : (
                                            <span className={style.ownerAvatarFallback}>{(post.owner.displayName || post.owner.username || "S").slice(0, 1).toUpperCase()}</span>
                                        )}
                                        <div className={style.ownerText}>
                                            <Link className={style.ownerName} to={`/users/${post.owner._id}`}>
                                                {post.owner.displayName || post.owner.username}
                                            </Link>
                                            {buildInstagramUrl(post.owner.instagramUsername) ? (
                                                <a
                                                    className={style.ownerHandle}
                                                    href={buildInstagramUrl(post.owner.instagramUsername)}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                >
                                                    @{post.owner.instagramUsername}
                                                </a>
                                            ) : (
                                                <Link className={style.ownerHandle} to={`/users/${post.owner._id}`}>@{post.owner.username}</Link>
                                            )}
                                        </div>
                                    </div>
                                ) : null}

                                <p className={style.description}>{post.description}</p>

                                {Array.isArray(post.tags) && post.tags.length ? (
                                    <div className={style.tags}>
                                        {post.tags.map((tag) => <span key={tag}>#{tag}</span>)}
                                    </div>
                                ) : null}

                                <button type="button" className={style.previewButton} onClick={() => setSelectedDownloadPost(post)}>
                                    Download preview
                                </button>

                                <div id="marketplace" className={style.marketplaceAnchor}>
                                    <MarketplaceActions post={post} />
                                </div>

                                <div className={style.stats}>
                                    <button
                                        type="button"
                                        className={`${style.reactionButton} ${post.reactedByCurrentUser ? style.heartActive : ""}`}
                                        disabled={reactionUpdating}
                                        aria-label={post.reactedByCurrentUser ? "Remove from favorites" : "Add to favorites"}
                                        aria-pressed={Boolean(post.reactedByCurrentUser)}
                                        onClick={toggleHeart}
                                    >
                                        <i
                                            key={heartPopKey}
                                            className={`bx ${post.reactedByCurrentUser ? "bxs-heart" : "bx-heart"} ${post.reactedByCurrentUser && heartPopKey > 0 ? style.heartPop : ""}`}
                                            aria-hidden="true"
                                        ></i> {post.heartCount ?? post.Heart ?? 0}
                                    </button>
                                    <button type="button" className={style.reactionButton} disabled={safetyBusy} onClick={handleReportPost}>
                                        Report
                                    </button>
                                    {post.owner?._id ? (
                                        <button type="button" className={style.reactionButton} disabled={safetyBusy} onClick={handleBlockOwner}>
                                            Block user
                                        </button>
                                    ) : null}
                                </div>
                                {safetyMessage ? <p className={style.location} role="status">{safetyMessage}</p> : null}
                            </aside>
                        </div>

                        {relatedPosts.length ? (
                            <section className={style.related}>
                                <h2>Related posts</h2>
                                <div className={style.relatedGrid}>
                                    {relatedPosts.map((item) => (
                                        <PostCard key={item._id} post={item} onRequestDownload={setSelectedDownloadPost} />
                                    ))}
                                </div>
                            </section>
                        ) : null}

                        <PostDownloadModal
                            open={Boolean(selectedDownloadPost)}
                            post={selectedDownloadPost}
                            onClose={() => setSelectedDownloadPost(null)}
                        />
                    </>
                ) : null}
            </div>
        </div>
    );
}
