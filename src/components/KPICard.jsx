import React from 'react';
import './KPICard.css';

const KPICard = ({ title, value, trend, trendLabel, icon }) => {
    return (
        <div className="kpi-card">
            <div className="kpi-header">
                <h3>{title}</h3>
                {icon && <span className="kpi-icon">{icon}</span>}
            </div>
            <div className="kpi-body">
                <p className="kpi-value">{value}</p>
                <div className={`kpi-trend ${trend}`}>
                    <span>{trend === 'up' ? '▲' : trend === 'down' ? '▼' : '•'}</span>
                    <span>{trendLabel}</span>
                </div>
            </div>
        </div>
    );
};

export default KPICard;
