import { ResolveResult, VideosResponse, PlaylistsResponse } from './types';

const API_BASE = '/api';

export async function resolveChannel(url: string): Promise<ResolveResult> {
    const res = await fetch(`${API_BASE}/resolve?url=${encodeURIComponent(url)}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data;
}

export async function fetchVideos(
    playlistId: string,
    pageToken?: string
): Promise<VideosResponse> {
    let url = `${API_BASE}/videos?playlistId=${playlistId}`;
    if (pageToken) url += `&pageToken=${pageToken}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data;
}

export async function fetchPlaylists(
    channelId: string,
    pageToken?: string
): Promise<PlaylistsResponse> {
    let url = `${API_BASE}/playlists?channelId=${channelId}`;
    if (pageToken) url += `&pageToken=${pageToken}`;
    const res = await fetch(url);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data;
}

export async function checkHealth(): Promise<{ status: string; hasApiKey: boolean }> {
    const res = await fetch(`${API_BASE}/health`);
    return res.json();
}
