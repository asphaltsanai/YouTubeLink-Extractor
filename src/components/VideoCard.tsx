import React from 'react';
import { Video } from '../types';
import { formatDuration, formatViews } from '../utils';

interface VideoCardProps {
    video: Video;
    isSelected: boolean;
    onToggle: () => void;
    onLoadPlaylist?: (url: string) => void;
}

export const VideoCard: React.FC<VideoCardProps> = ({ video, isSelected, onToggle, onLoadPlaylist }) => {
    return (
        <div
            className={`video-card ${isSelected ? 'selected' : ''}`}
            onClick={onToggle}
        >
            {/* Selection Checkbox */}
            <div className={`card-checkbox ${isSelected ? 'checked' : ''}`}>
                <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="white"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ opacity: isSelected ? 1 : 0, transform: isSelected ? 'scale(1)' : 'scale(0.5)', transition: 'all 0.2s' }}
                >
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            </div>

            {/* Thumbnail */}
            <div className="card-thumbnail">
                <img src={video.thumbnail} alt={video.title} />

                {/* Badge */}
                <div className="card-badge">
                    {video.isPlaylist ? (
                        <>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <line x1="8" y1="6" x2="21" y2="6"></line>
                                <line x1="8" y1="12" x2="21" y2="12"></line>
                                <line x1="8" y1="18" x2="21" y2="18"></line>
                                <line x1="3" y1="6" x2="3.01" y2="6"></line>
                                <line x1="3" y1="12" x2="3.01" y2="12"></line>
                                <line x1="3" y1="18" x2="3.01" y2="18"></line>
                            </svg>
                            Playlist
                        </>
                    ) : video.isShort ? (
                        <>
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="#ff4444" stroke="#ff4444" strokeWidth="2">
                                <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path>
                            </svg>
                            Shorts
                        </>
                    ) : (
                        formatDuration(video.durationSec)
                    )}
                </div>

                {/* Playlist overlay */}
                {video.isPlaylist && (
                    <div className="playlist-overlay">
                        <span>{video.itemCount}</span>
                    </div>
                )}
            </div>

            {/* Card Body */}
            <div className="card-body">
                <h3 className="card-title">{video.title}</h3>

                <div className="card-meta">
                    <span className="card-date">{new Date(video.publishedAt).toLocaleDateString()}</span>
                    {!video.isPlaylist && (
                        <span className="card-views">{formatViews(video.viewCount)} views</span>
                    )}
                    {video.isPlaylist && (
                        <span className="card-views">{video.itemCount} videos</span>
                    )}
                </div>

                <div className="card-actions">
                    <span className={`select-label ${isSelected ? 'active' : ''}`}>
                        {isSelected ? '✓ Selected' : 'Select'}
                    </span>
                    <div className="card-links">
                        {video.isPlaylist && onLoadPlaylist && (
                            <button
                                className="btn-extract-items"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onLoadPlaylist(video.url);
                                }}
                                title="Load items from this playlist"
                            >
                                Extract Items
                            </button>
                        )}
                        <a
                            href={video.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="card-watch-link"
                        >
                            {video.isPlaylist ? 'Open' : 'Watch'} →
                        </a>
                    </div>
                </div>
            </div>
        </div>
    );
};
