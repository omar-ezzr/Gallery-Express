import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient, { getApiError, hasAuthToken } from "../../api/client";
import style from "./save-to-board.module.css";

export function SaveToBoardButton({ postId, wrapperClassName = "", triggerClassName = "" }) {
    const [isOpen, setIsOpen] = useState(false);
    const [boards, setBoards] = useState([]);
    const [statusMessage, setStatusMessage] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        if (!isOpen) {
            return;
        }

        let ignore = false;

        async function fetchBoards() {
            try {
                setLoading(true);
                const response = await apiClient.get("/boards/mine");
                if (!ignore) {
                    setBoards(response.data);
                }
            } catch (error) {
                if (!ignore) {
                    setStatusMessage(getApiError(error, "Failed to load boards"));
                }
                if (error?.response?.status === 401) {
                    navigate(`/Login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }

        fetchBoards();

        return () => {
            ignore = true;
        };
    }, [isOpen, navigate]);

    async function saveToBoard(boardId) {
        try {
            const response = await apiClient.post(`/boards/${boardId}/save/${postId}`);
            setStatusMessage(response.data.message || "Post saved");
        } catch (error) {
            setStatusMessage(getApiError(error, "Failed to save post"));
            if (error?.response?.status === 401) {
                navigate(`/Login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
            }
        }
    }

    function handleOpen(event) {
        event?.preventDefault();
        event?.stopPropagation();

        if (!hasAuthToken()) {
            navigate(`/Login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`);
            return;
        }

        setStatusMessage("");
        setIsOpen((current) => !current);
    }

    return (
        <div className={`${style.wrapper} ${wrapperClassName}`}>
            <button type="button" className={`${style.trigger} ${triggerClassName}`} onClick={handleOpen}>
                Save
            </button>

            {isOpen ? (
                <div className={style.menu}>
                    <div className={style.menuHeader}>
                        <span>Save to board</span>
                        <Link className={style.newBoardLink} to="/boards/new">New</Link>
                    </div>

                    {loading ? <p className={style.message}>Loading boards...</p> : null}

                    {!loading && !boards.length ? (
                        <p className={style.message}>Create a board first.</p>
                    ) : null}

                    {!loading && boards.length ? (
                        <div className={style.boardList}>
                            {boards.map((board) => (
                                <button
                                    type="button"
                                    key={board._id}
                                    className={style.boardButton}
                                    onClick={() => saveToBoard(board._id)}
                                >
                                    {board.title}
                                </button>
                            ))}
                        </div>
                    ) : null}

                    {statusMessage ? <p className={style.message}>{statusMessage}</p> : null}
                </div>
            ) : null}
        </div>
    );
}
