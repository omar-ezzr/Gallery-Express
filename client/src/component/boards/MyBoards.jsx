import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { Nav } from "../nav/nav";
import style from "./boards.module.css";

export function MyBoards() {
    const [boards, setBoards] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        let ignore = false;

        async function fetchBoards() {
            try {
                setLoading(true);
                setErrorMessage("");
                const response = await apiClient.get("/boards/mine");
                if (!ignore) {
                    setBoards(response.data);
                }
            } catch (error) {
                const message = getApiError(error, "Failed to load boards");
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

        fetchBoards();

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
                    <div>
                        <p className={style.eyebrow}>Boards</p>
                        <h1 className={style.title}>My Boards</h1>
                    </div>
                    <Link className={style.primaryAction} to="/boards/new">Create Board</Link>
                </div>

                {loading ? <div className={style.stateCard}>Loading boards...</div> : null}
                {!loading && errorMessage ? <div className={style.stateCard}>{errorMessage}</div> : null}
                {!loading && !errorMessage && !boards.length ? (
                    <div className={style.stateCard}>You do not have any boards yet.</div>
                ) : null}

                <div className={style.boardGrid}>
                    {boards.map((board) => (
                        <Link key={board._id} className={style.boardCard} to={`/boards/${board._id}`}>
                            <span className={style.boardVisibility}>{board.visibility}</span>
                            <h2 className={style.boardTitle}>{board.title}</h2>
                            <p className={style.boardDescription}>{board.description || "No description yet."}</p>
                        </Link>
                    ))}
                </div>
            </div>
        </div>
    );
}
