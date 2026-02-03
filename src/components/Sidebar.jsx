import React from 'react';
import { NavLink } from 'react-router-dom';
import './Sidebar.css';

const Sidebar = () => {
  return (
    <nav className="sidebar">
      <div className="sidebar-brand">
        <h2>CampusFlow</h2>
      </div>
      <ul className="sidebar-links">
        <li>
          <NavLink to="/library" className={({ isActive }) => isActive ? 'active' : ''}>
            <span className="icon">📚</span> Library
          </NavLink>
        </li>
        <li>
          <NavLink to="/cafeteria" className={({ isActive }) => isActive ? 'active' : ''}>
            <span className="icon">🍔</span> Cafeteria
          </NavLink>
        </li>
        <li>
          <NavLink to="/settings" className={({ isActive }) => isActive ? 'active' : ''}>
            <span className="icon">⚙️</span> Settings
          </NavLink>
        </li>
      </ul>
    </nav>
  );
};

export default Sidebar;
