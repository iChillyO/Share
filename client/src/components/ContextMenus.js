import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Trash2, Folder, Download, Edit, Copy as CopyIcon, Scissors } from "lucide-react";

const ContextMenus = ({ contextMenu, setContextMenu, setModalType, setInputValue, setActiveItem, handleDownload, handleBulkDownload, selectedIds, clipboard, onCopy, onCut, onPaste }) => {
  if (!contextMenu) return null;

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-[60]"
        onClick={() => setContextMenu(null)}
        onContextMenu={(e) => {
          e.preventDefault();
          setContextMenu(null);
        }}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: -10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        style={{ top: contextMenu.y, left: contextMenu.x }}
        className="fixed z-[70] w-60 bg-white dark:bg-slate-900 shadow-2xl rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden ring-1 ring-black/5"
      >
        {contextMenu.type === "global" ? (
          <div className="p-2 space-y-1 bg-slate-900">
             <div className="px-3 py-2 text-[10px] font-black uppercase text-slate-400 tracking-widest border-b border-slate-800/50 mb-1">
              Directory
            </div>
            <button
              onClick={() => {
                setInputValue("");
                setModalType("folder");
                setContextMenu(null);
              }}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-800 text-blue-500 transition-colors"
            >
              <Plus size={18} />
              <span className="text-xs font-bold">New Folder</span>
            </button>
            <div className="h-px bg-slate-800 mx-2 my-1" />
            <button
              onClick={() => document.getElementById("file-input-context").click()}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-800 text-slate-300 transition-colors"
            >
              <Folder size={18} />
              <span className="text-xs font-bold">Upload Files</span>
            </button>
            {/* PASTE OPTION */}
             <div className="h-px bg-slate-800 mx-2 my-1" />
             <button
                disabled={!clipboard || clipboard.items.length === 0}
                onClick={onPaste}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors ${!clipboard || clipboard.items.length === 0 ? "opacity-50 cursor-not-allowed text-slate-600" : "hover:bg-slate-800 text-green-500"}`}
            >
                 <Edit size={18} /> {/* Icon placeholder */}
                 <span className="text-xs font-bold">Paste</span>
            </button>
          </div>
        ) : (

          <>
            <div className="px-4 py-3 bg-slate-50 dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800">
              <p className="text-xs font-bold truncate dark:text-white">
                {selectedIds.size > 1 && selectedIds.has(contextMenu.item.id) 
                  ? `${selectedIds.size} Items Selected` 
                  : contextMenu.item.name}
              </p>
            </div>
            <div className="p-2 space-y-1">
              <button
                onClick={() => {
                   if (selectedIds.size > 1 && selectedIds.has(contextMenu.item.id)) handleBulkDownload();
                   else handleDownload(contextMenu.item);
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
              >
                <Download size={18} />
                <span className="text-xs font-bold">
                    {selectedIds.size > 1 && selectedIds.has(contextMenu.item.id) ? "Download All" : "Download"}
                </span>
              </button>
              
              {/* Rename only allowed for single selection */}
              {!(selectedIds.size > 1 && selectedIds.has(contextMenu.item.id)) && (
                  <button
                    onClick={() => {
                      setInputValue(contextMenu.item.name);
                      setActiveItem(contextMenu.item);
                      setModalType("rename");
                      setContextMenu(null);
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                  >
                    <Edit size={18} />
                    <span className="text-xs font-bold">Rename</span>
                  </button>
              )}
              
              <div className="h-px bg-slate-100 dark:bg-slate-800 mx-2 my-1" />
              
              <button
                onClick={() => onCopy(contextMenu.item)}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
              >
                <CopyIcon size={18} />
                <span className="text-xs font-bold">Copy</span>
              </button>
              
               <button
                onClick={() => onCut(contextMenu.item)}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
              >
                <Scissors size={18} />
                <span className="text-xs font-bold">Cut</span>
              </button>
              <div className="h-px bg-slate-100 dark:bg-slate-800 mx-2 my-1" />
              <button
                onClick={() => {
                  setActiveItem(contextMenu.item);
                  setModalType("delete");
                  setContextMenu(null);
                }}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-red-500/10 text-red-500 transition-colors"
              >
                <Trash2 size={18} />
                <span className="text-xs font-bold">Remove Permanently</span>
              </button>
            </div>
          </>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

export default ContextMenus;
