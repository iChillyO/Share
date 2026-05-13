import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Plus, Trash2, FolderUp, Download, Edit, Copy as CopyIcon, Scissors, ClipboardPaste } from "lucide-react";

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
        initial={{ opacity: 0, scale: 0.95, y: -5 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ duration: 0.15, ease: "easeOut" }}
        style={{ top: contextMenu.y, left: contextMenu.x }}
        className="fixed z-[70] w-56 bg-white dark:bg-surface-900 shadow-elevated rounded-xl border border-surface-200/80 dark:border-surface-700/50 overflow-hidden p-1.5"
      >
        {contextMenu.type === "global" ? (
          <div className="space-y-0.5">
            <div className="px-3 py-1.5 text-[11px] font-semibold uppercase text-surface-400 tracking-wider">
              Actions
            </div>
            <button
              onClick={() => {
                setInputValue("");
                setModalType("folder");
                setContextMenu(null);
              }}
              className="ctx-btn text-primary-600 dark:text-primary-400"
            >
              <Plus size={16} />
              <span>New Folder</span>
            </button>
            <button
              onClick={() => document.getElementById("file-input-context").click()}
              className="ctx-btn"
            >
              <FolderUp size={16} />
              <span>Upload Files</span>
            </button>
            <div className="h-px bg-surface-100 dark:bg-surface-800 mx-2 my-1" />
            <button
              disabled={!clipboard || clipboard.items.length === 0}
              onClick={onPaste}
              className={`ctx-btn ${!clipboard || clipboard.items.length === 0 ? "opacity-40 cursor-not-allowed" : "text-green-600 dark:text-green-400"}`}
            >
              <ClipboardPaste size={16} />
              <span>Paste</span>
            </button>
          </div>
        ) : (
          <>
            <div className="px-3 py-2 mb-1">
              <p className="text-xs font-medium text-surface-500 truncate">
                {selectedIds.size > 1 && selectedIds.has(contextMenu.item.id)
                  ? `${selectedIds.size} items selected`
                  : contextMenu.item.name}
              </p>
            </div>
            <div className="space-y-0.5">
              <button
                onClick={() => {
                  if (selectedIds.size > 1 && selectedIds.has(contextMenu.item.id)) handleBulkDownload();
                  else handleDownload(contextMenu.item);
                }}
                className="ctx-btn"
              >
                <Download size={16} />
                <span>{selectedIds.size > 1 && selectedIds.has(contextMenu.item.id) ? "Download All" : "Download"}</span>
              </button>

              {!(selectedIds.size > 1 && selectedIds.has(contextMenu.item.id)) && (
                <button
                  onClick={() => {
                    setInputValue(contextMenu.item.name);
                    setActiveItem(contextMenu.item);
                    setModalType("rename");
                    setContextMenu(null);
                  }}
                  className="ctx-btn"
                >
                  <Edit size={16} />
                  <span>Rename</span>
                </button>
              )}

              <div className="h-px bg-surface-100 dark:bg-surface-800 mx-2 my-1" />

              <button onClick={() => onCopy(contextMenu.item)} className="ctx-btn">
                <CopyIcon size={16} />
                <span>Copy</span>
              </button>

              <button onClick={() => onCut(contextMenu.item)} className="ctx-btn">
                <Scissors size={16} />
                <span>Cut</span>
              </button>

              <div className="h-px bg-surface-100 dark:bg-surface-800 mx-2 my-1" />

              <button
                onClick={() => {
                  setActiveItem(contextMenu.item);
                  setModalType("delete");
                  setContextMenu(null);
                }}
                className="ctx-btn text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20"
              >
                <Trash2 size={16} />
                <span>Delete</span>
              </button>
            </div>
          </>
        )}
      </motion.div>
    </AnimatePresence>
  );
};

export default ContextMenus;
