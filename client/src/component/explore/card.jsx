import style from './card.module.css';
import styles from './reaction.module.css';
import { useState, useEffect } from 'react';
import apiClient from '../../api/client';


export function Card() {
    const card = [style.card, 'card w-100 mt-1 p-1'].join(' ');
    const cardBody = [style.cardBody, 'card-body w-100 p-3'].join(' ');
    const boxlike = [styles.icon, 'bx fs-3 bx-like w-100'].join(' ');
    const boxheart = [styles.icon, 'bx fs-3 bx-heart w-100'].join(' ');
    const [post, postSet] = useState([]);
    const [likedPosts, setLikedPosts] = useState({});
    const [heartedPosts, setHeartedPosts] = useState({});

    const fetchPosts = async () => {
        try {
            const res = await apiClient.get(`/Posts`);
            postSet(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    useEffect(() => {
        fetchPosts();
    }, []);

    const toggleReaction = async (postID, reactionType, activeMap, setActiveMap) => {
        const isActive = Boolean(activeMap[postID]);
        const routeMap = {
            like: isActive ? "updateLIKEDecr" : "updateLIKE",
            heart: isActive ? "updateHeartDecr" : "updateHeart",
        };

        try {
            await apiClient.put(`/${routeMap[reactionType]}/${postID}`);
            setActiveMap((current) => ({
                ...current,
                [postID]: !isActive,
            }));
            await fetchPosts();
        } catch (error) {
            console.error(error);
        }
    };

    if (!post.length) {
        return (
            <div className={style.emptyState}>
                <h3 className={style.emptyTitle}>No posts yet</h3>
                <p className={style.emptyText}>Be the first to share a city moment and start the gallery.</p>
            </div>
        );
    }

    return (
        <div className={style.cardContainer}>
            {post.map((postItem) => (
                <div className={card} key={postItem._id}>
                    <div className={cardBody}>
                        <div className={style.contentTop}>
                            <div>
                                <p className={style.locationLabel}>Destination</p>
                                <h4 className={style.postTitle}>{postItem.name}</h4>
                            </div>
                            <span className={style.tag}>Travel post</span>
                        </div>

                        <div className={style.descriptionWrap}>
                            <span className={style.description}>{postItem.description}</span>
                        </div>

                        <img className={style.image} src={`/explore/${postItem.articleImage}`} alt={postItem.description} />
                    </div>

                    <div className={styles.reaction}>
                        <div className={styles.cardReaction}>
                            <div className={styles.cardBody}>
                                <div className={styles.main}>
                                    <div className={styles.reaction}>
                                        <button onClick={() => toggleReaction(postItem._id, "like", likedPosts, setLikedPosts)} className={styles.button}>
                                            <i className={boxlike}></i>
                                        </button>
                                        <span className='m-1'>{postItem.LIKE}</span>
                                    </div>
                                </div>

                                <div className={styles.main}>
                                    <div className={styles.reaction}>
                                        <button className={styles.button} onClick={() => toggleReaction(postItem._id, "heart", heartedPosts, setHeartedPosts)}>
                                            <i className={boxheart}></i>
                                        </button>
                                        <span className='m-1'>{postItem.Heart}</span>
                                    </div>
                                </div>

                                <div className={styles.main}>
                                    <div className={styles.reaction}>
                                        <a href="https://www.linkedin.com/in/omar-ezzarouali-9962b9224/" target="_blank" rel="noreferrer">
                                            <i className={`${styles.icon} bx bx-share`}></i>
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
