import { useState } from "react";
import { useNavigate } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { Nav } from "../nav/nav";
import style from "./boards.module.css";

export function CreateBoard() {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [visibility, setVisibility] = useState("public");
    const [errorMessage, setErrorMessage] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const navigate = useNavigate();

    async function handleSubmit(event) {
        event.preventDefault();

        try {
            setIsSaving(true);
            setErrorMessage("");
            const response = await apiClient.post("/boards", {
                title,
                description,
                visibility,
            });
            navigate(`/boards/${response.data._id}`);
        } catch (error) {
            setErrorMessage(getApiError(error, "Failed to create board"));
            if (error?.response?.status === 401) {
                navigate("/Login");
            }
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div className={style.page}>
            <div className={style.nav}>
                <Nav />
            </div>

            <div className={style.container}>
                <div className={style.formCard}>
                    <p className={style.eyebrow}>Boards</p>
                    <h1 className={style.title}>Create a new board</h1>

                    <form onSubmit={handleSubmit} className={style.form}>
                        {errorMessage ? <p className={style.error}>{errorMessage}</p> : null}

                        <label className={style.label}>
                            Title
                            <input
                                className={style.input}
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                                maxLength={80}
                                required
                            />
                        </label>

                        <label className={style.label}>
                            Description
                            <textarea
                                className={style.textarea}
                                value={description}
                                onChange={(event) => setDescription(event.target.value)}
                                maxLength={255}
                                rows={4}
                            />
                        </label>

                        <label className={style.label}>
                            Visibility
                            <select
                                className={style.input}
                                value={visibility}
                                onChange={(event) => setVisibility(event.target.value)}
                            >
                                <option value="public">Public</option>
                                <option value="private">Private</option>
                            </select>
                        </label>

                        <button type="submit" className={style.primaryAction} disabled={isSaving}>
                            {isSaving ? "Creating..." : "Create Board"}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
