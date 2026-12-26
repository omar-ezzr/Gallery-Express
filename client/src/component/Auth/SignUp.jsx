import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient, { getApiError } from "../../api/client";
import { Nav } from "../nav/nav";
import style from "./auth.module.css";

const MIN_PASSWORD_LENGTH = 6;

export function SignUp() {
    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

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
        } else if (password.length < MIN_PASSWORD_LENGTH) {
            nextErrors.password = `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
        }
        if (!confirmPassword) {
            nextErrors.confirmPassword = "Please confirm your password.";
        } else if (password && confirmPassword !== password) {
            nextErrors.confirmPassword = "Passwords do not match.";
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
            const response = await apiClient.post("/register", {
                username: username.trim(),
                password,
            });

            navigate("/Login", {
                state: {
                    registeredMessage:
                        response?.data?.message || "Account created successfully. Please sign in.",
                },
            });
        } catch (error) {
            setErrorMessage(getApiError(error, "Registration failed. Please try again."));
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
                    <aside className={style.showcase} aria-label="SanpGallery community">
                        <div className={style.showcaseBadge}>
                            <i className="bx bx-aperture" aria-hidden="true"></i>
                            <span>SanpGallery</span>
                        </div>

                        <div className={style.showcaseBody}>
                            <h2 className={style.showcaseTitle}>
                                Join the Moroccan photography community.
                            </h2>
                            <p className={style.showcaseText}>
                                Create your account to upload photographs, organize inspiration boards, and connect with photographers across Morocco.
                            </p>

                            <ul className={style.showcaseHighlights}>
                                <li className={style.showcaseHighlight}>
                                    <i className="bx bx-upload" aria-hidden="true"></i>
                                    <span>Publish high-resolution Moroccan photography</span>
                                </li>
                                <li className={style.showcaseHighlight}>
                                    <i className="bx bx-map-pin" aria-hidden="true"></i>
                                    <span>Tag cities from Chefchaouen to Essaouira</span>
                                </li>
                                <li className={style.showcaseHighlight}>
                                    <i className="bx bx-store-alt" aria-hidden="true"></i>
                                    <span>Offer personal or commercial photo licences</span>
                                </li>
                            </ul>
                        </div>
                    </aside>

                    <section className={style.formPanel} aria-labelledby="register-heading">
                        <header className={style.formHeader}>
                            <Link className={style.backLink} to="/explore">
                                <i className="bx bx-arrow-back" aria-hidden="true"></i>
                                <span>Back to Explore</span>
                            </Link>
                            <h1 id="register-heading" className={style.title}>Create an account</h1>
                            <p className={style.subtitle}>
                                Pick a username and password to start sharing on SanpGallery.
                            </p>
                        </header>

                        {errorMessage ? (
                            <div className={style.errorBanner} role="alert">
                                <i className="bx bx-error-circle" aria-hidden="true"></i>
                                <span>{errorMessage}</span>
                            </div>
                        ) : null}

                        <form className={style.form} onSubmit={handleSubmit} noValidate>
                            <div className={style.field}>
                                <label htmlFor="register-username" className={style.label}>
                                    Username
                                </label>
                                <input
                                    id="register-username"
                                    name="username"
                                    type="text"
                                    autoComplete="username"
                                    maxLength={80}
                                    className={`${style.control} ${fieldErrors.username ? style.controlError : ""}`}
                                    value={username}
                                    onChange={(event) => {
                                        setUsername(event.target.value);
                                        clearFieldError("username");
                                    }}
                                    placeholder="sanp_photographer"
                                    aria-invalid={Boolean(fieldErrors.username)}
                                    aria-describedby={fieldErrors.username ? "register-username-error" : undefined}
                                    required
                                />
                                {fieldErrors.username ? (
                                    <p id="register-username-error" className={style.fieldError}>
                                        {fieldErrors.username}
                                    </p>
                                ) : null}
                            </div>

                            <div className={style.field}>
                                <label htmlFor="register-password" className={style.label}>
                                    Password
                                </label>
                                <div className={style.passwordWrapper}>
                                    <input
                                        id="register-password"
                                        name="password"
                                        type={showPassword ? "text" : "password"}
                                        autoComplete="new-password"
                                        maxLength={256}
                                        className={`${style.control} ${style.passwordControl} ${fieldErrors.password ? style.controlError : ""}`}
                                        value={password}
                                        onChange={(event) => {
                                            setPassword(event.target.value);
                                            clearFieldError("password");
                                            clearFieldError("confirmPassword");
                                        }}
                                        placeholder="At least 6 characters"
                                        aria-invalid={Boolean(fieldErrors.password)}
                                        aria-describedby={
                                            fieldErrors.password
                                                ? "register-password-error"
                                                : "register-password-hint"
                                        }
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
                                    <p id="register-password-error" className={style.fieldError}>
                                        {fieldErrors.password}
                                    </p>
                                ) : (
                                    <span id="register-password-hint" className={style.fieldHint}>
                                        Use at least 6 characters. We never share your password.
                                    </span>
                                )}
                            </div>

                            <div className={style.field}>
                                <label htmlFor="register-confirm-password" className={style.label}>
                                    Confirm password
                                </label>
                                <div className={style.passwordWrapper}>
                                    <input
                                        id="register-confirm-password"
                                        name="confirmPassword"
                                        type={showConfirmPassword ? "text" : "password"}
                                        autoComplete="new-password"
                                        maxLength={256}
                                        className={`${style.control} ${style.passwordControl} ${fieldErrors.confirmPassword ? style.controlError : ""}`}
                                        value={confirmPassword}
                                        onChange={(event) => {
                                            setConfirmPassword(event.target.value);
                                            clearFieldError("confirmPassword");
                                        }}
                                        placeholder="Re-enter your password"
                                        aria-invalid={Boolean(fieldErrors.confirmPassword)}
                                        aria-describedby={
                                            fieldErrors.confirmPassword
                                                ? "register-confirm-password-error"
                                                : undefined
                                        }
                                        required
                                    />
                                    <button
                                        type="button"
                                        className={style.passwordToggle}
                                        aria-label={
                                            showConfirmPassword
                                                ? "Hide confirm password"
                                                : "Show confirm password"
                                        }
                                        aria-pressed={showConfirmPassword}
                                        onClick={() => setShowConfirmPassword((visible) => !visible)}
                                    >
                                        <i
                                            className={`bx ${showConfirmPassword ? "bx-hide" : "bx-show"}`}
                                            aria-hidden="true"
                                        ></i>
                                    </button>
                                </div>
                                {fieldErrors.confirmPassword ? (
                                    <p id="register-confirm-password-error" className={style.fieldError}>
                                        {fieldErrors.confirmPassword}
                                    </p>
                                ) : null}
                            </div>

                            <button
                                type="submit"
                                className={style.submitButton}
                                disabled={isSubmitting}
                                aria-busy={isSubmitting}
                            >
                                {isSubmitting ? "Creating account..." : "Create account"}
                            </button>
                        </form>

                        <footer className={style.footer}>
                            <span>Already have an account?</span>
                            <Link className={style.switchLink} to="/Login">
                                Sign in
                            </Link>
                            <span> · </span>
                            <Link className={style.switchLink} to="/terms">Terms</Link>
                            <span> · </span>
                            <Link className={style.switchLink} to="/privacy">Privacy</Link>
                        </footer>
                    </section>
                </div>
            </main>
        </div>
    );
}
