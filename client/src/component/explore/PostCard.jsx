import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getApiError, toggleHeart as toggleHeartRequest } from "../../api/client";
import { CANVA_EDITOR_URL, buildInstagramUrl } from "../../config/externalLinks";
import { SaveToBoardButton } from "../boards/SaveToBoardButton";
import style from "./post-card.module.css";

function getReactionSummary(post) {
    const heartCount = Number(post?.heartCount ?? post?.Heart ?? 0);

    return {
        heartCount: Number.isFinite(heartCount) ? heartCount : 0,
        reactedByCurrentUser: Boolean(post?.reactedByCurrentUser),
    };
}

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

export function PostCard({ post, onReactionUpdate, onRequestDownload }) {
    const [errorMessage, setErrorMessage] = useState("");
    const [isUpdating, setIsUpdating] = useState(false);
    const [reactionSummary, setReactionSummary] = useState(() => getReactionSummary(post));
    const [heartPopKey, setHeartPopKey] = useState(0);
    const [imageFailed, setImageFailed] = useState(false);

    useEffect(() => {
        setReactionSummary(getReactionSummary(post));
    }, [post]);

    useEffect(() => {
        setImageFailed(false);
    }, [post?._id]);

    if (!post) {
        return null;
    }

    const previewImage = getPreviewImage(post);
    const imageSrc = buildPreviewSrc(previewImage);
    const city = post.city || post.name || "";
    const title = post.title || city || "Untitled photo";
    const owner = post.owner || {};
    const displayOwner = owner.displayName || owner.username || "Atlas creator";
    const instagramUrl = buildInstagramUrl(owner.instagramUsername);
    const ownerProfileUrl = owner._id ? `/users/${owner._id}` : "";
    const altText = post.description || `${title}${city ? ` in ${city}` : ""} photography`;
    const numericPrice = Number(post.price);
    const hasValidPrice = post.isForSale && Number.isFinite(numericPrice) && numericPrice > 0;
    const formattedPrice = hasValidPrice
        ? `${numericPrice.toLocaleString("en-US")} ${post.currency || "MAD"}`
        : "";
    const metaParts = [city, post.category].filter(Boolean);

    function stopCardNavigation(event) {
        event.preventDefault();
        event.stopPropagation();
    }

    function openCanva(event) {
        stopCardNavigation(event);
        window.open(CANVA_EDITOR_URL, "_blank", "noopener,noreferrer");
    }

    function openDownload(event) {
        stopCardNavigation(event);
        onRequestDownload?.(post);
    }

    async function toggleHeart() {
        try {
            setIsUpdating(true);
            setErrorMessage("");
            const wasActive = reactionSummary.reactedByCurrentUser;
            const response = await toggleHeartRequest(post._id);
            const nextSummary = getReactionSummary(response);
            setReactionSummary(nextSummary);
            if (!wasActive && nextSummary.reactedByCurrentUser) {
                setHeartPopKey((current) => current + 1);
            }
            onReactionUpdate?.({
                ...post,
                ...response,
                Heart: response.heartCount,
            });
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
                    <>
                        <Link className={style.imageLink} to={`/posts/${post._id}`} aria-label={`View ${title}`}>
                            <img
                                className={style.image}
                                src={imageSrc}
                                alt={altText}
                                loading="lazy"
                                decoding="async"
                                onError={() => setImageFailed(true)}
                            />
                        </Link>

                        <div className={style.imageOverlay} aria-label="Photo actions">
                            <div className={style.topActions}>
                                <SaveToBoardButton
                                    postId={post._id}
                                    wrapperClassName={style.overlaySave}
                                    triggerClassName={style.overlaySaveButton}
                                />
                                <div className={style.secondaryActions}>
                                    <button
                                        type="button"
                                        className={style.overlayIconButton}
                                        aria-label={`Download options for ${title || "photo"}`}
                                        title="Download"
                                        onClick={openDownload}
                                    >
                                        <i className="bx bx-download" aria-hidden="true"></i>
                                    </button>
                                    <button
                                        type="button"
                                        className={style.overlayIconButton}
                                        aria-label="Edit this photo in Canva"
                                        title="Edit in Canva"
                                        onClick={openCanva}
                                    >
                                        <i className="bx bx-edit-alt" aria-hidden="true"></i>
                                    </button>
                                </div>
                            </div>
                        </div>

                        {hasValidPrice ? (
                            <span className={style.priceBadge}>{formattedPrice}</span>
                        ) : null}
                    </>
                ) : (
                    <Link className={style.imageFallback} to={`/posts/${post._id}`} aria-label={`${title} — image unavailable`}>
                        <i className="bx bx-image" aria-hidden="true"></i>
                        <span>Image unavailable</span>
                    </Link>
                )}
            </div>

            <div className={style.content}>
                <Link className={style.titleLink} to={`/posts/${post._id}`}>
                    <h3 className={style.title}>{title}</h3>
                </Link>

                {metaParts.length > 0 ? (
                    <p className={style.metaLine}>{metaParts.join(" · ")}</p>
                ) : null}

                {post.description ? (
                    <p className={style.description}>{post.description}</p>
                ) : null}

                {errorMessage ? (
                    <p className={style.error} role="alert">{errorMessage}</p>
                ) : null}

                <div className={style.footer}>
                    <div className={style.creator}>
                        {owner.avatarUrl ? (
                            <img className={style.creatorAvatar} src={owner.avatarUrl} alt="" loading="lazy" />
                        ) : (
                            <span className={style.creatorAvatarFallback} aria-hidden="true">
                                {(displayOwner || "A").slice(0, 1).toUpperCase()}
                            </span>
                        )}
                        <div className={style.creatorText}>
                            <span className={style.creatorName}>{displayOwner}</span>
                            {instagramUrl ? (
                                <a
                                    className={style.creatorHandle}
                                    href={instagramUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    @{owner.instagramUsername}
                                </a>
                            ) : ownerProfileUrl ? (
                                <Link className={style.creatorHandle} to={ownerProfileUrl}>
                                    @{owner.username || "profile"}
                                </Link>
                            ) : null}
                        </div>
                    </div>

                    <button
                        type="button"
                        className={`${style.reactionButton} ${reactionSummary.reactedByCurrentUser ? style.heartActive : ""}`}
                        disabled={isUpdating}
                        aria-label={reactionSummary.reactedByCurrentUser ? "Remove from favorites" : "Add to favorites"}
                        aria-pressed={reactionSummary.reactedByCurrentUser}
                        onClick={toggleHeart}
                    >
                        <i
                            key={heartPopKey}
                            className={`bx ${reactionSummary.reactedByCurrentUser ? "bxs-heart" : "bx-heart"} ${reactionSummary.reactedByCurrentUser && heartPopKey > 0 ? style.heartPop : ""}`}
                            aria-hidden="true"
                        ></i>
                        <span>{reactionSummary.heartCount}</span>
                    </button>
                </div>
            </div>
        </article>
    );
}
