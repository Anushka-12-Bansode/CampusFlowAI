// --- AUTH CHECK ---
if (!localStorage.getItem('authToken')) {
    window.location.href = 'login.html';
}

// --- 1. CHART INITIALIZATION ---
let libChart, cafChart, libHourlyChart, cafHourlyChart;

function createChart(id, label, color) {
    const ctx = document.getElementById(id).getContext('2d');
    return new Chart(ctx, {
        type: 'line',
        data: {
            labels: [],
            datasets: [{
                label: label,
                data: [],
                borderColor: color,
                backgroundColor: color + '22',
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true }, x: { grid: { display: false } } }
        }
    });
}

// Initial empty charts
libChart = createChart('libChart', 'Library Occupancy %', '#3498db');
cafChart = createChart('cafChart', 'Cafeteria Wait Time (min)', '#e67e22');
libHourlyChart = createChart('libHourlyChart', 'Hourly Occupancy %', '#9b59b6');
cafHourlyChart = createChart('cafHourlyChart', 'Hourly Wait (min)', '#1abc9c');

// --- 2. DATA FETCHING ---
const API_URL = "http://localhost:8000";

async function fetchLibraryData() {
    try {
        const response = await fetch(`${API_URL}/forecast/library`);
        const data = await response.json();

        if (data) {
            if (data.chart) {
                // Update Weekly Chart
                libChart.data.labels = data.chart.labels;
                libChart.data.datasets[0].data = data.chart.data;
                libChart.update();
            }

            if (data.hourly_chart) {
                // Update Hourly Chart
                libHourlyChart.data.labels = data.hourly_chart.labels;
                libHourlyChart.data.datasets[0].data = data.hourly_chart.data;
                libHourlyChart.update();
            }

            // Update KPIs
            document.getElementById('lib-occupancy').innerText = data.kpis[0].value;
            setTrend('lib-trend', data.kpis[0].trend);

            document.getElementById('lib-status').innerText = data.kpis[1].value;
            setTrend('lib-status-trend', data.kpis[1].trend);

            document.getElementById('lib-peak').innerText = data.kpis[2].value;
            setTrend('lib-peak-trend', data.kpis[2].trend);

            document.getElementById('lib-best').innerText = data.kpis[3].value;
            setTrend('lib-best-trend', data.kpis[3].trend);

            // Update Recommendation
            if (data.recommendations && data.recommendations.length > 0) {
                const rec = data.recommendations[0];
                const recBox = document.getElementById('lib-recommendation');
                recBox.innerText = `💡 ${rec.message}`;
            }
        }
    } catch (error) {
        console.error("Error fetching library data:", error);
    }
}

async function fetchCafeteriaData() {
    try {
        const response = await fetch(`${API_URL}/forecast/cafeteria`);
        const data = await response.json();

        if (data) {
            if (data.chart) {
                // Update Weekly Chart
                cafChart.data.labels = data.chart.labels;
                cafChart.data.datasets[0].data = data.chart.data;
                cafChart.update();
            }

            if (data.hourly_chart) {
                // Update Hourly Chart
                cafHourlyChart.data.labels = data.hourly_chart.labels;
                cafHourlyChart.data.datasets[0].data = data.hourly_chart.data;
                cafHourlyChart.update();
            }

            // Update KPIs
            document.getElementById('caf-wait').innerText = data.kpis[0].value.replace('%', ' min'); // Hacky fix if model returns %
            setTrend('caf-trend', data.kpis[0].trend);

            document.getElementById('caf-seating').innerText = data.kpis[1].value;
            setTrend('caf-seating-trend', data.kpis[1].trend);

            document.getElementById('caf-peak').innerText = data.kpis[2].value;
            setTrend('caf-peak-trend', data.kpis[2].trend);

            document.getElementById('caf-best').innerText = data.kpis[3].value;
            setTrend('caf-best-trend', data.kpis[3].trend);
        }
    } catch (error) {
        console.error("Error fetching cafeteria data:", error);
    }
}

function setTrend(elementId, trend) {
    const el = document.getElementById(elementId);
    el.className = `trend ${trend}`;
    el.innerText = trend === 'up' ? 'Trending Up' : (trend === 'down' ? 'Trending Down' : 'Stable');
}

// --- 3. NAVIGATION LOGIC ---
function toggleSubmenu() {
    const submenu = document.getElementById('submenu');
    submenu.classList.toggle('hidden');
}

function showPage(pageId) {
    // Hide all pages
    document.querySelectorAll('.page').forEach(page => page.classList.add('hidden'));

    // Show target page
    const target = document.getElementById(`page-${pageId}`);
    if (target) target.classList.remove('hidden');

    // Manage Sidebar Active Classes
    document.querySelectorAll('.sidebar li').forEach(li => li.classList.remove('active'));

    if (pageId === 'library') {
        document.getElementById('nav-lib').classList.add('active');
        setTimeout(() => { libChart.update(); libHourlyChart.update(); }, 100);
        fetchLibraryData(); // Fetch real data
    } else if (pageId === 'cafeteria') {
        document.getElementById('nav-caf').classList.add('active');
        setTimeout(() => { cafChart.update(); cafHourlyChart.update(); }, 100);
        fetchCafeteriaData(); // Fetch real data
    } else {
        document.getElementById('nav-dash').classList.add('active');
    }
}

// --- 4. THEME TOGGLE ---
function toggleTheme() {
    const body = document.body;
    body.classList.toggle('dark-theme');
    body.classList.toggle('light-theme');

    const isDark = body.classList.contains('dark-theme');
    document.getElementById('theme-btn').innerText = isDark ? "☀️ Light Mode" : "🌙 Dark Mode";

    // Update Chart Grid Colors for visibility
    const gridColor = isDark ? '#333333' : '#eeeeee';
    [libChart, cafChart, libHourlyChart, cafHourlyChart].forEach(chart => {
        chart.options.scales.y.grid.color = gridColor;
        chart.update();
    });
}

// --- 5. CHATBOT LOGIC ---
function toggleChat() {
    document.getElementById('chat-container').classList.toggle('hidden');
}

function sendMessage() {
    const input = document.getElementById('chat-input');
    const window = document.getElementById('chat-window');
    const text = input.value.trim();
    if (!text) return;

    window.innerHTML += `<div class="user-msg">${text}</div>`;
    input.value = "";

    setTimeout(async () => {
        let reply = "I'm having trouble connecting to the server.";

        try {
            const response = await fetch(`${API_URL}/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: text })
            });
            const data = await response.json();
            reply = data.reply;
        } catch (error) {
            console.error("Chat Error:", error);
        }

        window.innerHTML += `<div class="bot-msg">${reply}</div>`;
        window.scrollTop = window.scrollHeight;
    }, 600);
}

document.getElementById('chat-input').addEventListener('keypress', (e) => { if (e.key === 'Enter') sendMessage(); });

function logout() {
    localStorage.removeItem('authToken');
    window.location.href = 'login.html';
}
