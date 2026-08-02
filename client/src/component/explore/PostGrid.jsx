import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { PostCard } from "./PostCard";
import { PostDownloadModal } from "./PostDownloadModal";
import style from "./post-grid.module.css";

export function PostGrid({ city, search, category, tags, creator, sort }) {
    const [posts, setPosts] = useState([]);
    const [totalPages, setTotalPages] = useState(1);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [reloadKey, setReloadKey] = useState(0);
    const [selectedDownloadPost, setSelectedDownloadPost] = useState(null);

    useEffect(() => {
        setPage(1);
    }, [city, search, category, tags, creator, sort]);

    useEffect(() => {
        let ignore = false;

        async function fetchPosts() {
            try {
                setLoading(true);
                setErrorMessage("");

                const response = await apiClient.get("/posts", {
                    params: {
                        city: city || undefined,
                        search: search?.trim() || undefined,
                        category: category || undefined,
                        tags: tags?.trim() || undefined,
                        creator: creator?.trim() || undefined,
                        sort: sort || undefined,
                        page,
                        limit: 12,
                    },
                });

                if (!ignore) {
                    const responsePosts = Array.isArray(response.data)
                        ? response.data
                        : response.data?.posts || [];
                    const nextTotalPages = Array.isArray(response.data)
                        ? 1
                        : response.data?.totalPages || 1;

                    setPosts(responsePosts);
                    setTotalPages(nextTotalPages);
                    setSelectedDownloadPost((currentPost) => (
                        currentPost && !responsePosts.some((post) => post?._id === currentPost._id)
                            ? null
                            : currentPost
                    ));
                }
            } catch (error) {
                console.error(error);
                if (!ignore) {
                    setErrorMessage(getApiError(error, "Failed to load posts"));
                    setPosts([]);
                    setTotalPages(1);
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }

        fetchPosts();

        return () => {
            ignore = true;
        };
    }, [city, search, category, tags, creator, sort, page, reloadKey]);

    function handleReactionUpdate(updatedPost) {
        setPosts((currentPosts) => (
            Array.isArray(currentPosts)
                ? currentPosts.map((post) => (
                    post._id === updatedPost._id ? updatedPost : post
                ))
                : []
        ));
    }

    if (loading) {
        return (
            <div className={style.skeletonGrid} aria-label="Loading posts">
                {Array.from({ length: 10 }).map((_, index) => (
                    <div key={index} className={style.skeletonCard}>
                        <div className={style.skeletonImage}></div>
                        <div className={style.skeletonLine}></div>
                        <div className={style.skeletonLineShort}></div>
                    </div>
                ))}
            </div>
        );
    }

    if (errorMessage) {
        return (
            <div className={style.stateCard} role="alert">
                <h2 className={style.stateTitle}>Could not load photos</h2>
                <p className={style.stateText}>{errorMessage}</p>
                <button type="button" className={style.retryButton} onClick={() => setReloadKey((current) => current + 1)}>
                    Retry
                </button>
            </div>
        );
    }

    if (!Array.isArray(posts) || posts.length === 0) {
        return (
            <div className={style.stateCard}>
                <h2 className={style.stateTitle}>No photos found</h2>
                <p className={style.stateText}>
                    Try another city or search term{search ? ` instead of "${search}"` : ""}.
                </p>
                <Link className={style.uploadLink} to="/create">Upload a photo</Link>
            </div>
        );
    }

    return (
        <div>
            <div className={style.grid}>
                {posts.map((post) => (
                    <PostCard
                        key={post._id}
                        post={post}
                        onReactionUpdate={handleReactionUpdate}
                        onRequestDownload={setSelectedDownloadPost}
                    />
                ))}
            </div>

            <PostDownloadModal
                open={Boolean(selectedDownloadPost)}
                post={selectedDownloadPost}
                onClose={() => setSelectedDownloadPost(null)}
            />

            <div className={style.pagination}>
                <button
                    type="button"
                    className={style.pageButton}
                    disabled={page <= 1}
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                >
                    Previous
                </button>
                <span className={style.pageInfo}>
                    Page {page} of {totalPages}
                </span>
                <button
                    type="button"
                    className={style.pageButton}
                    disabled={page >= totalPages}
                    onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                >
                    Next
                </button>
            </div>
        </div>
    );
}
