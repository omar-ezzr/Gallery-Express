import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { Nav } from "../nav/nav";
import { PostCard } from "../explore/PostCard";
import { buildInstagramUrl } from "../../config/externalLinks";
import style from "./public-profile.module.css";

export function PublicProfile() {
    const { id } = useParams();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        let ignore = false;

        async function fetchProfile() {
            try {
                setLoading(true);
                setErrorMessage("");
                const response = await apiClient.get(`/users/${id}/profile`);
                if (!ignore) {
                    setProfile(response.data);
                }
            } catch (error) {
                if (!ignore) {
                    setErrorMessage(getApiError(error, "Failed to load profile"));
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }

        fetchProfile();
        return () => {
            ignore = true;
        };
    }, [id]);

    const user = profile?.user;
    const instagramUrl = buildInstagramUrl(user?.instagramUsername);

    return (
        <div className={style.page}>
            <div className={style.nav}><Nav /></div>
            <main className={style.container}>
                {loading ? <div className={style.stateCard}>Loading profile...</div> : null}
                {!loading && errorMessage ? <div className={style.stateCard}>{errorMessage}</div> : null}

                {!loading && !errorMessage && user ? (
                    <>
                        <section className={style.profileHeader}>
                            {user.avatarUrl ? (
                                <img className={style.avatar} src={user.avatarUrl} alt="" />
                            ) : (
                                <span className={style.avatarFallback}>{(user.displayName || user.username || "S").slice(0, 1).toUpperCase()}</span>
                            )}
                            <div className={style.profileCopy}>
                                <h1>{user.displayName || user.username}</h1>
                                <p className={style.username}>@{user.username}</p>
                                {instagramUrl ? (
                                    <a className={style.instagram} href={instagramUrl} target="_blank" rel="noopener noreferrer">
                                        @{user.instagramUsername}
                                    </a>
                                ) : null}
                                {user.bio ? <p className={style.bio}>{user.bio}</p> : null}
                            </div>
                        </section>

                        <section className={style.section}>
                            <h2>Posts</h2>
                            {profile.posts?.length ? (
                                <div className={style.postGrid}>
                                    {profile.posts.map((post) => <PostCard key={post._id} post={post} />)}
                                </div>
                            ) : (
                                <div className={style.stateCard}>No public posts yet.</div>
                            )}
                        </section>

                        <section className={style.section}>
                            <h2>Public boards</h2>
                            {profile.boards?.length ? (
                                <div className={style.boardGrid}>
                                    {profile.boards.map((board) => (
                                        <Link key={board._id} className={style.boardCard} to={`/boards/${board._id}`}>
                                            <span>{board.visibility}</span>
                                            <h3>{board.title}</h3>
                                            <p>{board.description || "No description yet."}</p>
                                        </Link>
                                    ))}
                                </div>
                            ) : (
                                <div className={style.stateCard}>No public boards yet.</div>
                            )}
                        </section>
                    </>
                ) : null}
            </main>
        </div>
    );
}
