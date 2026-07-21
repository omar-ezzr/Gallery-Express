import { Link } from "react-router-dom";
import { Nav } from "../nav/nav";
import { PostGrid } from "./PostGrid";
import style from "./feed-page.module.css";
import { useEffect, useState } from "react";

const CITY_FILTERS = [
    { label: "All", value: "" },
    { label: "Rabat", value: "Rabat" },
    { label: "Casablanca", value: "Casa" },
    { label: "Marrakech", value: "Marakkech" },
];

export function FeedPage({
    city,
    title = "Explore Morocco",
    description = "Discover photography from Moroccan cities, architecture, streets, and everyday travel moments.",
    showSearch = true,
}) {
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [selectedCity, setSelectedCity] = useState(city || "");

    useEffect(() => {
        setSelectedCity(city || "");
    }, [city]);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            setDebouncedSearch(search.trim());
        }, 350);

        return () => window.clearTimeout(timeoutId);
    }, [search]);

    return (
        <div className={style.page}>
            <div className={style.nav}>
                <Nav />
            </div>

            <main className={style.main}>
                <section className={style.hero}>
                    <div className={style.heroCopy}>
                        <p className={style.eyebrow}>Visual discovery</p>
                        <h1 className={style.title}>{title}</h1>
                        <p className={style.description}>{description}</p>
                    </div>
                    <Link className={style.primaryAction} to="/create">Upload photo</Link>
                </section>

                <section className={style.toolbar} aria-label="Explore filters">
                    {showSearch ? (
                        <label className={style.searchBar}>
                            <span className={style.searchIcon} aria-hidden="true">
                                <i className="bx bx-search"></i>
                            </span>
                            <span className={style.visuallyHidden}>Search posts</span>
                            <input
                                type="search"
                                className={style.searchInput}
                                placeholder="Search places, descriptions, or creators"
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                            />
                        </label>
                    ) : null}

                    <div className={style.filterPills} aria-label="City filters">
                        {CITY_FILTERS.map((filter) => (
                            <button
                                key={filter.label}
                                type="button"
                                className={`${style.filterPill} ${selectedCity === filter.value ? style.activeFilter : ""}`}
                                onClick={() => setSelectedCity(filter.value)}
                            >
                                {filter.label}
                            </button>
                        ))}
                    </div>
                </section>

                <PostGrid city={selectedCity} search={debouncedSearch} />
            </main>
        </div>
    );
}
