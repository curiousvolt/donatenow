import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { apiService } from '../services/apiService';
import { UserRole } from '../types';
import { LogOut, Heart, User as UserIcon, Sun, Moon } from 'lucide-react';
import { Button } from './ui';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const user = apiService.getCurrentUser();
  const navigate = useNavigate();
  const location = useLocation();

  // Dark Mode State
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined' && localStorage.getItem('theme')) {
      return localStorage.getItem('theme') || 'light';
    }
    return 'light';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleLogout = () => {
    apiService.logout();
    navigate('/');
  };

  if (location.pathname === '/login' || location.pathname === '/register') {
    return <div className="min-h-screen bg-gray-50 dark:bg-slate-950 flex flex-col justify-center py-12 sm:px-6 lg:px-8 font-sans transition-colors duration-300">{children}</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-slate-950 font-sans transition-colors duration-300">
      <nav className="bg-white dark:bg-slate-900 shadow-sm border-b border-gray-200 dark:border-slate-800 sticky top-0 z-50 transition-colors duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <Link to="/" className="flex-shrink-0 flex items-center gap-2">
                <Heart className="h-8 w-8 text-blue-600 dark:text-blue-500" />
                <span className="font-bold text-lg sm:text-xl text-gray-900 dark:text-white truncate">DonateNow</span>
              </Link>
            </div>
            <div className="flex items-center gap-2 sm:gap-4">
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="p-2 rounded-full text-gray-500 hover:bg-gray-100 dark:text-slate-400 dark:hover:bg-slate-800 transition-colors focus:outline-none"
                aria-label="Toggle Dark Mode"
              >
                {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
              </button>

              {user && (
                <>
                  <div className="flex items-center gap-2 text-sm text-gray-700 dark:text-slate-300">
                    <div className="h-8 w-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                      <UserIcon className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                    </div>
                    <div className="hidden sm:flex flex-col items-start leading-none">
                      <span className="font-medium text-slate-900 dark:text-slate-100">{user.fullName}</span>
                      <span className="text-[10px] text-gray-500 dark:text-slate-500 font-bold uppercase mt-0.5">{user.role}</span>
                    </div>
                  </div>
                  <Button variant="outline" onClick={handleLogout} className="!py-1 !px-2 sm:!px-3 text-sm h-8 sm:h-9">
                    <LogOut className="h-4 w-4 sm:mr-2" />
                    <span className="hidden sm:inline">Logout</span>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
        {children}
      </main>
    </div>
  );
};