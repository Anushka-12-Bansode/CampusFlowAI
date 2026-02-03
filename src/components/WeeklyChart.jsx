import React from 'react';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import './WeeklyChart.css';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

const WeeklyChart = ({ data, labels }) => {
    const chartData = {
        labels: labels,
        datasets: [
            {
                label: 'Predicted Occupancy (%)',
                data: data,
                borderColor: '#3498db',
                backgroundColor: 'rgba(52, 152, 219, 0.1)',
                tension: 0.4,
                fill: true,
                pointBackgroundColor: '#fff',
                pointBorderColor: '#3498db',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
            },
        ],
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false,
            },
            tooltip: {
                backgroundColor: '#2c3e50',
                titleFont: { size: 13 },
                bodyFont: { size: 14, weight: 'bold' },
                padding: 10,
                displayColors: false,
                callbacks: {
                    label: (context) => `${context.parsed.y}% Occupancy`,
                },
            },
        },
        scales: {
            y: {
                beginAtZero: true,
                max: 100,
                grid: {
                    color: 'rgba(0,0,0,0.05)',
                    drawBorder: false,
                },
                ticks: {
                    font: { size: 11 },
                    color: '#7f8c8d',
                },
            },
            x: {
                grid: {
                    display: false,
                },
                ticks: {
                    font: { size: 11 },
                    color: '#7f8c8d',
                },
            },
        },
        interaction: {
            mode: 'nearest',
            axis: 'x',
            intersect: false,
        },
    };

    return (
        <div className="chart-card">
            <div className="chart-header">
                <h3>Weekly Occupancy Trend</h3>
            </div>
            <div className="chart-wrapper">
                <Line data={chartData} options={options} />
            </div>
        </div>
    );
};

export default WeeklyChart;
