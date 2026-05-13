import React from "react";
import { Search, Upload, Sun, Moon, LayoutGrid, List, LayoutList, RefreshCw, Cloud } from "lucide-react";

const Header = ({
  search,
  setSearch,
  darkMode,
  setDarkMode,
  viewMode,
  setViewMode,
  onUploadClick,
  onNavigateRoot,
  onSync
}) => {
  return (
    <header className="glass border-b border-surface-200/50 dark:border-surface-800/50 sticky top-0 z-50 h-16 flex items-center px-6 shrink-0">
      {/* Logo */}
      <div
        className="flex items-center gap-3 mr-8 cursor-pointer group"
        onClick={onNavigateRoot}
      >
        <div className="w-9 h-9 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary-500/30 group-hover:shadow-primary-500/50 transition-all duration-300 group-hover:scale-105">
          <Cloud size={18} strokeWidth={2.5} />
        </div>
        <span className="text-xl font-bold text-surface-900 dark:text-white tracking-tight hidden sm:block">
          Share<span className="text-primary-500">.</span>
        </span>
      </div>

      {/* Search */}
      <div className="flex-1 max-w-lg relative group">
        <Search
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-surface-400 group-focus-within:text-primary-500 transition-colors"
          size={16}
        />
        <input
          type="text"
          placeholder="Search files and folders..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2.5 bg-surface-100/80 dark:bg-surface-800/80 border border-transparent rounded-xl text-sm dark:text-white outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400/50 focus:bg-white dark:focus:bg-surface-800 transition-all duration-200 placeholder:text-surface-400"
        />
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 ml-auto pl-4">
        <button
          onClick={onSync}
          title="Sync"
          className="p-2.5 rounded-xl hover:bg-surface-100 dark:hover:bg-surface-800 transition-all duration-200 text-surface-500 dark:text-surface-400 hover:text-primary-600 dark:hover:text-primary-400 hover:scale-105 active:scale-95"
        >
          <RefreshCw size={18} />
        </button>
        
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-2.5 rounded-xl hover:bg-surface-100 dark:hover:bg-surface-800 transition-all duration-200 text-surface-500 dark:text-surface-400 hover:scale-105 active:scale-95"
        >
          {darkMode ? (
            <Sun size={18} className="text-amber-500" />
          ) : (
            <Moon size={18} />
          )}
        </button>

        <div className="h-6 w-px bg-surface-200 dark:bg-surface-700 mx-1" />

        {/* View Mode Toggle */}
        <div className="flex bg-surface-100 dark:bg-surface-800 rounded-xl p-1 gap-0.5">
          {[
            { mode: "grid", icon: LayoutGrid },
            { mode: "list", icon: List },
            { mode: "details", icon: LayoutList },
          ].map(({ mode, icon: Icon }) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`p-1.5 rounded-lg transition-all duration-200 ${
                viewMode === mode
                  ? "bg-white dark:bg-surface-700 shadow-sm text-primary-600 dark:text-primary-400"
                  : "text-surface-400 hover:text-surface-600 dark:hover:text-surface-300"
              }`}
            >
              <Icon size={16} />
            </button>
          ))}
        </div>

        <div className="h-6 w-px bg-surface-200 dark:bg-surface-700 mx-1" />

        <button
          onClick={onUploadClick}
          className="btn btn-primary h-10 px-5 text-sm gap-2"
        >
          <Upload size={16} />
          <span className="hidden sm:inline">Upload</span>
        </button>
      </div>
    </header>
  );
};

export default Header;
