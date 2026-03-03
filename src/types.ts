export interface Video {
    title: string;
    url: string;
    thumbnail: string;
    publishedAt: string;
    id: string;
    durationSec: number;
    isShort: boolean;
    viewCount: number;
    isPlaylist?: boolean;
    itemCount?: number;
}

export interface ResolveResult {
    type: 'channel' | 'playlist';
    channelId?: string;
    uploadsPlaylistId?: string;
    playlistId?: string;
}

export interface VideosResponse {
    videos: Video[];
    nextPageToken: string | null;
}

export interface PlaylistsResponse {
    playlists: Video[];
    nextPageToken: string | null;
}
