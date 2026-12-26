import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import apiClient, { getApiError, hasAuthToken } from "../../api/client";
import { Nav } from "../nav/nav";
import { PostCard } from "../explore/PostCard";
import { buildInstagramUrl } from "../../config/externalLinks";
import style from "./public-profile.module.css";

export function PublicProfile() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [followBusy, setFollowBusy] = useState(false);

    const currentUserId = typeof window !== "undefined" ? window.localStorage.getItem("userID") || "" : "";
    const isOwnProfile = Boolean(currentUserId && currentUserId === id);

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

    async function handleToggleFollow() {
        if (followBusy || isOwnProfile) {
            return;
        }
        if (!hasAuthToken()) {
            navigate(`/Login?redirect=${encodeURIComponent(`/users/${id}`)}`);
            return;
        }

        const isCurrentlyFollowing = Boolean(profile?.followStats?.followedByCurrentUser);
        try {
            setFollowBusy(true);
            const response = isCurrentlyFollowing
                ? await apiClient.delete(`/follows/${id}`)
                : await apiClient.post(`/follows/${id}`);
            setProfile((current) => ({
                ...current,
                followStats: {
                    followerCount: response.data.followerCount,
                    followingCount: response.data.followingCount,
                    followedByCurrentUser: Boolean(response.data.following),
                },
            }));
        } catch (error) {
            setErrorMessage(getApiError(error, "Failed to update follow status"));
        } finally {
            setFollowBusy(false);
        }
    }

    const user = profile?.user;
    const followStats = profile?.followStats || {
        followerCount: 0,
        followingCount: 0,
        followedByCurrentUser: false,
    };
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
                                <p className={style.bio}>
                                    <strong>{followStats.followerCount}</strong> followers · <strong>{followStats.followingCount}</strong> following
                                </p>
                                {!isOwnProfile ? (
                                    <button
                                        type="button"
                                        disabled={followBusy}
                                        onClick={handleToggleFollow}
                                        style={{
                                            marginTop: "0.5rem",
                                            padding: "0.5rem 1.1rem",
                                            borderRadius: "999px",
                                            border: "1px solid #0f2233",
                                            background: followStats.followedByCurrentUser ? "#f4f1eb" : "#0f2233",
                                            color: followStats.followedByCurrentUser ? "#0f2233" : "#fff",
                                            fontWeight: 700,
                                            cursor: "pointer",
                                        }}
                                    >
                                        {followStats.followedByCurrentUser ? "Following" : "Follow"}
                                    </button>
                                ) : null}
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
