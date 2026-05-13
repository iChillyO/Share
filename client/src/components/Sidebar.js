import React from "react";
import { motion } from "framer-motion";
import { X, Folder, Layers, Download, Link2 } from "lucide-react";
import FileIcon from "./FileIcon";
import { formatBytes } from "../utils";
import toast from "react-hot-toast";

const Sidebar = ({ selectedIds, items, onClose, onDownloadBulk }) => {
  const selectedItems = items.filter(i => selectedIds.has(i.id));
  const count = selectedIds.size;
  const singleItem = count === 1 ? selectedItems[0] : null;

  const handleCopyLink = () => {
    if (!singleItem) return;
    const url = singleItem.isFolder
      ? `${window.location.origin}/?folder=${singleItem.id}`
      : `${window.location.origin}/download/${singleItem.name}`;
    navigator.clipboard.writeText(url);
    toast.success("Link copied!");
  };

  return (
    <motion.aside
      key="sidebar"
      initial={{ width: 0, opacity: 0 }}
      animate={{ width: 320, opacity: 1 }}
      exit={{ width: 0, opacity: 0 }}
      transition={{ type: "spring", stiffness: 400, damping: 35 }}
      className="bg-white/80 dark:bg-surface-900/80 backdrop-blur-xl border-l border-surface-200/50 dark:border-surface-800/50 h-full flex flex-col shrink-0 z-10"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex-1 overflow-y-auto p-6 scrollbar-thin">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-xs font-semibold uppercase text-surface-400 tracking-wider">
            {count > 1 ? `${count} Selected` : "Details"}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-surface-100 dark:hover:bg-surface-800 rounded-lg text-surface-400 hover:text-surface-600 transition-all duration-200"
          >
            <X size={16} />
          </button>
        </div>

        {count === 0 ? (
          <div className="flex flex-col items-center justify-center py-20">
            <div className="w-16 h-16 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center mb-4">
              <Layers size={24} className="text-surface-300 dark:text-surface-600" />
            </div>
            <p className="text-sm font-medium text-surface-400 text-center">
              Select a file to view details
            </p>
          </div>
        ) : count === 1 && singleItem ? (
          <>
            {/* File Preview */}
            <div className="flex flex-col items-center mb-6">
              <div className="w-20 h-20 mb-4 flex items-center justify-center bg-surface-100 dark:bg-surface-800 rounded-2xl">
                {singleItem.isFolder ? (
                  <Folder size={40} className="text-amber-500" />
                ) : (
                  <FileIcon ext={singleItem.name?.split(".").pop()} size={40} />
                )}
              </div>
              <h2 className="text-center font-semibold text-surface-800 dark:text-white mb-2 break-all px-2 text-sm">
                {singleItem.name}
              </h2>
              <span className="badge bg-surface-100 dark:bg-surface-800 text-surface-500 dark:text-surface-400">
                {singleItem.isFolder ? "Folder" : singleItem.name?.split(".").pop()?.toUpperCase()}
              </span>
            </div>

            {/* File Info */}
            <div className="p-4 bg-surface-50 dark:bg-surface-800/50 rounded-xl space-y-3 border border-surface-100 dark:border-surface-700/50">
              <div className="flex justify-between text-sm">
                <span className="text-surface-400">Type</span>
                <span className="font-medium text-surface-700 dark:text-surface-200">
                  {singleItem.isFolder ? "Directory" : "File"}
                </span>
              </div>
              <div className="h-px bg-surface-200 dark:bg-surface-700" />
              <div className="flex justify-between text-sm">
                <span className="text-surface-400">Size</span>
                <span className="font-medium text-surface-700 dark:text-surface-200">
                  {singleItem.isFolder ? "--" : formatBytes(singleItem.size)}
                </span>
              </div>
              <div className="h-px bg-surface-200 dark:bg-surface-700" />
              <div className="flex justify-between text-sm">
                <span className="text-surface-400">Modified</span>
                <span className="font-medium text-surface-700 dark:text-surface-200">
                  {new Date(singleItem.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-10">
            <div className="w-16 h-16 rounded-full bg-primary-50 dark:bg-primary-950/30 flex items-center justify-center mb-4">
              <Layers size={28} className="text-primary-500" />
            </div>
            <p className="font-semibold text-surface-600 dark:text-surface-300 text-center text-sm">
              {count} items selected
            </p>
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="p-5 border-t border-surface-200/50 dark:border-surface-800/50 bg-surface-50/50 dark:bg-surface-900/50 backdrop-blur-sm">
        <div className="flex flex-col gap-2">
          {count === 1 && singleItem && (
            <button
              onClick={handleCopyLink}
              className="btn btn-secondary w-full py-2.5 text-sm gap-2"
            >
              <Link2 size={15} /> Copy Link
            </button>
          )}

          {count === 1 && singleItem ? (
            !singleItem.isFolder ? (
              <button
                onClick={() => window.location.href = `/api/files/${singleItem.id}/download`}
                className="btn btn-primary w-full py-2.5 text-sm gap-2"
              >
                <Download size={15} /> Download
              </button>
            ) : (
              <button
                onClick={() => window.location.href = `/api/download-folder/${singleItem.id}`}
                className="btn btn-primary w-full py-2.5 text-sm gap-2"
              >
                <Download size={15} /> Download Zip
              </button>
            )
          ) : (
            <button
              onClick={onDownloadBulk}
              className="btn btn-primary w-full py-2.5 text-sm gap-2"
            >
              <Download size={15} /> Download ({count})
            </button>
          )}
        </div>
      </div>
    </motion.aside>
  );
};

export default Sidebar;
