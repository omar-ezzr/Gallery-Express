import { useEffect, useRef, useState } from "react";
import { useCookies } from "react-cookie";
import { Link, useLocation, useNavigate } from "react-router-dom";
import apiClient from "../../api/client";
import style from "./nav.module.css";

function isExplorePath(pathname) {
    return (
        pathname.startsWith("/Explore")
        || pathname.startsWith("/posts")
    );
}

function isBoardsPath(pathname) {
    return pathname.startsWith("/boards");
}

function isProfilePath(pathname) {
    return (
        pathname.startsWith("/profile")
        || pathname.startsWith("/users")
        || pathname.startsWith("/purchases")
        || pathname.startsWith("/sales")
    );
}

export function Nav() {
    const [cookies, , removeCookie] = useCookies(["token"]);
    const [profileOpen, setProfileOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [profileUser, setProfileUser] = useState(null);
    const dropdownRef = useRef(null);
    const navigate = useNavigate();
    const location = useLocation();

    const isAuthenticated = Boolean(cookies.token);
    const userId = typeof window !== "undefined" ? window.localStorage.getItem("userID") || "" : "";

    useEffect(() => {
        setProfileOpen(false);
        setMobileMenuOpen(false);
    }, [location.pathname, location.search]);

    useEffect(() => {
        if (!isAuthenticated || !userId) {
            setProfileUser(null);
            return undefined;
        }

        let ignore = false;

        Promise.resolve(apiClient.get(`/users/${userId}/profile`))
            .then((response) => {
                if (!ignore && response?.data?.user) {
                    setProfileUser(response.data.user);
                }
            })
            .catch(() => {
                // Keep graceful fallback monogram if profile fetch fails.
            });

        return () => {
            ignore = true;
        };
    }, [isAuthenticated, userId]);

    useEffect(() => {
        if (!profileOpen) {
            return undefined;
        }

        function handlePointerDown(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setProfileOpen(false);
            }
        }

        function handleKeyDown(event) {
            if (event.key === "Escape") {
                setProfileOpen(false);
            }
        }

        document.addEventListener("mousedown", handlePointerDown);
        document.addEventListener("keydown", handleKeyDown);
        return () => {
            document.removeEventListener("mousedown", handlePointerDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [profileOpen]);

    const handleLogout = () => {
        setProfileOpen(false);
        setMobileMenuOpen(false);
        removeCookie("token", { path: "/" });
        removeCookie("token");
        window.localStorage.removeItem("userID");
        navigate("/");
    };

    const displayName = profileUser?.displayName || profileUser?.username || "Account";
    const avatarInitial = (displayName || "A").slice(0, 1).toUpperCase();
    const exploreActive = isExplorePath(location.pathname);
    const boardsActive = isBoardsPath(location.pathname);
    const uploadActive = location.pathname === "/create";
    const profileActive = isProfilePath(location.pathname);

    return (
        <header className={style.navbar}>
            <div className={style.barRow}>
                <Link className={style.brand} to="/" aria-label="Atlas Gallery home">
                    <span className={style.brandMark} aria-hidden="true">
                        <i className="bx bx-aperture"></i>
                    </span>
                    <span className={style.brandText}>Atlas Gallery</span>
                </Link>

                <nav className={style.primaryNav} aria-label="Main navigation">
                    <Link
                        className={`${style.navLink} ${exploreActive ? style.navLinkActive : ""}`}
                        to="/ExploreContry"
                        aria-current={exploreActive ? "page" : undefined}
                    >
                        Explore
                    </Link>
                    <Link
                        className={`${style.navLink} ${boardsActive ? style.navLinkActive : ""}`}
                        to="/boards"
                        aria-current={boardsActive ? "page" : undefined}
                    >
                        Boards
                    </Link>
                </nav>

                <div className={style.actions}>
                    <Link
                        className={`${style.uploadButton} ${uploadActive ? style.uploadButtonActive : ""}`}
                        to="/create"
                        aria-label="Upload a photo"
                        aria-current={uploadActive ? "page" : undefined}
                    >
                        <i className="bx bx-plus" aria-hidden="true"></i>
                        <span className={style.uploadLabel}>Upload</span>
                    </Link>

                    {isAuthenticated ? (
                        <div className={style.profileMenuWrapper} ref={dropdownRef}>
                            <button
                                type="button"
                                className={`${style.avatarButton} ${profileActive || profileOpen ? style.avatarButtonActive : ""}`}
                                aria-label="Account menu"
                                aria-haspopup="menu"
                                aria-expanded={profileOpen}
                                onClick={() => setProfileOpen((open) => !open)}
                            >
                                {profileUser?.avatarUrl ? (
                                    <img
                                        className={style.avatarImage}
                                        src={profileUser.avatarUrl}
                                        alt=""
                                    />
                                ) : (
                                    <span className={style.avatarFallback} aria-hidden="true">
                                        {avatarInitial}
                                    </span>
                                )}
                                <i
                                    className={`bx bx-chevron-down ${style.chevron} ${profileOpen ? style.chevronOpen : ""}`}
                                    aria-hidden="true"
                                ></i>
                            </button>

                            {profileOpen ? (
                                <div className={style.dropdown} role="menu" aria-label="Account options">
                                    <div className={style.dropdownHeader}>
                                        <span className={style.dropdownName}>{displayName}</span>
                                        {profileUser?.username ? (
                                            <span className={style.dropdownHandle}>@{profileUser.username}</span>
                                        ) : null}
                                    </div>

                                    {userId ? (
                                        <Link
                                            className={style.dropdownItem}
                                            to={`/users/${userId}`}
                                            role="menuitem"
                                            onClick={() => setProfileOpen(false)}
                                        >
                                            <i className="bx bx-user" aria-hidden="true"></i>
                                            <span>Public Profile</span>
                                        </Link>
                                    ) : null}

                                    <Link
                                        className={style.dropdownItem}
                                        to="/profile/edit"
                                        role="menuitem"
                                        onClick={() => setProfileOpen(false)}
                                    >
                                        <i className="bx bx-cog" aria-hidden="true"></i>
                                        <span>Edit Profile</span>
                                    </Link>

                                    <Link
                                        className={style.dropdownItem}
                                        to="/purchases"
                                        role="menuitem"
                                        onClick={() => setProfileOpen(false)}
                                    >
                                        <i className="bx bx-shopping-bag" aria-hidden="true"></i>
                                        <span>My Purchases</span>
                                    </Link>

                                    <Link
                                        className={style.dropdownItem}
                                        to="/sales"
                                        role="menuitem"
                                        onClick={() => setProfileOpen(false)}
                                    >
                                        <i className="bx bx-store-alt" aria-hidden="true"></i>
                                        <span>My Sales</span>
                                    </Link>

                                    <div className={style.dropdownDivider} role="separator"></div>

                                    <button
                                        type="button"
                                        className={`${style.dropdownItem} ${style.logoutItem}`}
                                        role="menuitem"
                                        onClick={handleLogout}
                                    >
                                        <i className="bx bx-log-out" aria-hidden="true"></i>
                                        <span>Logout</span>
                                    </button>
                                </div>
                            ) : null}
                        </div>
                    ) : (
                        <div className={style.authActions}>
                            <Link className={style.ghostLink} to="/Login">Sign In</Link>
                            <Link className={style.outlineLink} to="/Register">Sign Up</Link>
                        </div>
                    )}

                    <button
                        type="button"
                        className={style.mobileToggle}
                        aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                        aria-expanded={mobileMenuOpen}
                        onClick={() => setMobileMenuOpen((open) => !open)}
                    >
                        <i className={`bx ${mobileMenuOpen ? "bx-x" : "bx-menu"}`} aria-hidden="true"></i>
                    </button>
                </div>
            </div>

            {mobileMenuOpen ? (
                <nav className={style.mobileDrawer} aria-label="Mobile navigation">
                    <Link
                        className={`${style.mobileNavLink} ${exploreActive ? style.mobileNavLinkActive : ""}`}
                        to="/ExploreContry"
                        aria-current={exploreActive ? "page" : undefined}
                    >
                        <i className="bx bx-compass" aria-hidden="true"></i>
                        <span>Explore</span>
                    </Link>
                    <Link
                        className={`${style.mobileNavLink} ${boardsActive ? style.mobileNavLinkActive : ""}`}
                        to="/boards"
                        aria-current={boardsActive ? "page" : undefined}
                    >
                        <i className="bx bx-collection" aria-hidden="true"></i>
                        <span>Boards</span>
                    </Link>
                    {!isAuthenticated ? (
                        <div className={style.mobileAuthRow}>
                            <Link className={style.mobileAuthButton} to="/Login">Sign In</Link>
                            <Link className={`${style.mobileAuthButton} ${style.mobileAuthPrimary}`} to="/Register">Sign Up</Link>
                        </div>
                    ) : null}
                </nav>
            ) : null}
        </header>
    );
}
