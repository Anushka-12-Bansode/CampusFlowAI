import React from 'react';
import './RecommendationCard.css';

const RecommendationCard = ({ recommendations }) => {
    return (
        <div className="recommendation-card">
            <div className="card-header">
                <h3>AI Recommendations</h3>
                <span className="badge">Live</span>
            </div>
            <div className="recommendation-list">
                {recommendations.map((rec, index) => (
                    <div key={index} className={`alert ${rec.type}`}>
                        <div className="alert-icon">
                            {rec.type === 'high' ? '⚠️' : rec.type === 'info' ? '💡' : '✅'}
                        </div>
                        <div className="alert-content">
                            <strong>{rec.title}:</strong> {rec.message}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default RecommendationCard;
