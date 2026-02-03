import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';

const Settings = () => <div style={{ padding: '20px' }}><h2>Settings</h2><p>System configurations here.</p></div>;


function App() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/library" replace />} />
        <Route path="library" element={<Dashboard type="library" />} />
        <Route path="cafeteria" element={<Dashboard type="cafeteria" />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}

export default App;
