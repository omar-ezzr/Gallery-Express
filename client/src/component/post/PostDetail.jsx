import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { Nav } from "../nav/nav";
import { SaveToBoardButton } from "../boards/SaveToBoardButton";
import { MarketplaceActions } from "../marketplace/MarketplaceActions";
import style from "./post-detail.module.css";

export function PostDetail() {
    const { id } = useParams();
    const [post, setPost] = useState(null);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        let ignore = false;

        async function fetchPost() {
            try {
                setLoading(true);
                setErrorMessage("");
                const response = await apiClient.get(`/posts/${id}`);

                if (!ignore) {
                    setPost(response.data);
                }
            } catch (error) {
                if (!ignore) {
                    setErrorMessage(getApiError(error, "Failed to load post"));
                }
            } finally {
                if (!ignore) {
                    setLoading(false);
                }
            }
        }

        fetchPost();

        return () => {
            ignore = true;
        };
    }, [id]);

    return (
        <div className={style.page}>
            <div className={style.nav}>
                <Nav />
            </div>

            <div className={style.container}>
                <Link className={style.backLink} to="/ExploreContry">Back to Explore</Link>

                {loading ? <div className={style.stateCard}>Loading post...</div> : null}
                {!loading && errorMessage ? <div className={style.stateCard}>{errorMessage}</div> : null}

                {!loading && !errorMessage && post ? (
                    <div className={style.detailCard}>
                        <div className={style.imagePane}>
                            <img className={style.image} src={`/explore/${post.articleImage}`} alt={post.description} />
                        </div>
                        <aside className={style.content}>
                            <div className={style.header}>
                                <div>
                                    <p className={style.eyebrow}>Photo detail</p>
                                    <h1 className={style.title}>{post.name}</h1>
                                </div>
                                <SaveToBoardButton postId={post._id} />
                            </div>

                            <p className={style.description}>{post.description}</p>
                            <MarketplaceActions post={post} />

                            <div className={style.stats}>
                                <span><i className='bx bx-like'></i> {post.LIKE || 0}</span>
                                <span><i className='bx bx-heart'></i> {post.Heart || 0}</span>
                            </div>
                        </aside>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
