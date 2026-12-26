const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

// Use on any text a person typed before putting it in an HTML string
export function escapeHtml(text) {
    return String(text ?? "").replace(/[&<>"']/g, (char) => ENTITIES[char]);
}
