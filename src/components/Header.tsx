import React from 'react';

export const Header: React.FC = () => (
    <header className="app-header">
        <div className="header-content">
            <svg height="32" viewBox="0 0 24 24" width="32" focusable="false" className="header-icon">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14.5v-9l6 4.5-6 4.5z"></path>
            </svg>
            <h1 className="header-title">
                TubeLink Extractor
                <span className="header-subtitle">YouTube Data API Edition</span>
            </h1>
        </div>
        <div className="header-badge">
            <span className="badge-dot"></span>
            Server Connected
        </div>
    </header>
);
