import React from 'react';
import { NavLink } from 'react-router-dom';
import { LayoutDashboard, Users, Send, Settings, SendHorizontal, LogOut, Terminal, Clock, LayoutGrid, X } from 'lucide-react';
import { useAuth } from '../lib/auth';
import clsx from 'clsx';

const Sidebar = ({ onClose }) => {
  const { logout } = useAuth();
  
  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Subscribers', path: '/subscribers', icon: Users },
    { name: 'Broadcast', path: '/broadcast', icon: Send },
    { name: 'Automation', path: '/automation', icon: Terminal },
    { name: 'Keyboards', path: '/keyboards', icon: LayoutGrid },
    { name: 'History', path: '/history', icon: Clock },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const handleClick = () => {
    if (onClose) onClose();
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-6 flex items-center justify-between border-b border-slate-700">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-telegram-primary rounded-lg">
            <SendHorizontal className="w-6 h-6 text-white" />
          </div>
          <h1 className="font-bold text-xl tracking-tight">TeleBot</h1>
        </div>
        <button onClick={onClose} className="md:hidden p-1 text-slate-400 hover:text-white">
          <X className="w-6 h-6" />
        </button>
      </div>
      
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.path}
            to={item.path}
            onClick={handleClick}
            className={({ isActive }) =>
              clsx(
                "flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200",
                isActive
                  ? "bg-telegram-primary text-white shadow-lg shadow-telegram-primary/30"
                  : "text-slate-400 hover:bg-slate-700 hover:text-slate-100"
              )
            }
          >
            <item.icon className="w-5 h-5" />
            <span className="font-medium">{item.name}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-700 space-y-4">
        <button 
          onClick={logout}
          className="flex w-full items-center space-x-3 px-4 py-3 text-slate-400 hover:bg-slate-700 hover:text-rose-400 rounded-lg transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium">Sign Out</span>
        </button>

        <div className="bg-slate-900/50 p-4 rounded-lg border border-slate-700/50">
          <p className="text-xs text-slate-500 font-medium uppercase">System Status</p>
          <div className="flex items-center mt-2 space-x-2">
            <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
            <span className="text-sm text-emerald-400">Operational</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;