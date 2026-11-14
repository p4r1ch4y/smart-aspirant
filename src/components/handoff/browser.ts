// Small browser helpers for the hand-off. Nothing here sends data anywhere.

/** Copies text to the clipboard. Returns false when the browser refuses. */
export async function copyToClipboard(text: string): Promise<boolean> {
    try {
        if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(text);
            return true;
        }
    } catch {
        // fall through to the manual path
    }
    return false;
}

/** Saves text as a file through a temporary anchor and Blob URL. */
export function downloadTextFile(fileName: string, text: string): void {
    const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Opens an external site in a new tab without exposing the opener. */
export function openExternal(url: string): void {
    window.open(url, '_blank', 'noopener,noreferrer');
}
