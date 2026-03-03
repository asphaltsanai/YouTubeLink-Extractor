import React, { useState, useRef } from 'react';
import { Video } from './types';
import { resolveChannel, fetchVideos, fetchPlaylists } from './api';
import { Header } from './components/Header';
import { SearchBar } from './components/SearchBar';
import { ResultsArea } from './components/ResultsArea';

const App: React.FC = () => {
    const [videos, setVideos] = useState<Video[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [progress, setProgress] = useState('');
    const [mode, setMode] = useState<'videos' | 'playlists'>('videos');

    const abortRef = useRef(false);

    const handleStop = () => {
        abortRef.current = true;
    };

    const handleExtract = async (inputUrl: string) => {
        setLoading(true);
        setError(null);
        setVideos([]);
        setProgress('Resolving...');
        abortRef.current = false;

        try {
            // Step 1: Resolve channel or playlist
            const resolved = await resolveChannel(inputUrl);

            if (abortRef.current) return;

            if (resolved.type === 'playlist' || mode === 'videos') {
                // --- Videos extraction ---
                const playlistId = resolved.type === 'playlist'
                    ? resolved.playlistId!
                    : resolved.uploadsPlaylistId!;

                if (resolved.type === 'playlist') {
                    setMode('videos');
                }

                let nextPageToken: string | undefined;
                let totalFetched = 0;

                while (!abortRef.current) {
                    setProgress(`Fetching videos... (${totalFetched} found)`);
                    const result = await fetchVideos(playlistId, nextPageToken);

                    if (result.videos.length === 0) break;

                    setVideos((prev) => [...prev, ...result.videos]);
                    totalFetched += result.videos.length;

                    if (!result.nextPageToken) break;
                    nextPageToken = result.nextPageToken;
                    if (totalFetched >= 5000) break;
                }

                if (abortRef.current) {
                    setProgress(`Stopped. ${totalFetched} videos fetched.`);
                } else if (totalFetched === 0) {
                    setError('No videos found in this channel/playlist.');
                }
            } else {
                // --- Playlists extraction ---
                const channelId = resolved.channelId!;
                let nextPageToken: string | undefined;
                let totalFetched = 0;

                while (!abortRef.current) {
                    setProgress(`Fetching playlists... (${totalFetched} found)`);
                    const result = await fetchPlaylists(channelId, nextPageToken);

                    if (result.playlists.length === 0) break;

                    setVideos((prev) => [...prev, ...result.playlists]);
                    totalFetched += result.playlists.length;

                    if (!result.nextPageToken) break;
                    nextPageToken = result.nextPageToken;
                    if (totalFetched >= 5000) break;
                }

                if (abortRef.current) {
                    setProgress(`Stopped. ${totalFetched} playlists fetched.`);
                } else if (totalFetched === 0) {
                    setError('No playlists found in this channel.');
                }
            }
        } catch (err: any) {
            console.error(err);
            setError(err.message || 'An error occurred.');
        } finally {
            setLoading(false);
            if (!abortRef.current) setProgress('');
        }
    };

    return (
        <div className="app-container">
            <Header />

            <main className="main-content">
                <SearchBar
                    onExtract={handleExtract}
                    onStop={handleStop}
                    loading={loading}
                    progress={progress}
                    mode={mode}
                    setMode={setMode}
                />

                {error && (
                    <div className="error-banner">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <circle cx="12" cy="12" r="10"></circle>
                            <line x1="15" y1="9" x2="9" y2="15"></line>
                            <line x1="9" y1="9" x2="15" y2="15"></line>
                        </svg>
                        <span>{error}</span>
                    </div>
                )}

                <ResultsArea videos={videos} onLoadPlaylist={handleExtract} />
            </main>

            <footer className="app-footer">
                TubeLink Extractor &bull; Powered by YouTube Data API v3
            </footer>
        </div>
    );
};

export default App;
