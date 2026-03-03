import React, { useState } from 'react';
import { Video } from '../types';
import { VideoCard } from './VideoCard';

interface ResultsAreaProps {
    videos: Video[];
    onLoadPlaylist: (url: string) => void;
}

export const ResultsArea: React.FC<ResultsAreaProps> = ({ videos, onLoadPlaylist }) => {
    const [selectedUrls, setSelectedUrls] = useState<Set<string>>(new Set());
    const [filter, setFilter] = useState<'all' | 'video' | 'shorts'>('all');
    const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'popular'>('newest');

    if (videos.length === 0) return null;

    const isPlaylistMode = videos[0]?.isPlaylist;

    // Filter
    let displayVideos = videos.filter((v) => {
        if (isPlaylistMode) return true;
        if (filter === 'all') return true;
        if (filter === 'shorts') return v.isShort;
        if (filter === 'video') return !v.isShort;
        return true;
    });

    // Sort
    displayVideos.sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
        if (sortBy === 'oldest') return new Date(a.publishedAt).getTime() - new Date(b.publishedAt).getTime();
        if (sortBy === 'popular') {
            const valA = isPlaylistMode ? (a.itemCount || 0) : a.viewCount;
            const valB = isPlaylistMode ? (b.itemCount || 0) : b.viewCount;
            return valB - valA;
        }
        return 0;
    });

    const handleToggle = (url: string) => {
        const newSet = new Set(selectedUrls);
        if (newSet.has(url)) newSet.delete(url);
        else newSet.add(url);
        setSelectedUrls(newSet);
    };

    const handleSelectAll = () => {
        const visibleUrls = displayVideos.map((v) => v.url);
        const allSelected = visibleUrls.length > 0 && visibleUrls.every((url) => selectedUrls.has(url));
        const newSet = new Set(selectedUrls);
        if (allSelected) visibleUrls.forEach((url) => newSet.delete(url));
        else visibleUrls.forEach((url) => newSet.add(url));
        setSelectedUrls(newSet);
    };

    const copySelected = () => {
        const linksToCopy = videos.filter((v) => selectedUrls.has(v.url));
        if (linksToCopy.length === 0) return;
        const text = linksToCopy.map((v) => v.url).join('\n');
        navigator.clipboard.writeText(text).then(() => {
            alert(`Copied ${linksToCopy.length} URLs to clipboard!`);
        });
    };

    // Batch logic (NotebookLM)
    const BATCH_SIZE = 100;
    const totalVideos = displayVideos.length;
    const showBatches = totalVideos > BATCH_SIZE;

    const selectBatch = (batchIndex: number) => {
        const start = batchIndex * BATCH_SIZE;
        const end = Math.min(start + BATCH_SIZE, totalVideos);
        const batchVideos = displayVideos.slice(start, end);
        setSelectedUrls(new Set(batchVideos.map((v) => v.url)));
    };

    const copyBatch = (batchIndex: number) => {
        const start = batchIndex * BATCH_SIZE;
        const end = Math.min(start + BATCH_SIZE, totalVideos);
        const batchVideos = displayVideos.slice(start, end);
        const text = batchVideos.map((v) => v.url).join('\n');
        navigator.clipboard.writeText(text).then(() => {
            alert(`Copied Batch ${batchIndex + 1} (${start + 1} - ${end}) to clipboard!`);
        });
    };

    const visibleUrls = displayVideos.map((v) => v.url);
    const allSelected = visibleUrls.length > 0 && visibleUrls.every((url) => selectedUrls.has(url));
    const selectionCount = selectedUrls.size;

    return (
        <div className="results-area">
            {/* Controls */}
            <div className="results-controls">
                {/* Filter & Sort Row */}
                <div className="controls-row">
                    <div className="filter-group">
                        {!isPlaylistMode &&
                            (['all', 'video', 'shorts'] as const).map((f) => (
                                <button
                                    key={f}
                                    className={`filter-btn ${filter === f ? 'active' : ''}`}
                                    onClick={() => setFilter(f)}
                                >
                                    {f === 'all' ? 'All' : f === 'video' ? 'Videos' : 'Shorts'}
                                </button>
                            ))}
                        {isPlaylistMode && <span className="filter-label">Showing Playlists</span>}
                    </div>

                    <div className="sort-group">
                        <span className="sort-label">Sort:</span>
                        <select
                            value={sortBy}
                            onChange={(e) => setSortBy(e.target.value as any)}
                            className="sort-select"
                        >
                            <option value="newest">Newest</option>
                            <option value="oldest">Oldest</option>
                            <option value="popular">{isPlaylistMode ? 'Most Items' : 'Popular'}</option>
                        </select>
                    </div>
                </div>

                {/* NotebookLM Batches */}
                {showBatches && (
                    <div className="batch-section">
                        <div className="batch-header">
                            <h4>NotebookLM Batches (Max 100)</h4>
                            <span className="batch-hint">Click text to select, icon to copy</span>
                        </div>
                        <div className="batch-buttons">
                            {Array.from({ length: Math.ceil(totalVideos / BATCH_SIZE) }).map((_, idx) => {
                                const start = idx * BATCH_SIZE + 1;
                                const end = Math.min((idx + 1) * BATCH_SIZE, totalVideos);
                                return (
                                    <div key={idx} className="batch-item">
                                        <button className="batch-select-btn" onClick={() => selectBatch(idx)}>
                                            Batch {idx + 1} <span className="batch-range">({start}-{end})</span>
                                        </button>
                                        <button className="batch-copy-btn" onClick={() => copyBatch(idx)} title="Copy batch to clipboard">
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                                            </svg>
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Count & Actions Row */}
                <div className="actions-row">
                    <div className="count-group">
                        <h3 className="results-count">
                            {displayVideos.length} {isPlaylistMode ? 'Playlists' : 'Videos'} Found
                        </h3>
                        <button className="btn-select-all" onClick={handleSelectAll}>
                            {allSelected ? 'Deselect All' : 'Select All'}
                        </button>
                    </div>

                    <button
                        className={`btn-copy ${selectionCount > 0 ? 'active' : ''}`}
                        onClick={copySelected}
                        disabled={selectionCount === 0}
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                        Copy {selectionCount > 0 ? `${selectionCount} URLs` : 'URLs'}
                    </button>
                </div>
            </div>

            {/* Video Grid */}
            <div className="video-grid">
                {displayVideos.map((v) => (
                    <VideoCard
                        key={v.id}
                        video={v}
                        isSelected={selectedUrls.has(v.url)}
                        onToggle={() => handleToggle(v.url)}
                        onLoadPlaylist={onLoadPlaylist}
                    />
                ))}
            </div>
        </div>
    );
};
