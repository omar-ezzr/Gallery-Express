import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import apiClient, { getApiError, hasAuthToken } from "../api/client";
import { MOROCCAN_CITIES } from "../config/moroccanCities";
import { POST_CATEGORIES } from "../config/postCategories";
import { Nav } from "./nav/nav";
import style from "./create.module.css";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
]);

function formatFileSize(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) {
        return "";
    }
    if (bytes < 1024 * 1024) {
        return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function Create() {
    const [title, setTitle] = useState("");
    const [city, setCity] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState("");
    const [tags, setTags] = useState("");
    const [isForSale, setIsForSale] = useState(false);
    const [price, setPrice] = useState("");
    const [currency, setCurrency] = useState("MAD");
    const [licenseType, setLicenseType] = useState("personal");
    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");
    const [isDragOver, setIsDragOver] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [fieldErrors, setFieldErrors] = useState({});

    const fileInputRef = useRef(null);
    const navigate = useNavigate();

    useEffect(() => {
        if (!selectedFile || typeof URL === "undefined" || typeof URL.createObjectURL !== "function") {
            setPreviewUrl("");
            return undefined;
        }

        const nextUrl = URL.createObjectURL(selectedFile);
        setPreviewUrl(nextUrl);

        return () => {
            if (typeof URL.revokeObjectURL === "function") {
                URL.revokeObjectURL(nextUrl);
            }
        };
    }, [selectedFile]);

    function clearFieldError(name) {
        setFieldErrors((current) => {
            if (!current[name]) {
                return current;
            }
            const next = { ...current };
            delete next[name];
            return next;
        });
    }

    function handleFileSelection(file) {
        if (!file) {
            return;
        }

        if (file.type && !ALLOWED_IMAGE_TYPES.has(file.type)) {
            setFieldErrors((current) => ({
                ...current,
                articleImage: "Please upload a JPG, PNG, WEBP, or GIF image.",
            }));
            return;
        }

        if (file.size > MAX_FILE_SIZE_BYTES) {
            setFieldErrors((current) => ({
                ...current,
                articleImage: "Image size must be 5 MB or less.",
            }));
            return;
        }

        setSelectedFile(file);
        clearFieldError("articleImage");
        setErrorMessage("");
    }

    function handleFileInputChange(event) {
        const file = event.target.files?.[0];
        handleFileSelection(file);
    }

    function handleDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        setIsDragOver(false);

        const file = event.dataTransfer?.files?.[0];
        handleFileSelection(file);
    }

    function handleDragOver(event) {
        event.preventDefault();
        event.stopPropagation();
        if (!isDragOver) {
            setIsDragOver(true);
        }
    }

    function handleDragLeave(event) {
        event.preventDefault();
        event.stopPropagation();
        setIsDragOver(false);
    }

    function removeSelectedFile() {
        setSelectedFile(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    function validateForm() {
        const nextErrors = {};

        if (!title.trim()) {
            nextErrors.title = "Title is required.";
        }
        if (!city) {
            nextErrors.city = "Please select a Moroccan city.";
        }
        if (!category) {
            nextErrors.category = "Please select a category.";
        }
        if (!description.trim()) {
            nextErrors.description = "Description is required.";
        }
        if (!selectedFile) {
            nextErrors.articleImage = "Please select an image to upload.";
        }
        if (isForSale) {
            const numericPrice = Number(price);
            if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
                nextErrors.price = "Enter a price greater than 0 MAD.";
            }
        }

        setFieldErrors(nextErrors);
        return Object.keys(nextErrors).length === 0;
    }

    async function handleSubmit(event) {
        event.preventDefault();

        if (!hasAuthToken()) {
            setErrorMessage("Please sign in before uploading a photo.");
            navigate("/Login?redirect=%2Fcreate");
            return;
        }

        if (!validateForm()) {
            setErrorMessage("Please review the highlighted fields before publishing.");
            return;
        }

        setErrorMessage("");
        setIsSubmitting(true);

        const formData = new FormData();
        formData.append("description", description.trim());
        formData.append("articleImage", selectedFile);
        formData.append("title", title.trim());
        formData.append("city", city);
        formData.append("category", category);
        formData.append("tags", tags);
        formData.append("isForSale", isForSale);
        formData.append("price", isForSale ? price || "0" : "0");
        formData.append("currency", currency);
        formData.append("licenseType", licenseType);

        try {
            await apiClient.post("/createPost", formData);
            setTitle("");
            setCity("");
            setDescription("");
            setCategory("");
            setTags("");
            setSelectedFile(null);
            setIsForSale(false);
            setPrice("");
            setCurrency("MAD");
            setLicenseType("personal");
            navigate("/ExploreContry");
        } catch (error) {
            setErrorMessage(getApiError(error, "Post creation failed"));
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
                <header className={style.header}>
                    <Link className={style.backLink} to="/ExploreContry">
                        <i className="bx bx-arrow-back" aria-hidden="true"></i>
                        <span>Back to Explore</span>
                    </Link>
                    <h1 className={style.title}>Share a photograph</h1>
                    <p className={style.subtitle}>
                        Publish a moment from Morocco to the Atlas Gallery community.
                    </p>
                </header>

                {errorMessage ? (
                    <div className={style.errorBanner} role="alert">
                        <i className="bx bx-error-circle" aria-hidden="true"></i>
                        <span>{errorMessage}</span>
                    </div>
                ) : null}

                <form
                    className={style.formLayout}
                    onSubmit={handleSubmit}
                    encType="multipart/form-data"
                    noValidate
                >
                    <section className={style.panel} aria-labelledby="upload-media-heading">
                        <h2 id="upload-media-heading" className={style.sectionTitle}>Photo</h2>
                        <p className={style.sectionHint}>
                            JPG, PNG, WEBP, or GIF up to 5 MB. Original aspect ratio is preserved.
                        </p>

                        <input
                            ref={fileInputRef}
                            id="articleImage"
                            type="file"
                            name="articleImage"
                            className={style.fileInput}
                            onChange={handleFileInputChange}
                            accept="image/jpeg,image/png,image/webp,image/gif"
                        />

                        {selectedFile ? (
                            <div className={style.previewCard}>
                                {previewUrl ? (
                                    <div className={style.previewFrame}>
                                        <img
                                            className={style.previewImage}
                                            src={previewUrl}
                                            alt={title || selectedFile.name}
                                        />
                                    </div>
                                ) : null}

                                <div className={style.previewMeta}>
                                    <div className={style.previewFileInfo}>
                                        <span className={style.previewFileName}>{selectedFile.name}</span>
                                        <span className={style.previewFileSize}>
                                            {formatFileSize(selectedFile.size)}
                                        </span>
                                    </div>

                                    <div className={style.previewActions}>
                                        <button
                                            type="button"
                                            className={style.previewButton}
                                            onClick={() => fileInputRef.current?.click()}
                                        >
                                            Replace
                                        </button>
                                        <button
                                            type="button"
                                            className={style.removeButton}
                                            onClick={removeSelectedFile}
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ) : (
                            <label
                                htmlFor="articleImage"
                                className={`${style.dropzone} ${isDragOver ? style.dropzoneActive : ""} ${fieldErrors.articleImage ? style.dropzoneError : ""}`}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                            >
                                <span className={style.dropzoneIcon} aria-hidden="true">
                                    <i className="bx bx-cloud-upload"></i>
                                </span>
                                <span className={style.dropzoneHeading}>
                                    Drag and drop your photo here
                                </span>
                                <span className={style.dropzoneSubtext}>
                                    or click to browse from your device
                                </span>
                                <span className={style.dropzoneCta}>Choose image</span>
                            </label>
                        )}

                        {fieldErrors.articleImage ? (
                            <p className={style.fieldError} role="alert">{fieldErrors.articleImage}</p>
                        ) : null}
                    </section>

                    <section className={style.panel} aria-labelledby="upload-details-heading">
                        <h2 id="upload-details-heading" className={style.sectionTitle}>Details</h2>
                        <p className={style.sectionHint}>
                            Help photographers and travelers discover your work.
                        </p>

                        <div className={style.fields}>
                            <div className={style.field}>
                                <div className={style.labelRow}>
                                    <label htmlFor="create-title" className={style.label}>Title</label>
                                    <span className={style.charCount}>{title.length}/120</span>
                                </div>
                                <input
                                    id="create-title"
                                    type="text"
                                    className={`${style.control} ${fieldErrors.title ? style.controlError : ""}`}
                                    value={title}
                                    onChange={(event) => {
                                        setTitle(event.target.value);
                                        clearFieldError("title");
                                    }}
                                    maxLength={120}
                                    placeholder="Blue hour over Hassan Tower"
                                    aria-invalid={Boolean(fieldErrors.title)}
                                    required
                                />
                                {fieldErrors.title ? (
                                    <p className={style.fieldError}>{fieldErrors.title}</p>
                                ) : null}
                            </div>

                            <div className={style.fieldRow}>
                                <div className={style.field}>
                                    <label htmlFor="create-city" className={style.label}>City</label>
                                    <select
                                        id="create-city"
                                        className={`${style.control} ${fieldErrors.city ? style.controlError : ""}`}
                                        value={city}
                                        onChange={(event) => {
                                            setCity(event.target.value);
                                            clearFieldError("city");
                                        }}
                                        aria-invalid={Boolean(fieldErrors.city)}
                                        required
                                    >
                                        <option value="">Select a city</option>
                                        {MOROCCAN_CITIES.map((item) => (
                                            <option key={item.value} value={item.value}>
                                                {item.label}
                                            </option>
                                        ))}
                                    </select>
                                    {fieldErrors.city ? (
                                        <p className={style.fieldError}>{fieldErrors.city}</p>
                                    ) : null}
                                </div>

                                <div className={style.field}>
                                    <label htmlFor="create-category" className={style.label}>Category</label>
                                    <select
                                        id="create-category"
                                        className={`${style.control} ${fieldErrors.category ? style.controlError : ""}`}
                                        value={category}
                                        onChange={(event) => {
                                            setCategory(event.target.value);
                                            clearFieldError("category");
                                        }}
                                        aria-invalid={Boolean(fieldErrors.category)}
                                        required
                                    >
                                        <option value="">Select a category</option>
                                        {POST_CATEGORIES.map((item) => (
                                            <option key={item} value={item}>
                                                {item}
                                            </option>
                                        ))}
                                    </select>
                                    {fieldErrors.category ? (
                                        <p className={style.fieldError}>{fieldErrors.category}</p>
                                    ) : null}
                                </div>
                            </div>

                            <div className={style.field}>
                                <label htmlFor="create-tags" className={style.label}>Tags</label>
                                <input
                                    id="create-tags"
                                    type="text"
                                    className={style.control}
                                    value={tags}
                                    onChange={(event) => setTags(event.target.value)}
                                    maxLength={180}
                                    placeholder="sunset, medina, sahara"
                                />
                                <span className={style.fieldNote}>
                                    Separate tags with commas. Leading # is okay.
                                </span>
                            </div>

                            <div className={style.field}>
                                <div className={style.labelRow}>
                                    <label htmlFor="create-description" className={style.label}>Description</label>
                                    <span className={style.charCount}>{description.length}/1000</span>
                                </div>
                                <textarea
                                    id="create-description"
                                    className={`${style.textarea} ${fieldErrors.description ? style.controlError : ""}`}
                                    value={description}
                                    onChange={(event) => {
                                        setDescription(event.target.value);
                                        clearFieldError("description");
                                    }}
                                    maxLength={1000}
                                    rows={4}
                                    placeholder="Share the story, lighting, or location behind this photograph..."
                                    aria-invalid={Boolean(fieldErrors.description)}
                                    required
                                />
                                {fieldErrors.description ? (
                                    <p className={style.fieldError}>{fieldErrors.description}</p>
                                ) : null}
                            </div>

                            <div className={style.marketplacePanel}>
                                <label className={style.toggleRow}>
                                    <input
                                        type="checkbox"
                                        className={style.checkbox}
                                        checked={isForSale}
                                        onChange={(event) => {
                                            setIsForSale(event.target.checked);
                                            clearFieldError("price");
                                        }}
                                    />
                                    <span className={style.toggleCopy}>
                                        <span className={style.toggleTitle}>Sell original full-resolution file</span>
                                        <span className={style.toggleHint}>
                                            Enable this to let buyers purchase a licence for the protected original download.
                                        </span>
                                    </span>
                                </label>

                                {isForSale ? (
                                    <div className={style.saleGrid}>
                                        <div className={style.field}>
                                            <label htmlFor="create-price" className={style.label}>Price</label>
                                            <input
                                                id="create-price"
                                                type="number"
                                                min="1"
                                                step="1"
                                                className={`${style.control} ${fieldErrors.price ? style.controlError : ""}`}
                                                value={price}
                                                onChange={(event) => {
                                                    setPrice(event.target.value);
                                                    clearFieldError("price");
                                                }}
                                                placeholder="150"
                                                aria-invalid={Boolean(fieldErrors.price)}
                                                required
                                            />
                                            {fieldErrors.price ? (
                                                <p className={style.fieldError}>{fieldErrors.price}</p>
                                            ) : null}
                                        </div>

                                        <div className={style.field}>
                                            <label htmlFor="create-currency" className={style.label}>Currency</label>
                                            <select
                                                id="create-currency"
                                                className={style.control}
                                                value={currency}
                                                onChange={(event) => setCurrency(event.target.value)}
                                            >
                                                <option value="MAD">MAD</option>
                                            </select>
                                        </div>

                                        <div className={style.field}>
                                            <label htmlFor="create-license" className={style.label}>License</label>
                                            <select
                                                id="create-license"
                                                className={style.control}
                                                value={licenseType}
                                                onChange={(event) => setLicenseType(event.target.value)}
                                            >
                                                <option value="personal">Personal</option>
                                                <option value="commercial">Commercial</option>
                                            </select>
                                        </div>
                                    </div>
                                ) : null}
                            </div>

                            <div className={style.actions}>
                                <Link className={style.cancelLink} to="/ExploreContry">
                                    Cancel
                                </Link>
                                <button
                                    type="submit"
                                    className={style.submitButton}
                                    disabled={isSubmitting}
                                >
                                    {isSubmitting ? "Publishing..." : "Publish photo"}
                                </button>
                            </div>
                        </div>
                    </section>
                </form>
            </main>
        </div>
    );
}

export default Create;
