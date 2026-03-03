import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const API_KEY = process.env.YOUTUBE_API_KEY;

app.use(cors());
app.use(express.json());

// --- Helper ---
function parseDuration(duration) {
    const match = duration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 0;
    return (parseInt(match[1] || '0') * 3600) + (parseInt(match[2] || '0') * 60) + parseInt(match[3] || '0');
}

// --- API Key Check Middleware ---
function requireApiKey(req, res, next) {
    if (!API_KEY) {
        return res.status(500).json({ error: 'YOUTUBE_API_KEY is not configured in .env file.' });
    }
    next();
}

app.use('/api', requireApiKey);

// --- Health Check ---
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', hasApiKey: !!API_KEY });
});

// --- Resolve Channel / Playlist from URL ---
app.get('/api/resolve', async (req, res) => {
    const { url } = req.query;
    if (!url) return res.status(400).json({ error: 'URL is required' });

    try {
        const cleanUrl = url.replace(/\/$/, '');

        // Check for playlist URL
        const listMatch = cleanUrl.match(/[?&]list=([^&]+)/);
        if (listMatch) {
            return res.json({ type: 'playlist', playlistId: listMatch[1] });
        }

        let channelId = '';

        if (cleanUrl.includes('/channel/')) {
            const match = cleanUrl.match(/\/channel\/([^/?]+)/);
            if (match) channelId = match[1];
        } else {
            let lookupUrl = '';

            if (cleanUrl.includes('/@')) {
                const match = cleanUrl.match(/@([^/?]+)/);
                if (match) lookupUrl = `https://www.googleapis.com/youtube/v3/channels?part=id,contentDetails&key=${API_KEY}&forHandle=${match[1]}`;
            } else if (cleanUrl.includes('/user/')) {
                const match = cleanUrl.match(/\/user\/([^/?]+)/);
                if (match) lookupUrl = `https://www.googleapis.com/youtube/v3/channels?part=id,contentDetails&key=${API_KEY}&forUsername=${match[1]}`;
            } else if (url.startsWith('@')) {
                lookupUrl = `https://www.googleapis.com/youtube/v3/channels?part=id,contentDetails&key=${API_KEY}&forHandle=${url.substring(1)}`;
            } else {
                lookupUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=channel&q=${encodeURIComponent(url)}&key=${API_KEY}`;
            }

            if (lookupUrl) {
                const response = await fetch(lookupUrl);
                const data = await response.json();
                if (data.error) throw new Error(data.error.message);
                if (!data.items?.length) throw new Error('Channel not found.');
                channelId = data.items[0].id?.channelId || data.items[0].id;
            }
        }

        if (!channelId) throw new Error('Could not resolve channel from the given URL.');

        // Get uploads playlist ID
        const channelRes = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=contentDetails&id=${channelId}&key=${API_KEY}`);
        const channelData = await channelRes.json();

        if (!channelData.items?.[0]) throw new Error('Could not fetch channel details.');

        const uploadsPlaylistId = channelData.items[0].contentDetails.relatedPlaylists.uploads;

        res.json({ type: 'channel', channelId, uploadsPlaylistId });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Fetch Videos from a Playlist (paginated) ---
app.get('/api/videos', async (req, res) => {
    const { playlistId, pageToken } = req.query;
    if (!playlistId) return res.status(400).json({ error: 'playlistId is required' });

    try {
        let url = `https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${playlistId}&maxResults=50&key=${API_KEY}`;
        if (pageToken) url += `&pageToken=${pageToken}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.error) throw new Error(data.error.message);
        if (!data.items?.length) return res.json({ videos: [], nextPageToken: null });

        // Batch fetch video details (duration + statistics)
        const videoIds = data.items.map(item => item.snippet.resourceId.videoId).join(',');
        const detailsRes = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails,statistics&id=${videoIds}&key=${API_KEY}`);
        const detailsData = await detailsRes.json();

        const detailsMap = new Map();
        if (detailsData.items) {
            detailsData.items.forEach(item => {
                detailsMap.set(item.id, {
                    duration: parseDuration(item.contentDetails.duration),
                    viewCount: parseInt(item.statistics?.viewCount || '0')
                });
            });
        }

        const videos = data.items.map(item => {
            const vidId = item.snippet.resourceId.videoId;
            const details = detailsMap.get(vidId) || { duration: 0, viewCount: 0 };
            const isShort = details.duration > 0 && details.duration <= 60;

            return {
                title: item.snippet.title,
                url: `https://www.youtube.com/watch?v=${vidId}`,
                thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url,
                publishedAt: item.snippet.publishedAt,
                id: vidId,
                durationSec: details.duration,
                viewCount: details.viewCount,
                isShort,
                isPlaylist: false
            };
        });

        res.json({ videos, nextPageToken: data.nextPageToken || null });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Fetch Playlists from a Channel (paginated) ---
app.get('/api/playlists', async (req, res) => {
    const { channelId, pageToken } = req.query;
    if (!channelId) return res.status(400).json({ error: 'channelId is required' });

    try {
        let url = `https://www.googleapis.com/youtube/v3/playlists?part=snippet,contentDetails&channelId=${channelId}&maxResults=50&key=${API_KEY}`;
        if (pageToken) url += `&pageToken=${pageToken}`;

        const response = await fetch(url);
        const data = await response.json();

        if (data.error) throw new Error(data.error.message);
        if (!data.items?.length) return res.json({ playlists: [], nextPageToken: null });

        const playlists = data.items.map(item => ({
            title: item.snippet.title,
            url: `https://www.youtube.com/playlist?list=${item.id}`,
            thumbnail: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url,
            publishedAt: item.snippet.publishedAt,
            id: item.id,
            durationSec: 0,
            isShort: false,
            viewCount: 0,
            isPlaylist: true,
            itemCount: item.contentDetails.itemCount
        }));

        res.json({ playlists, nextPageToken: data.nextPageToken || null });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// --- Serve static files in production ---
if (process.env.NODE_ENV === 'production') {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
        res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
}

app.listen(PORT, () => {
    console.log(`✅ API Server running on http://localhost:${PORT}`);
    console.log(`   YouTube API Key: ${API_KEY ? '✓ Configured' : '✗ Missing — set YOUTUBE_API_KEY in .env'}`);
});
