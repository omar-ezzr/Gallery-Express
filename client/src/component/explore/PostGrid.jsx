import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { PostCard } from "./PostCard";
import { PostDownloadModal } from "./PostDownloadModal";
import style from "./post-grid.module.css";

const SKELETON_RATIOS = [
    "3 / 4",
    "4 / 3",
    "4 / 5",
    "1 / 1",
    "2 / 3",
    "5 / 4",
    "3 / 4",
    "4 / 5",
    "1 / 1",
    "3 / 4",
    "4 / 3",
    "4 / 5",
];

function getColumnCountForWidth(width) {
    if (width >= 1800) return 6;
    if (width >= 1400) return 5;
    if (width >= 1024) return 4;
    if (width >= 640) return 3;
    return 2;
}

function useMasonryColumnCount() {
    const [columnCount, setColumnCount] = useState(() => {
        if (typeof window === "undefined") {
            return 4;
        }
        return getColumnCountForWidth(window.innerWidth);
    });

    useEffect(() => {
        if (typeof window === "undefined") {
            return undefined;
        }

        function handleResize() {
            setColumnCount(getColumnCountForWidth(window.innerWidth));
        }

        handleResize();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, []);

    return columnCount;
}

function distributeIntoColumns(items, columnCount) {
    const safeCount = Math.max(1, columnCount);
    const columns = Array.from({ length: safeCount }, () => []);

    items.forEach((item, index) => {
        columns[index % safeCount].push(item);
    });

    return columns;
}

export function PostGrid({ city, search, category, tags, creator, sort, onResetFilters }) {
    const [posts, setPosts] = useState([]);
    const [totalPages, setTotalPages] = useState(1);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [reloadKey, setReloadKey] = useState(0);
    const [selectedDownloadPost, setSelectedDownloadPost] = useState(null);
    const columnCount = useMasonryColumnCount();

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

    const masonryColumns = useMemo(
        () => distributeIntoColumns(Array.isArray(posts) ? posts : [], columnCount),
        [posts, columnCount]
    );

    const skeletonColumns = useMemo(
        () => distributeIntoColumns(
            SKELETON_RATIOS.map((ratio, index) => ({ id: index, ratio })),
            columnCount
        ),
        [columnCount]
    );

    function handleReactionUpdate(updatedPost) {
        setPosts((currentPosts) => (
            Array.isArray(currentPosts)
                ? currentPosts.map((post) => (
                    post._id === updatedPost._id ? updatedPost : post
                ))
                : []
        ));
    }

    function goToPage(nextPage) {
        setPage(nextPage);
        if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    }

    if (loading) {
        return (
            <div className={style.masonry} aria-label="Loading photos" aria-busy="true">
                {skeletonColumns.map((column, colIndex) => (
                    <div key={colIndex} className={style.column}>
                        {column.map((item) => (
                            <div key={item.id} className={style.skeletonCard}>
                                <div
                                    className={style.skeletonImage}
                                    style={{ aspectRatio: item.ratio }}
                                ></div>
                                <div className={style.skeletonBody}>
                                    <div className={style.skeletonLine}></div>
                                    <div className={style.skeletonLineShort}></div>
                                </div>
                            </div>
                        ))}
                    </div>
                ))}
            </div>
        );
    }

    if (errorMessage) {
        return (
            <div className={style.stateCard} role="alert">
                <div className={style.stateIcon} aria-hidden="true">
                    <i className="bx bx-error-circle"></i>
                </div>
                <h2 className={style.stateTitle}>Could not load photos</h2>
                <p className={style.stateText}>{errorMessage}</p>
                <div className={style.stateActions}>
                    <button
                        type="button"
                        className={style.primaryButton}
                        onClick={() => setReloadKey((current) => current + 1)}
                    >
                        Try again
                    </button>
                </div>
            </div>
        );
    }

    if (!Array.isArray(posts) || posts.length === 0) {
        return (
            <div className={style.stateCard}>
                <div className={style.stateIcon} aria-hidden="true">
                    <i className="bx bx-image-alt"></i>
                </div>
                <h2 className={style.stateTitle}>No photos found</h2>
                <p className={style.stateText}>
                    No photos found{search ? ` for "${search}"` : ""}. Try another search or explore another Moroccan city.
                </p>
                <div className={style.stateActions}>
                    {onResetFilters ? (
                        <button
                            type="button"
                            className={style.secondaryButton}
                            onClick={onResetFilters}
                        >
                            Reset filters
                        </button>
                    ) : null}
                    <Link className={style.primaryButton} to="/create">
                        Upload a photo
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className={style.masonry} role="list" aria-label="Photography gallery">
                {masonryColumns.map((column, colIndex) => (
                    <div key={colIndex} className={style.column}>
                        {column.map((post) => (
                            <div key={post._id} className={style.item} role="listitem">
                                <PostCard
                                    post={post}
                                    onReactionUpdate={handleReactionUpdate}
                                    onRequestDownload={setSelectedDownloadPost}
                                />
                            </div>
                        ))}
                    </div>
                ))}
            </div>

            <PostDownloadModal
                open={Boolean(selectedDownloadPost)}
                post={selectedDownloadPost}
                onClose={() => setSelectedDownloadPost(null)}
            />

            {totalPages > 1 ? (
                <nav className={style.pagination} aria-label="Gallery pagination">
                    <button
                        type="button"
                        className={style.pageButton}
                        disabled={page <= 1}
                        onClick={() => goToPage(Math.max(1, page - 1))}
                    >
                        <i className="bx bx-chevron-left" aria-hidden="true"></i>
                        <span>Previous</span>
                    </button>
                    <span className={style.pageInfo}>
                        Page {page} of {totalPages}
                    </span>
                    <button
                        type="button"
                        className={style.pageButton}
                        disabled={page >= totalPages}
                        onClick={() => goToPage(Math.min(totalPages, page + 1))}
                    >
                        <span>Next</span>
                        <i className="bx bx-chevron-right" aria-hidden="true"></i>
                    </button>
                </nav>
            ) : null}
        </div>
    );
}
