/** Copies an address and returns what to tell the visitor. */
export async function copyLink(url: string): Promise<string> {
  try {
    await navigator.clipboard.writeText(url);
    return 'Link copied.';
  } catch {
    return 'Could not copy. Copy the address by hand.';
  }
}
