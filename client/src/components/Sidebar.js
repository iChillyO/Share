import React from "react";
import { motion } from "framer-motion";
import { X, Folder, Layers, Download, Link2, Check } from "lucide-react";
import FileIcon from "./FileIcon";
import { formatBytes } from "../utils";
import toast from "react-hot-toast";

const Sidebar = ({ selectedIds, items, onClose, onDownloadBulk }) => {
  // Derive selected item(s) from IDs and items list
  const selectedItems = items.filter(i => selectedIds.has(i.id));
  const count = selectedIds.size;
  const singleItem = count === 1 ? selectedItems[0] : null;

  const handleCopyLink = () => {
    if (!singleItem) return;
    const url = singleItem.isFolder
      ? `${window.location.origin}/?folder=${singleItem.id}`
      : `${window.location.origin}/download/${singleItem.name}`;
    
    navigator.clipboard.writeText(url);
    toast.success("Link copied to clipboard");
  };

  return (
    <motion.aside
      key="sidebar"
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: 320, opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      transition={{ type: "spring", stiffness: 300, damping: 30 }}
      className="bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full flex flex-col shrink-0 z-10 shadow-xl"
      onClick={(e) => e.stopPropagation()} // Prevent closing/clearing selection when clicking sidebar
    >
      <div className="flex-1 overflow-y-auto p-6 scrollbar-hide">
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-sm font-black uppercase text-slate-400 tracking-widest">
            {count > 1 ? `${count} Selected` : "File Details"}
          </h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full text-slate-400 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {count === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 opacity-40">
            <span className="font-bold text-slate-400 text-center uppercase tracking-widest text-xs">
              No Selection
            </span>
            <p className="text-[10px] text-slate-400 mt-2 max-w-[150px] text-center">
              Select a item to view its details
            </p>
          </div>
        ) : count === 1 && singleItem ? (
          <>
            <div className="flex flex-col items-center mb-8">
              <div className="w-24 h-24 mb-4 flex items-center justify-center bg-slate-50 dark:bg-slate-800 rounded-3xl shadow-inner">
                {singleItem.isFolder ? (
                  <Folder size={48} className="text-yellow-500" />
                ) : (
                  <FileIcon ext={singleItem.name?.split(".").pop()} size={48} />
                )}
              </div>
              <h2 className="text-center font-bold dark:text-white mb-2 break-all px-2">
                {singleItem.name}
              </h2>
              <span className="text-xs font-black uppercase text-slate-400 bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-full">
                {singleItem.isFolder ? "Folder" : singleItem.name?.split(".").pop()}
              </span>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl space-y-3 border border-slate-100 dark:border-slate-700/50">
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Type</span>
                <span className="font-bold dark:text-slate-200">
                  {singleItem.isFolder ? "Directory" : "File"}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Size</span>
                <span className="font-bold dark:text-slate-200">
                  {singleItem.isFolder ? "--" : formatBytes(singleItem.size)}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-400">Modified</span>
                <span className="font-bold dark:text-slate-200">
                  {new Date(singleItem.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 opacity-50">
            <Layers size={64} className="mb-4 text-slate-300 dark:text-slate-600" />
            <p className="font-bold text-slate-400 text-center">
              {count} items selected
            </p>
          </div>
        )}
      </div>

      <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 backdrop-blur-sm">
        <div className="flex flex-col gap-2">
          {count === 1 && singleItem && (
             <button
               onClick={handleCopyLink}
               className="btn btn-secondary w-full py-3 text-xs flex items-center justify-center gap-2"
             >
               <Link2 size={16} /> Copy Link
             </button>
          )}

          {count === 1 && singleItem ? (
            !singleItem.isFolder ? (
              <button
                onClick={() => window.location.href = `/api/files/${singleItem.id}/download`}
                className="btn btn-primary w-full py-3 text-xs flex items-center justify-center gap-2"
              >
                <Download size={16} /> Download
              </button>
            ) : (
              <button
                onClick={() => window.location.href = `/api/download-folder/${singleItem.id}`}
                className="btn btn-primary w-full py-3 text-xs flex items-center justify-center gap-2"
              >
                <Download size={16} /> Download Zip
              </button>
            )
          ) : (
            <button
              onClick={onDownloadBulk}
              className="btn btn-primary w-full py-3 text-xs flex items-center justify-center gap-2"
            >
              <Download size={16} /> Download Selected ({count})
            </button>
          )}
        </div>
      </div>
    </motion.aside>
  );
};

export default Sidebar;
