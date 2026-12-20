import { useState } from "react";
import { useCookies } from "react-cookie";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { Nav } from "../nav/nav";
import style from "./auth.module.css";

export function SingIn() {
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams] = useSearchParams();
    const [, setCookie] = useCookies(["token"]);

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    const registeredMessage = location.state?.registeredMessage || "";

    function clearFieldError(field) {
        setFieldErrors((current) => {
            if (!current[field]) {
                return current;
            }
            const next = { ...current };
            delete next[field];
            return next;
        });
    }

    function validateForm() {
        const nextErrors = {};

        if (!username.trim()) {
            nextErrors.username = "Username is required.";
        }
        if (!password) {
            nextErrors.password = "Password is required.";
        }

        setFieldErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setErrorMessage("");

        if (!validateForm()) {
            return;
        }

        setIsSubmitting(true);

        try {
            const response = await apiClient.post("/login", {
                username: username.trim(),
                password,
            });

            const token = response?.data?.token;
            const userId = response?.data?.userId;

            if (!token) {
                setErrorMessage(response?.data?.message || "Login failed.");
                return;
            }

            setCookie("token", token, { path: "/" });
            if (userId) {
                window.localStorage.setItem("userID", userId);
            }

            navigate(searchParams.get("redirect") || "/");
        } catch (error) {
            setErrorMessage(getApiError(error, "Invalid username or password."));
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className={style.page}>
            <div className={style.nav}>
                <Nav />
            </div>

            <main className={style.main}>
                <div className={style.authCard}>
                    <aside className={style.showcase} aria-label="Atlas Gallery overview">
                        <div className={style.showcaseBadge}>
                            <i className="bx bx-aperture" aria-hidden="true"></i>
                            <span>Atlas Gallery</span>
                        </div>

                        <div className={style.showcaseBody}>
                            <h2 className={style.showcaseTitle}>
                                Welcome back to Morocco in focus.
                            </h2>
                            <p className={style.showcaseText}>
                                Sign in to curate your boards, publish new photography, and manage your licensed downloads.
                            </p>

                            <ul className={style.showcaseHighlights}>
                                <li className={style.showcaseHighlight}>
                                    <i className="bx bx-camera" aria-hidden="true"></i>
                                    <span>Share stories from Tangier to the Sahara</span>
                                </li>
                                <li className={style.showcaseHighlight}>
                                    <i className="bx bx-collection" aria-hidden="true"></i>
                                    <span>Save favourites into custom visual boards</span>
                                </li>
                                <li className={style.showcaseHighlight}>
                                    <i className="bx bx-shield-quarter" aria-hidden="true"></i>
                                    <span>License and protect full-resolution originals</span>
                                </li>
                            </ul>
                        </div>
                    </aside>

                    <section className={style.formPanel} aria-labelledby="login-heading">
                        <header className={style.formHeader}>
                            <Link className={style.backLink} to="/ExploreContry">
                                <i className="bx bx-arrow-back" aria-hidden="true"></i>
                                <span>Back to Explore</span>
                            </Link>
                            <h1 id="login-heading" className={style.title}>Sign in</h1>
                            <p className={style.subtitle}>
                                Enter your username and password to access your account.
                            </p>
                        </header>

                        {registeredMessage && !errorMessage ? (
                            <div className={style.successBanner} role="status">
                                <i className="bx bx-check-circle" aria-hidden="true"></i>
                                <span>{registeredMessage}</span>
                            </div>
                        ) : null}

                        {errorMessage ? (
                            <div className={style.errorBanner} role="alert">
                                <i className="bx bx-error-circle" aria-hidden="true"></i>
                                <span>{errorMessage}</span>
                            </div>
                        ) : null}

                        <form className={style.form} onSubmit={handleSubmit} noValidate>
                            <div className={style.field}>
                                <label htmlFor="login-username" className={style.label}>
                                    Username
                                </label>
                                <input
                                    id="login-username"
                                    name="username"
                                    type="text"
                                    autoComplete="username"
                                    className={`${style.control} ${fieldErrors.username ? style.controlError : ""}`}
                                    value={username}
                                    onChange={(event) => {
                                        setUsername(event.target.value);
                                        clearFieldError("username");
                                    }}
                                    placeholder="your-username"
                                    aria-invalid={Boolean(fieldErrors.username)}
                                    aria-describedby={fieldErrors.username ? "login-username-error" : undefined}
                                    required
                                />
                                {fieldErrors.username ? (
                                    <p id="login-username-error" className={style.fieldError}>
                                        {fieldErrors.username}
                                    </p>
                                ) : null}
                            </div>

                            <div className={style.field}>
                                <label htmlFor="login-password" className={style.label}>
                                    Password
                                </label>
                                <div className={style.passwordWrapper}>
                                    <input
                                        id="login-password"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="current-password"
                                        className={`${style.control} ${style.passwordControl} ${fieldErrors.password ? style.controlError : ""}`}
                                        value={password}
                                        onChange={(event) => {
                                            setPassword(event.target.value);
                                            clearFieldError("password");
                                        }}
                                        placeholder="Enter your password"
                                        aria-invalid={Boolean(fieldErrors.password)}
                                        aria-describedby={fieldErrors.password ? "login-password-error" : undefined}
                                        required
                                    />
                                    <button
                                        type="button"
                                        className={style.passwordToggle}
                                        aria-label={showPassword ? "Hide password" : "Show password"}
                                        aria-pressed={showPassword}
                                        onClick={() => setShowPassword((visible) => !visible)}
                                    >
                                        <i
                                            className={`bx ${showPassword ? "bx-hide" : "bx-show"}`}
                                            aria-hidden="true"
                                        ></i>
                                    </button>
                                </div>
                                {fieldErrors.password ? (
                                    <p id="login-password-error" className={style.fieldError}>
                                        {fieldErrors.password}
                                    </p>
                                ) : null}
                            </div>

                            <button
                                type="submit"
                                className={style.submitButton}
                                disabled={isSubmitting}
                                aria-busy={isSubmitting}
                            >
                                {isSubmitting ? "Signing in..." : "Sign in"}
                            </button>
                        </form>

                        <footer className={style.footer}>
                            <span>New to Atlas Gallery?</span>
                            <Link className={style.switchLink} to="/Register">
                                Create an account
                            </Link>
                        </footer>
                    </section>
                </div>
            </main>
        </div>
    );
}
