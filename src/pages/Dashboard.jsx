import React, { useState, useEffect } from 'react';
import axios from 'axios';
import KPICard from '../components/KPICard';
import WeeklyChart from '../components/WeeklyChart';
import RecommendationCard from '../components/RecommendationCard';
import ChatBot from '../components/ChatBot';
import './Dashboard.css';
import axios from 'axios';

const Dashboard = ({ type }) => {
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            setError(null);
            try {
                // Ensure backend is running!
                const response = await axios.get(`http://localhost:8000/forecast/${type}`);
                if (response.data && response.data.kpis) {
                    setData(response.data);
                } else {
                    // Fallback if data is empty or analysis pending
                    setError("No forecast data available.");
                }
            } catch (err) {
                console.error("Error fetching data:", err);
                setError("Failed to connect to Forecasting API. Is the backend running?");
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [type]);

    if (loading) return <div className="loading">Loading AI Forecasts...</div>;
    if (error) return <div className="loading" style={{ color: 'red' }}>{error}</div>;
    if (!data) return <div className="loading">No Data</div>;

    return (
        <div className="dashboard-container">
            <div className="kpi-grid">
                {data.kpis.map((kpi, idx) => (
                    <KPICard key={idx} {...kpi} />
                ))}
            </div>

            <div className="charts-section">
                <WeeklyChart data={data.chart.data} labels={data.chart.labels} />
                <RecommendationCard recommendations={data.recommendations} />
            </div>

            <ChatBot />
        </div>
    );
};

export default Dashboard;
