import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { Nav } from "../nav/nav";
import style from "./edit-profile.module.css";

export function EditProfile() {
    const [form, setForm] = useState({ displayName: "", avatarUrl: "", bio: "", instagramUsername: "" });
    const [message, setMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const userId = localStorage.getItem("userID");

        if (!userId) {
            navigate("/Login");
            return;
        }

        let ignore = false;
        apiClient.get(`/users/${userId}/profile`)
            .then((response) => {
                if (!ignore) {
                    const user = response.data.user || {};
                    setForm({
                        displayName: user.displayName || "",
                        avatarUrl: user.avatarUrl || "",
                        bio: user.bio || "",
                        instagramUsername: user.instagramUsername || "",
                    });
                }
            })
            .catch((error) => {
                if (!ignore) {
                    setErrorMessage(getApiError(error, "Failed to load profile"));
                }
            });

        return () => {
            ignore = true;
        };
    }, [navigate]);

    function updateField(field, value) {
        setForm((current) => ({ ...current, [field]: value }));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        try {
            setIsSaving(true);
            setErrorMessage("");
            setMessage("");
            await apiClient.patch("/users/me/profile", form);
            setMessage("Profile updated.");
        } catch (error) {
            setErrorMessage(getApiError(error, "Failed to update profile"));
            if (error?.response?.status === 401) {
                navigate("/Login");
            }
        } finally {
            setIsSaving(false);
        }
    }

    return (
        <div className={style.page}>
            <div className={style.nav}><Nav /></div>
            <main className={style.container}>
                <section className={style.formCard}>
                    <p className={style.eyebrow}>Profile</p>
                    <h1>Edit public profile</h1>
                    <form className={style.form} onSubmit={handleSubmit}>
                        {errorMessage ? <p className={style.error}>{errorMessage}</p> : null}
                        {message ? <p className={style.success}>{message}</p> : null}

                        <label className={style.label}>
                            Display name
                            <input value={form.displayName} onChange={(event) => updateField("displayName", event.target.value)} maxLength={80} />
                        </label>
                        <label className={style.label}>
                            Avatar URL
                            <input value={form.avatarUrl} onChange={(event) => updateField("avatarUrl", event.target.value)} maxLength={500} />
                        </label>
                        <label className={style.label}>
                            Instagram username
                            <input value={form.instagramUsername} onChange={(event) => updateField("instagramUsername", event.target.value)} maxLength={32} placeholder="@omar_gallery" />
                        </label>
                        <label className={style.label}>
                            Bio
                            <textarea value={form.bio} onChange={(event) => updateField("bio", event.target.value)} maxLength={500} rows={5} />
                        </label>

                        <button type="submit" className={style.primaryButton} disabled={isSaving}>
                            {isSaving ? "Saving..." : "Save profile"}
                        </button>
                    </form>
                </section>
            </main>
        </div>
    );
}
