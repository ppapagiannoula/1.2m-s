/** Saved or shared playlist. Holds metadata only: local audio cannot travel with it. */
export interface Playlist {
  readonly id: string;
  readonly name: string;
  readonly trackIds: readonly string[];
  readonly createdAt: number;
}

export interface PlaylistExport {
  readonly version: 1;
  readonly name: string;
  readonly tracks: readonly { title: string; artist: string; duration: number; url?: string }[];
}
