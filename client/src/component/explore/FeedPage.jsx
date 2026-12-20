import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { POST_CATEGORIES } from "../../config/postCategories";
import { EXPLORE_CITY_FILTERS as CITY_FILTERS } from "../../config/moroccanCities";
import { Nav } from "../nav/nav";
import { PostGrid } from "./PostGrid";
import style from "./feed-page.module.css";

const SORT_LABELS = {
    newest: "Newest",
    oldest: "Oldest",
    mostLiked: "Most liked",
};

function normalizeSortParam(rawSort) {
    if (rawSort === "mostFavorited" || rawSort === "mostLiked") {
        return "mostLiked";
    }
    if (rawSort === "oldest") {
        return "oldest";
    }
    return "newest";
}

export function FeedPage({
    city,
    title = "Discover Morocco.",
    description = "Explore beautiful places through the eyes of local photographers.",
    showSearch = true,
}) {
    const [searchParams, setSearchParams] = useSearchParams();
    const [search, setSearch] = useState(searchParams.get("search") || "");
    const [debouncedSearch, setDebouncedSearch] = useState((searchParams.get("search") || "").trim());
    const [selectedCity, setSelectedCity] = useState(city || searchParams.get("city") || "");
    const [category, setCategory] = useState(searchParams.get("category") || "");
    const [tags, setTags] = useState(searchParams.get("tags") || "");
    const [creator, setCreator] = useState(searchParams.get("creator") || "");
    const [sort, setSort] = useState(() => normalizeSortParam(searchParams.get("sort")));
    const [filtersOpen, setFiltersOpen] = useState(false);

    useEffect(() => {
        if (city) {
            setSelectedCity(city);
        }
    }, [city]);

    useEffect(() => {
        const timeoutId = window.setTimeout(() => {
            setDebouncedSearch(search.trim());
        }, 300);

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
        setDebouncedSearch("");
        if (!city) {
            setSelectedCity("");
        }
        setCategory("");
        setTags("");
        setCreator("");
        setSort("newest");
    }

    const advancedFilterCount = [
        Boolean(category),
        Boolean(tags.trim()),
        Boolean(creator.trim()),
        sort !== "newest",
    ].filter(Boolean).length;

    const hasAnyActiveFilter = Boolean(
        search.trim()
        || (!city && selectedCity)
        || advancedFilterCount > 0
    );

    const activeChips = [];
    if (category) {
        activeChips.push({ key: "category", label: `Category: ${category}`, onClear: () => setCategory("") });
    }
    if (tags.trim()) {
        activeChips.push({ key: "tags", label: `Tags: ${tags.trim()}`, onClear: () => setTags("") });
    }
    if (creator.trim()) {
        activeChips.push({ key: "creator", label: `Creator: ${creator.trim()}`, onClear: () => setCreator("") });
    }
    if (sort !== "newest") {
        activeChips.push({ key: "sort", label: `Sort: ${SORT_LABELS[sort] || sort}`, onClear: () => setSort("newest") });
    }

    return (
        <div className={style.page}>
            <div className={style.nav}>
                <Nav />
            </div>

            <main className={style.main}>
                <section className={style.intro} aria-labelledby="explore-heading">
                    <div className={style.introInner}>
                        <h1 id="explore-heading" className={style.introTitle}>{title}</h1>
                        <p className={style.introSubtitle}>{description}</p>
                    </div>
                </section>

                <section className={style.toolbar} aria-label="Search and filters">
                    <div className={style.searchRow}>
                        {showSearch ? (
                            <div className={style.searchBar}>
                                <span className={style.searchIcon} aria-hidden="true">
                                    <i className="bx bx-search"></i>
                                </span>
                                <label htmlFor="explore-search-input" className={style.visuallyHidden}>
                                    Search photos by title, city, category, or tags
                                </label>
                                <input
                                    id="explore-search-input"
                                    type="search"
                                    className={style.searchInput}
                                    placeholder="Search by title, city, category, or tags..."
                                    value={search}
                                    onChange={(event) => setSearch(event.target.value)}
                                />
                                {search ? (
                                    <button
                                        type="button"
                                        className={style.clearSearchButton}
                                        aria-label="Clear search"
                                        onClick={() => {
                                            setSearch("");
                                            setDebouncedSearch("");
                                        }}
                                    >
                                        <i className="bx bx-x" aria-hidden="true"></i>
                                    </button>
                                ) : null}
                            </div>
                        ) : null}

                        <button
                            type="button"
                            className={`${style.filtersToggle} ${filtersOpen || advancedFilterCount > 0 ? style.filtersToggleActive : ""}`}
                            aria-expanded={filtersOpen}
                            aria-controls="advanced-filters-panel"
                            onClick={() => setFiltersOpen((current) => !current)}
                        >
                            <i className="bx bx-slider-alt" aria-hidden="true"></i>
                            <span>Filters</span>
                            {advancedFilterCount > 0 ? (
                                <span className={style.filterCountBadge} aria-label={`${advancedFilterCount} active filters`}>
                                    {advancedFilterCount}
                                </span>
                            ) : null}
                        </button>
                    </div>

                    <div className={style.cityBar}>
                        <div className={style.filterPills} role="group" aria-label="Filter by city">
                            {CITY_FILTERS.map((filter) => {
                                const isActive = selectedCity === filter.value;
                                return (
                                    <button
                                        key={filter.label}
                                        type="button"
                                        className={`${style.filterPill} ${isActive ? style.activeFilter : ""}`}
                                        aria-pressed={isActive}
                                        onClick={() => setSelectedCity(filter.value)}
                                    >
                                        {filter.label}
                                    </button>
                                );
                            })}
                        </div>

                        {hasAnyActiveFilter ? (
                            <button
                                type="button"
                                className={style.inlineReset}
                                onClick={resetFilters}
                            >
                                Reset filters
                            </button>
                        ) : null}
                    </div>

                    {filtersOpen ? (
                        <div id="advanced-filters-panel" className={style.advancedPanel}>
                            <div className={style.advancedGrid}>
                                <label className={style.field}>
                                    <span className={style.fieldLabel}>Category</span>
                                    <select
                                        className={style.fieldControl}
                                        value={category}
                                        onChange={(event) => setCategory(event.target.value)}
                                    >
                                        <option value="">All categories</option>
                                        {POST_CATEGORIES.map((item) => (
                                            <option key={item} value={item}>{item}</option>
                                        ))}
                                    </select>
                                </label>

                                <label className={style.field}>
                                    <span className={style.fieldLabel}>Tags</span>
                                    <input
                                        type="text"
                                        className={style.fieldControl}
                                        value={tags}
                                        onChange={(event) => setTags(event.target.value)}
                                        placeholder="sunset, medina, coast"
                                    />
                                </label>

                                <label className={style.field}>
                                    <span className={style.fieldLabel}>Creator</span>
                                    <input
                                        type="text"
                                        className={style.fieldControl}
                                        value={creator}
                                        onChange={(event) => setCreator(event.target.value)}
                                        placeholder="Photographer username"
                                    />
                                </label>

                                <label className={style.field}>
                                    <span className={style.fieldLabel}>Sort by</span>
                                    <select
                                        className={style.fieldControl}
                                        value={sort}
                                        onChange={(event) => setSort(event.target.value)}
                                    >
                                        <option value="newest">Newest</option>
                                        <option value="oldest">Oldest</option>
                                        <option value="mostLiked">Most liked</option>
                                    </select>
                                </label>
                            </div>

                            <div className={style.advancedFooter}>
                                <button
                                    type="button"
                                    className={style.resetButton}
                                    onClick={resetFilters}
                                    disabled={!hasAnyActiveFilter}
                                >
                                    Reset filters
                                </button>
                                <button
                                    type="button"
                                    className={style.doneButton}
                                    onClick={() => setFiltersOpen(false)}
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    ) : null}

                    {activeChips.length > 0 ? (
                        <div className={style.activeChips} aria-label="Active filters">
                            {activeChips.map((chip) => (
                                <span key={chip.key} className={style.activeChip}>
                                    <span>{chip.label}</span>
                                    <button
                                        type="button"
                                        className={style.chipRemove}
                                        aria-label={`Remove ${chip.label}`}
                                        onClick={chip.onClear}
                                    >
                                        <i className="bx bx-x" aria-hidden="true"></i>
                                    </button>
                                </span>
                            ))}
                        </div>
                    ) : null}
                </section>

                <PostGrid
                    city={selectedCity}
                    search={debouncedSearch}
                    category={category}
                    tags={tags}
                    creator={creator}
                    sort={sort}
                    onResetFilters={hasAnyActiveFilter ? resetFilters : undefined}
                />
            </main>
        </div>
    );
}
