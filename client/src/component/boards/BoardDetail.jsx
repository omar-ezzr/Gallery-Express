import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { Nav } from "../nav/nav";
import { PostCard } from "../explore/PostCard";
import style from "./boards.module.css";

export function BoardDetail() {
    const { id } = useParams();
    const [boardData, setBoardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        let ignore = false;

        async function fetchBoard() {
            try {
                setLoading(true);
                setErrorMessage("");
                const response = await apiClient.get(`/boards/${id}`);
                if (!ignore) {
                    setBoardData(response.data);
                }
            } catch (error) {
                const message = getApiError(error, "Failed to load board");
                if (!ignore) {
                    setErrorMessage(message);
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }

        fetchBoard();

        return () => {
            ignore = true;
        };
    }, [id]);

    async function removeSavedPost(postId) {
        try {
            await apiClient.delete(`/boards/${id}/save/${postId}`);
            setBoardData((current) => ({
                ...current,
                savedPosts: current.savedPosts.filter((item) => item.postId !== postId)
            }));
        } catch (error) {
            setErrorMessage(getApiError(error, "Failed to remove saved post"));
        }
    }

    const currentUserId = typeof window !== "undefined" ? localStorage.getItem("userID") || "" : "";
    const canModify = boardData?.board?.ownerId === currentUserId;

    return (
        <div className={style.page}>
            <div className={style.nav}>
                <Nav />
            </div>

            <div className={style.container}>
                <Link className={style.backLink} to="/boards">Back to Boards</Link>

                {loading ? <div className={style.stateCard}>Loading board...</div> : null}
                {!loading && errorMessage ? <div className={style.stateCard}>{errorMessage}</div> : null}

                {!loading && !errorMessage && boardData ? (
                    <>
                        <div className={style.detailCard}>
                            <span className={style.boardVisibility}>{boardData.board.visibility}</span>
                            <h1 className={style.title}>{boardData.board.title}</h1>
                            <p className={style.boardDescription}>{boardData.board.description || "No description yet."}</p>
                        </div>

                        {!boardData.savedPosts.length ? (
                            <div className={style.stateCard}>No posts saved to this board yet.</div>
                        ) : (
                            <div className={style.savedMasonry}>
                                {boardData.savedPosts.map((savedItem) => (
                                    <div key={savedItem._id} className={style.savedItem}>
                                        {savedItem.post ? (
                                            <>
                                                <PostCard post={savedItem.post} />
                                                {canModify ? (
                                                    <div className={style.savedActions}>
                                                        <button
                                                            type="button"
                                                            className={style.removeButton}
                                                            onClick={() => removeSavedPost(savedItem.postId)}
                                                        >
                                                            Remove
                                                        </button>
                                                    </div>
                                                ) : null}
                                            </>
                                        ) : (
                                            <div className={style.savedContent}>
                                                <p>This saved post is no longer available.</p>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                ) : null}
            </div>
        </div>
    );
}
