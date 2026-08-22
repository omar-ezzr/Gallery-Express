import { useSearchParams } from "react-router-dom";
import { Nav } from "../nav/nav";
import { PostGrid } from "./PostGrid";
import style from "./feed-page.module.css";
import { useEffect, useState } from "react";
import { POST_CATEGORIES } from "../../config/postCategories";

const CITY_FILTERS = [
    { label: "All", value: "" },
    { label: "Rabat", value: "Rabat" },
    { label: "Casablanca", value: "Casa" },
    { label: "Marrakech", value: "Marakkech" },
];

export function FeedPage({
    city,
    showSearch = true,
}) {
    const [searchParams, setSearchParams] = useSearchParams();
    const [search, setSearch] = useState(searchParams.get("search") || "");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [selectedCity, setSelectedCity] = useState(city || searchParams.get("city") || "");
    const [category, setCategory] = useState(searchParams.get("category") || "");
    const [tags, setTags] = useState(searchParams.get("tags") || "");
    const [creator, setCreator] = useState(searchParams.get("creator") || "");
    const [sort, setSort] = useState(searchParams.get("sort") || "newest");
    const [showMobileFilters, setShowMobileFilters] = useState(false);

    useEffect(() => {
        if (city) {
            setSelectedCity(city);
        }
    }, [city]);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            setDebouncedSearch(search.trim());
        }, 350);

        return () => window.clearTimeout(timeoutId);
    }, [search]);

    useEffect(() => {
        const nextParams = new URLSearchParams();

        if (debouncedSearch) nextParams.set("search", debouncedSearch);
        if (selectedCity && !city) nextParams.set("city", selectedCity);
        if (category) nextParams.set("category", category);
        if (tags.trim()) nextParams.set("tags", tags.trim());
        if (creator.trim()) nextParams.set("creator", creator.trim());
        if (sort && sort !== "newest") nextParams.set("sort", sort);

        setSearchParams(nextParams, { replace: true });
    }, [debouncedSearch, selectedCity, category, tags, creator, sort, city, setSearchParams]);

    function resetFilters() {
        setSearch("");
        if (!city) {
            setSelectedCity("");
        }
        setCategory("");
        setTags("");
        setCreator("");
        setSort("newest");
    }

    return (
        <div className={style.page}>
            <div className={style.nav}>
                <Nav />
            </div>

            <main className={style.main}>
                <section className={style.toolbar} aria-label="Explore filters">
                    <div className={style.filterGrid}>
                        {showSearch ? (
                            <label className={style.searchBar}>
                                <span className={style.searchIcon} aria-hidden="true">
                                    <i className="bx bx-search"></i>
                                </span>
                                <span className={style.visuallyHidden}>Search posts</span>
                                <input
                                    type="search"
                                    className={style.searchInput}
                                    placeholder="Search title, city, category, tags"
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                />
                            </label>
                        ) : null}

                        <button
                            type="button"
                            className={style.mobileFilterButton}
                            aria-expanded={showMobileFilters}
                            onClick={() => setShowMobileFilters((current) => !current)}
                        >
                            Filters
                        </button>

                        <label className={`${style.compactField} ${style.secondaryFilter} ${showMobileFilters ? style.mobileFilterOpen : ""}`}>
                            <span>Category</span>
                            <select value={category} onChange={(event) => setCategory(event.target.value)}>
                                <option value="">All categories</option>
                                {POST_CATEGORIES.map((item) => (
                                    <option key={item} value={item}>{item}</option>
                                ))}
                            </select>
                        </label>

                        <label className={`${style.compactField} ${style.secondaryFilter} ${showMobileFilters ? style.mobileFilterOpen : ""}`}>
                            <span>Tags</span>
                            <input
                                value={tags}
                                onChange={(event) => setTags(event.target.value)}
                                placeholder="sunset,morocco"
                            />
                        </label>

                        <label className={`${style.compactField} ${style.secondaryFilter} ${showMobileFilters ? style.mobileFilterOpen : ""}`}>
                            <span>Creator</span>
                            <input
                                value={creator}
                                onChange={(event) => setCreator(event.target.value)}
                                placeholder="omar"
                            />
                        </label>

                        <label className={`${style.compactField} ${style.secondaryFilter} ${showMobileFilters ? style.mobileFilterOpen : ""}`}>
                            <span>Sort</span>
                            <select value={sort} onChange={(event) => setSort(event.target.value)}>
                                <option value="newest">Newest</option>
                                <option value="oldest">Oldest</option>
                                <option value="mostFavorited">Most favorited</option>
                                <option value="mostSaved">Most saved</option>
                            </select>
                        </label>

                        <button type="button" className={`${style.resetButton} ${style.secondaryFilter} ${showMobileFilters ? style.mobileFilterOpen : ""}`} onClick={resetFilters}>
                            Reset
                        </button>
                    </div>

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

                <PostGrid
                    city={selectedCity}
                    search={debouncedSearch}
                    category={category}
                    tags={tags}
                    creator={creator}
                    sort={sort}
                />
            </main>
        </div>
    );
}
