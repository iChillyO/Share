import React from "react";
import { Search, Upload, Sun, Moon, LayoutGrid, List, LayoutList, RefreshCw } from "lucide-react";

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
    <header className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 sticky top-0 z-50 h-16 flex items-center px-6 shrink-0">
      <div
        className="flex items-center gap-3 mr-10 cursor-pointer"
        onClick={onNavigateRoot}
      >
        <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-primary-500/20">
          <Upload size={20} />
        </div>
        <span className="text-2xl font-black dark:text-white tracking-tighter uppercase">
          Sobhi Hosting
        </span>
      </div>

      <div className="flex-1 max-w-md relative">
        <Search
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          size={16}
        />
        <input
          type="text"
          placeholder="Search files..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-2 bg-slate-100 dark:bg-slate-800 border-none rounded-xl text-sm dark:text-white outline-none focus:ring-2 focus:ring-primary-500/20 transition-all"
        />
      </div>

      <div className="flex items-center gap-3 ml-auto">
        <button
            onClick={() => {
                onSync && onSync();
            }}
            title="Sync with Disk"
            className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all text-slate-600 dark:text-slate-300"
        >
            <RefreshCw size={22} />
        </button>
        <button
          onClick={() => setDarkMode(!darkMode)}
          className="p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-all text-slate-600 dark:text-slate-300"
        >
          {darkMode ? (
            <Sun size={22} className="text-yellow-500" />
          ) : (
            <Moon size={22} />
          )}
        </button>
        <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 mx-1" />
        <div className="flex bg-slate-100 dark:bg-slate-800 rounded-xl p-1 shadow-inner">
          <button
            onClick={() => setViewMode("grid")}
            className={`p-1.5 rounded-lg transition-all ${viewMode === "grid" ? "bg-white dark:bg-slate-700 shadow text-primary-600" : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"}`}
          >
            <LayoutGrid size={18} />
          </button>
          <button
            onClick={() => setViewMode("list")}
            className={`p-1.5 rounded-lg transition-all ${viewMode === "list" ? "bg-white dark:bg-slate-700 shadow text-primary-600" : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"}`}
          >
            <List size={18} />
          </button>
          <button
            onClick={() => setViewMode("details")}
            className={`p-1.5 rounded-lg transition-all ${viewMode === "details" ? "bg-white dark:bg-slate-700 shadow text-primary-600" : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"}`}
          >
            <LayoutList size={18} />
          </button>
        </div>
        <button
          onClick={onUploadClick}
          className="btn btn-primary h-11 px-6 font-black tracking-tight shadow-xl shadow-primary-500/20 hover:scale-[1.02] active:scale-95 transition-all"
        >
          UPLOAD
        </button>
      </div>
    </header>
  );
};

export default Header;
