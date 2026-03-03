import React, { useState } from 'react';

interface SearchBarProps {
    onExtract: (url: string) => void;
    onStop: () => void;
    loading: boolean;
    progress: string;
    mode: 'videos' | 'playlists';
    setMode: (mode: 'videos' | 'playlists') => void;
}

export const SearchBar: React.FC<SearchBarProps> = ({
    onExtract,
    onStop,
    loading,
    progress,
    mode,
    setMode,
}) => {
    const [url, setUrl] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (url.trim()) {
            onExtract(url);
        }
    };

    return (
        <div className="search-section">
            <h2 className="search-title">Extract from channel</h2>
            <p className="search-description">
                Retrieve all {mode === 'videos' ? 'videos' : 'playlists'} from a YouTube channel.
            </p>

            {/* Mode Toggle */}
            <div className="mode-toggle">
                <button
                    type="button"
                    className={`mode-btn ${mode === 'videos' ? 'active' : ''}`}
                    onClick={() => setMode('videos')}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polygon points="5 3 19 12 5 21 5 3"></polygon>
                    </svg>
                    Videos
                </button>
                <button
                    type="button"
                    className={`mode-btn ${mode === 'playlists' ? 'active' : ''}`}
                    onClick={() => setMode('playlists')}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <line x1="8" y1="6" x2="21" y2="6"></line>
                        <line x1="8" y1="12" x2="21" y2="12"></line>
                        <line x1="8" y1="18" x2="21" y2="18"></line>
                        <line x1="3" y1="6" x2="3.01" y2="6"></line>
                        <line x1="3" y1="12" x2="3.01" y2="12"></line>
                        <line x1="3" y1="18" x2="3.01" y2="18"></line>
                    </svg>
                    Playlists
                </button>
            </div>

            <form onSubmit={handleSubmit} className="search-form">
                <input
                    type="text"
                    placeholder="https://www.youtube.com/@ChannelName or Playlist URL"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    disabled={loading}
                    className="search-input"
                />
                {loading ? (
                    <button type="button" onClick={onStop} className="btn btn-stop">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <rect x="6" y="6" width="12" height="12" rx="1"></rect>
                        </svg>
                        Stop
                    </button>
                ) : (
                    <button type="submit" disabled={!url.trim()} className="btn btn-extract">
                        Get {mode === 'videos' ? 'Videos' : 'Playlists'}
                    </button>
                )}
            </form>

            {loading && (
                <div className="progress-container">
                    <div className="progress-spinner"></div>
                    <p className="progress-text">{progress}</p>
                </div>
            )}
        </div>
    );
};
