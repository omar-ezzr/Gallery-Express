import { Link } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { SaveToBoardButton } from "../boards/SaveToBoardButton";
import { CANVA_EDITOR_URL, buildInstagramUrl } from "../../config/externalLinks";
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

export function PostCard({ post, onReactionUpdate, onRequestDownload }) {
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
    const city = post.city || post.name || "Travel";
    const title = post.title || city;
    const owner = post.owner || {};
    const displayOwner = owner.displayName || owner.username || "SanpGallery creator";
    const instagramUrl = buildInstagramUrl(owner.instagramUsername);
    const ownerProfileUrl = owner._id ? `/users/${owner._id}` : "";
    const altText = post.description || `${title} photo`;
    const numericPrice = Number(post.price);
    const reactionCount = post.reactionCount ?? post.LIKE ?? 0;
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
                        className={`${style.reactionButton} ${liked ? style.activeReaction : ""}`}
                        disabled={isUpdating}
                        aria-label={liked ? "Remove like" : "Like post"}
                        onClick={() => updateReaction(liked ? "updateLIKEDecr" : "updateLIKE", setLiked)}
                    >
                        <i className='bx bx-like'></i>
                        <span>{reactionCount}</span>
                    </button>

                    <button
                        type="button"
                        className={`${style.reactionButton} ${hearted ? style.activeReaction : ""}`}
                        disabled={isUpdating}
                        aria-label={hearted ? "Remove heart" : "Heart post"}
                        onClick={() => updateReaction(hearted ? "updateHeartDecr" : "updateHeart", setHearted)}
                    >
                        <i className='bx bx-heart'></i>
                        <span>{reactionCount}</span>
                    </button>

                    <Link className={style.detailButton} to={`/posts/${post._id}`}>
                        View post
                    </Link>
                </div>
            </div>
        </article>
    );
}
