import React from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Header from './Header';
import './Layout.css';

const Layout = () => {
    const location = useLocation();

    const getHeaderInfo = () => {
        if (location.pathname.includes('cafeteria')) {
            return { title: 'Cafeteria Demand Forecast', subtitle: 'Real-time insights for Food Court & Dining' };
        } else if (location.pathname.includes('settings')) {
            return { title: 'Settings', subtitle: 'System Configuration' };
        }
        // Default to Library
        return { title: 'Library Demand Forecast', subtitle: 'Real-time insights for Study Spaces & Resources' };
    };

    const { title, subtitle } = getHeaderInfo();

    return (
        <div className="layout">
            <Sidebar />
            <main className="main-content">
                <Header title={title} subtitle={subtitle} />
                <div className="page-content">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default Layout;
