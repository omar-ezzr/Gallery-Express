import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient, { getApiError, hasAuthToken } from "../../api/client";
import { Nav } from "../nav/nav";
import { PostCard } from "./PostCard";
import { PostDownloadModal } from "./PostDownloadModal";
import style from "../profile/public-profile.module.css";

export function FollowingFeed() {
    const navigate = useNavigate();
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");
    const [selectedDownloadPost, setSelectedDownloadPost] = useState(null);

    useEffect(() => {
        if (!hasAuthToken()) {
            navigate("/Login?redirect=%2Ffollowing", { replace: true });
            return undefined;
        }

        let ignore = false;

        async function loadFeed() {
            try {
                setLoading(true);
                setErrorMessage("");
                const response = await apiClient.get("/feed/following", {
                    params: { page: 1, limit: 24 },
                });
                if (!ignore) {
                    setPosts(response.data?.posts || []);
                }
            } catch (error) {
                if (!ignore) {
                    setErrorMessage(getApiError(error, "Failed to load Following feed."));
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }

        loadFeed();
        return () => {
            ignore = true;
        };
    }, [navigate]);

    return (
        <div className={style.page}>
            <div className={style.nav}><Nav /></div>
            <main className={style.container}>
                <section className={style.section}>
                    <h1>Following</h1>
                    <p className={style.bio}>Latest travel photographs from photographers you follow.</p>
                </section>

                {loading ? <div className={style.stateCard}>Loading your Following feed...</div> : null}
                {!loading && errorMessage ? <div className={style.stateCard} role="alert">{errorMessage}</div> : null}

                {!loading && !errorMessage && posts.length === 0 ? (
                    <div className={style.stateCard}>
                        <p>You are not following any photographers yet, or they have not posted recently.</p>
                        <Link to="/explore">Discover photographers on Explore</Link>
                    </div>
                ) : null}

                {!loading && !errorMessage && posts.length > 0 ? (
                    <div className={style.postGrid}>
                        {posts.map((post) => (
                            <PostCard key={post._id} post={post} onRequestDownload={setSelectedDownloadPost} />
                        ))}
                    </div>
                ) : null}

                <PostDownloadModal
                    open={Boolean(selectedDownloadPost)}
                    post={selectedDownloadPost}
                    onClose={() => setSelectedDownloadPost(null)}
                />
            </main>
        </div>
    );
}
