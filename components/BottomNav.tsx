
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Users, Heart, Search, Database } from 'lucide-react';

const BottomNav: React.FC = () => {
  const location = useLocation();
  
  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 pb-safe z-50 h-16 flex items-center justify-around shadow-lg">
      <Link to="/" className={`flex flex-col items-center ${isActive('/') ? 'text-primary' : 'text-gray-400'}`}>
        <Home size={24} />
        <span className="text-xs mt-1">Home</span>
      </Link>
      <Link to="/group" className={`flex flex-col items-center ${isActive('/group') ? 'text-primary' : 'text-gray-400'}`}>
        <Users size={24} />
        <span className="text-xs mt-1">Group</span>
      </Link>
      <Link to="/saved" className={`flex flex-col items-center ${isActive('/saved') ? 'text-primary' : 'text-gray-400'}`}>
        <Heart size={24} />
        <span className="text-xs mt-1">Saved</span>
      </Link>
      <Link to="/admin" className={`flex flex-col items-center ${isActive('/admin') ? 'text-primary' : 'text-gray-400'}`}>
        <Database size={24} />
        <span className="text-xs mt-1">Admin</span>
      </Link>
    </div>
  );
};

export default BottomNav;
