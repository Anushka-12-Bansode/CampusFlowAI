import React from 'react';
import './Header.css';

const Header = ({ title, subtitle }) => {
    return (
        <header className="main-header">
            <div className="header-content">
                <div>
                    <h1>{title}</h1>
                    <p>{subtitle}</p>
                </div>
                <div className="header-actions">
                    <div className="search-bar">
                        <span>🔍</span>
                        <input type="text" placeholder="Search..." />
                    </div>
                    <div className="profile">
                        <span className="notification">🔔</span>
                        <div className="avatar">AD</div>
                    </div>
                </div>
            </div>
        </header>
    );
};

export default Header;
