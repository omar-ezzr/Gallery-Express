import { Link } from "react-router-dom";
import { getApiError, toggleHeart as toggleHeartRequest } from "../../api/client";
import { SaveToBoardButton } from "../boards/SaveToBoardButton";
import { CANVA_EDITOR_URL, buildInstagramUrl } from "../../config/externalLinks";
import style from "./post-card.module.css";
import { useEffect, useState } from "react";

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

    if (!post) {
        return null;
    }

    const previewImage = getPreviewImage(post);
    const imageSrc = buildPreviewSrc(previewImage);
    const city = post.city || post.name || "Travel";
    const title = post.title || city;
    const owner = post.owner || {};
    const displayOwner = owner.displayName || owner.username || "SanpGallery creator";
    const instagramUrl = buildInstagramUrl(owner.instagramUsername);
    const ownerProfileUrl = owner._id ? `/users/${owner._id}` : "";
    const altText = post.description || `${title} photo`;
    const numericPrice = Number(post.price);
    const hasValidPrice = post.isForSale && Number.isFinite(numericPrice) && numericPrice > 0;
    const formattedPrice = hasValidPrice
        ? `${numericPrice.toLocaleString("en-US")} ${post.currency || "MAD"}`
        : "";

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
                                onError={() => setImageFailed(true)}
                            />
                        </Link>
                        <div className={style.imageOverlay} aria-label="Photo actions">
                            <div className={style.topActions}>
                                <button
                                    type="button"
                                    className={style.overlayButton}
                                    aria-label="Edit this photo in Canva"
                                    onClick={openCanva}
                                >
                                    Edit in Canva
                                </button>
                                <button
                                    type="button"
                                    className={style.overlayButton}
                                    aria-label={`Download options for ${title || "photo"}`}
                                    onClick={openDownload}
                                >
                                    Download
                                </button>
                                <SaveToBoardButton
                                    postId={post._id}
                                    wrapperClassName={style.overlaySave}
                                    triggerClassName={style.overlaySaveButton}
                                />
                            </div>

                            <div className={style.ownerBlock}>
                                {owner.avatarUrl ? (
                                    <img className={style.ownerAvatar} src={owner.avatarUrl} alt="" loading="lazy" />
                                ) : (
                                    <span className={style.ownerAvatarFallback} aria-hidden="true">
                                        {(displayOwner || "S").slice(0, 1).toUpperCase()}
                                    </span>
                                )}
                                <div className={style.ownerText}>
                                    <span className={style.ownerName}>{displayOwner}</span>
                                    {instagramUrl ? (
                                        <a
                                            className={style.ownerHandle}
                                            href={instagramUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={stopCardNavigation}
                                        >
                                            @{owner.instagramUsername}
                                        </a>
                                    ) : ownerProfileUrl ? (
                                        <Link className={style.ownerHandle} to={ownerProfileUrl} onClick={stopCardNavigation}>
                                            @{owner.username}
                                        </Link>
                                    ) : (
                                        <span className={style.ownerHandle}>@sanpgallery</span>
                                    )}
                                </div>
                            </div>
                        </div>
                        {hasValidPrice ? (
                            <span className={style.priceBadge}>{formattedPrice}</span>
                        ) : null}
                    </>
                ) : (
                    <div className={style.imageFallback} role="img" aria-label="Image unavailable">
                        <i className="bx bx-image" aria-hidden="true"></i>
                        <span>Image unavailable</span>
                    </div>
                )}
            </div>

            <div className={style.content}>
                <div className={style.header}>
                    <div>
                        <p className={style.cityLabel}>Destination</p>
                        <Link className={style.titleLink} to={`/posts/${post._id}`}>
                            <h3 className={style.title}>{title}</h3>
                        </Link>
                        <p className={style.metaLine}>{city}{post.category ? ` / ${post.category}` : ""}</p>
                    </div>
                </div>

                <p className={style.description}>{post.description}</p>

                {errorMessage ? <p className={style.error}>{errorMessage}</p> : null}

                <div className={style.footer}>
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

                    <Link className={style.detailButton} to={`/posts/${post._id}`}>
                        View post
                    </Link>
                </div>
            </div>
        </article>
    );
}
