import { Link } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { SaveToBoardButton } from "../boards/SaveToBoardButton";
import style from "./post-card.module.css";
import { useState } from "react";

function getPreviewImage(post) {
    return post?.previewImageUrl || post?.previewImagePath || post?.articleImage || "";
}

function buildPreviewSrc(previewImage) {
    if (!previewImage) {
        return "";
    }

    if (/^https?:\/\//i.test(previewImage) || previewImage.startsWith("/")) {
        return previewImage;
    }

    return `/explore/${previewImage}`;
}

export function PostCard({ post, onReactionUpdate }) {
    const [errorMessage, setErrorMessage] = useState("");
    const [isUpdating, setIsUpdating] = useState(false);
    const [liked, setLiked] = useState(false);
    const [hearted, setHearted] = useState(false);
    const [imageFailed, setImageFailed] = useState(false);

    if (!post) {
        return null;
    }

    const previewImage = getPreviewImage(post);
    const imageSrc = buildPreviewSrc(previewImage);
    const altText = post.description || `${post.name || "Travel"} photo`;

    async function updateReaction(routeName, toggleSetter) {
        try {
            setIsUpdating(true);
            setErrorMessage("");
            const response = await apiClient.put(`/${routeName}/${post._id}`);
            toggleSetter((current) => !current);
            onReactionUpdate?.(response.data);
        } catch (error) {
            setErrorMessage(getApiError(error, "Failed to update reaction"));
        } finally {
            setIsUpdating(false);
        }
    }

    return (
        <article className={style.card}>
            <div className={style.media}>
                {imageSrc && !imageFailed ? (
                    <Link className={style.imageLink} to={`/posts/${post._id}`} aria-label={`View ${post.name || "post"}`}>
                        <img
                            className={style.image}
                            src={imageSrc}
                            alt={altText}
                            loading="lazy"
                            onError={() => setImageFailed(true)}
                        />
                    </Link>
                ) : (
                    <div className={style.imageFallback} role="img" aria-label="Image unavailable">
                        <i className="bx bx-image" aria-hidden="true"></i>
                        <span>Image unavailable</span>
                    </div>
                )}

                <div className={style.mediaActions}>
                    {post.isForSale ? (
                        <span className={style.priceBadge}>
                            {post.price || 0} {post.currency || "MAD"}
                        </span>
                    ) : <span></span>}
                    <SaveToBoardButton postId={post._id} />
                </div>
            </div>

            <div className={style.content}>
                <div className={style.header}>
                    <div>
                        <p className={style.cityLabel}>Destination</p>
                        <Link className={style.titleLink} to={`/posts/${post._id}`}>
                            <h3 className={style.title}>{post.name}</h3>
                        </Link>
                    </div>
                </div>

                <p className={style.description}>{post.description}</p>

                {errorMessage ? <p className={style.error}>{errorMessage}</p> : null}

                <div className={style.footer}>
                    <button
                        type="button"
                        className={`${style.reactionButton} ${liked ? style.activeReaction : ""}`}
                        disabled={isUpdating}
                        aria-label={liked ? "Remove like" : "Like post"}
                        onClick={() => updateReaction(liked ? "updateLIKEDecr" : "updateLIKE", setLiked)}
                    >
                        <i className='bx bx-like'></i>
                        <span>{post.LIKE || 0}</span>
                    </button>

                    <button
                        type="button"
                        className={`${style.reactionButton} ${hearted ? style.activeReaction : ""}`}
                        disabled={isUpdating}
                        aria-label={hearted ? "Remove heart" : "Heart post"}
                        onClick={() => updateReaction(hearted ? "updateHeartDecr" : "updateHeart", setHearted)}
                    >
                        <i className='bx bx-heart'></i>
                        <span>{post.Heart || 0}</span>
                    </button>

                    <Link className={style.detailButton} to={`/posts/${post._id}`}>
                        View post
                    </Link>
                </div>
            </div>
        </article>
    );
}
