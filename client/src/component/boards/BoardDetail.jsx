import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { Nav } from "../nav/nav";
import style from "./boards.module.css";

export function BoardDetail() {
    const { id } = useParams();
    const [boardData, setBoardData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const navigate = useNavigate();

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
                if (error?.response?.status === 401) {
                    navigate("/Login");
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
    }, [id, navigate]);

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
                            <div className={style.savedGrid}>
                                {boardData.savedPosts.map((savedItem) => (
                                    <div key={savedItem._id} className={style.savedCard}>
                                        {savedItem.post ? (
                                            <>
                                                <img
                                                    className={style.savedImage}
                                                    src={`/explore/${savedItem.post.articleImage}`}
                                                    alt={savedItem.post.description}
                                                />
                                                <div className={style.savedContent}>
                                                    <h2 className={style.savedTitle}>{savedItem.post.name}</h2>
                                                    <p className={style.savedDescription}>{savedItem.post.description}</p>
                                                    <div className={style.savedActions}>
                                                        <Link className={style.secondaryAction} to={`/posts/${savedItem.post._id}`}>
                                                            View post
                                                        </Link>
                                                        <button
                                                            type="button"
                                                            className={style.removeButton}
                                                            onClick={() => removeSavedPost(savedItem.postId)}
                                                        >
                                                            Remove
                                                        </button>
                                                    </div>
                                                </div>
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
