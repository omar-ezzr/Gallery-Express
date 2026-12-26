import { Link } from "react-router-dom";
import { Nav } from "../nav/nav";
import style from "./not-found.module.css";

export function NotFound() {
    return (
        <div className={style.page}>
            <div className={style.nav}>
                <Nav />
            </div>

            <main className={style.main}>
                <section className={style.card} aria-labelledby="not-found-heading">
                    <span className={style.badge}>404</span>
                    <h1 id="not-found-heading" className={style.title}>Page not found</h1>
                    <p className={style.description}>
                        The page you are looking for does not exist or may have moved on SanpGallery.
                    </p>
                    <div className={style.actions}>
                        <Link className={style.primaryButton} to="/explore">
                            Explore gallery
                        </Link>
                        <Link className={style.secondaryButton} to="/">
                            Go home
                        </Link>
                    </div>
                </section>
            </main>
        </div>
    );
}
