import { Link } from "react-router-dom";
import { Nav } from "../nav/nav";
import style from "./legal.module.css";

export function LegalFooter() {
    return (
        <footer className={style.footer} aria-label="Legal and policy links">
            <span>© {new Date().getFullYear()} SanpGallery</span>
            <Link className={style.footerLink} to="/terms">Terms of Service</Link>
            <Link className={style.footerLink} to="/privacy">Privacy Policy</Link>
            <Link className={style.footerLink} to="/licence">Photo Licence Terms</Link>
        </footer>
    );
}

function LegalDocument({ eyebrow, title, sections }) {
    return (
        <div className={style.page}>
            <div className={style.nav}>
                <Nav />
            </div>

            <main className={style.container}>
                <article className={style.card}>
                    <p className={style.eyebrow}>{eyebrow}</p>
                    <h1 className={style.title}>{title}</h1>
                    {sections.map((section) => (
                        <section key={section.heading} className={style.section}>
                            <h2 className={style.sectionTitle}>{section.heading}</h2>
                            <p className={style.text}>{section.body}</p>
                        </section>
                    ))}
                </article>
                <LegalFooter />
            </main>
        </div>
    );
}

export function TermsPage() {
    return (
        <LegalDocument
            eyebrow="SanpGallery Legal"
            title="Terms of Service"
            sections={[
                {
                    heading: "1. Accounts & Content Ownership",
                    body: "Photographers retain ownership of photographs uploaded to SanpGallery and warrant that they hold all necessary rights and permissions to publish and license their work.",
                },
                {
                    heading: "2. Marketplace Orders & Refunds",
                    body: "All prices are listed in Moroccan Dirhams (MAD). Full-resolution original files are unlocked only after verified payment completion. Refunds revoke the associated LicenceGrant and disable future downloads.",
                },
                {
                    heading: "3. Community Safety & Copyright Takedowns",
                    body: "Users may report abusive content or submit copyright takedown requests. SanpGallery moderators and administrators may hide content, delist infringing photos, or suspend accounts that violate these terms.",
                },
            ]}
        />
    );
}

export function PrivacyPage() {
    return (
        <LegalDocument
            eyebrow="SanpGallery Privacy"
            title="Privacy Policy"
            sections={[
                {
                    heading: "1. Data We Collect",
                    body: "We store account credentials (hashed passwords), public profile details, uploaded photography metadata, saved boards, reactions, and marketplace order records needed to operate the platform.",
                },
                {
                    heading: "2. Private Originals & Security",
                    body: "Full-resolution original files are stored privately and never exposed in public feeds or APIs. Access is strictly verified per request against ownership or an active LicenceGrant.",
                },
                {
                    heading: "3. Payment Processing",
                    body: "Payments are processed via our configured payment provider. SanpGallery never stores raw payment card numbers on its servers.",
                },
            ]}
        />
    );
}

export function LicencePage() {
    return (
        <LegalDocument
            eyebrow="SanpGallery Marketplace"
            title="Photo Licence Terms"
            sections={[
                {
                    heading: "Personal Licence",
                    body: "Grants a non-exclusive, non-transferable right to download and use the unwatermarked original photo for personal digital display, personal prints, and non-commercial projects.",
                },
                {
                    heading: "Commercial Licence",
                    body: "Grants a non-exclusive, worldwide right to use the unwatermarked original photo in editorial, marketing, web, and print commercial projects. Reselling, sublicensing, or redistributing the standalone image file is strictly prohibited.",
                },
                {
                    heading: "Watermarked Previews",
                    body: "Public watermarked previews may be downloaded for evaluation and personal inspiration only and may not have the SanpGallery watermark removed.",
                },
            ]}
        />
    );
}
