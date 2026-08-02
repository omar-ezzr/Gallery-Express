export const CANVA_EDITOR_URL = "https://www.canva.com/design/";

export function buildInstagramUrl(instagramUsername) {
  const normalized = String(instagramUsername || "").trim().replace(/^@+/, "");

  if (!/^[A-Za-z0-9._]{1,30}$/.test(normalized)) {
    return "";
  }

  return `https://www.instagram.com/${normalized}/`;
}
