import React, { useState } from "react";
import { motion } from "framer-motion";
import { Folder } from "lucide-react";
import FileIcon from "./FileIcon";
import { formatBytes } from "../utils";

const FileItem = React.forwardRef(({ item, viewMode, onOpen, onContext, onMove, onPreview, onSelect, isSelected }, ref) => {
  const [isOver, setIsOver] = useState(false);

  const handleDragStart = (e) => {
    e.dataTransfer.setData("itemId", item.id);
    e.dataTransfer.setData("application/x-filehost-item", "true");
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e) => {
    if (item.isFolder) {
      e.preventDefault();
      setIsOver(true);
    }
  };

  const handleDrop = (e) => {
    if (item.isFolder) {
      e.preventDefault();
      setIsOver(false);
      const itemId = e.dataTransfer.getData("itemId");
      if (itemId) onMove(itemId, item.id);
    }
  };

  const handleDoubleClick = () => {
    if (item.isFolder) onOpen(item);
    else onPreview(item);
  };

  const handleClick = (e) => {
    e.stopPropagation();
    onSelect(item, e);
  };

  const icon = item.isFolder ? (
    <Folder
      size={viewMode === "grid" ? 40 : 18}
      className="text-amber-500 fill-amber-500/10 group-hover:scale-105 transition-transform duration-300"
    />
  ) : (
    <FileIcon
      ext={item.name.split(".").pop().toLowerCase()}
      size={viewMode === "grid" ? 36 : 18}
    />
  );

  // List View
  if (viewMode === "list") {
    return (
      <div
        ref={ref}
        draggable
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={() => setIsOver(false)}
        onDrop={handleDrop}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onContextMenu={(e) => onContext(e, item)}
        className={`file-item flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-150 cursor-pointer group
          ${isSelected
            ? "bg-primary-50 dark:bg-primary-950/30 border border-primary-200 dark:border-primary-800 shadow-sm"
            : isOver
            ? "bg-primary-50 dark:bg-primary-950/20 border border-primary-300"
            : "border border-transparent hover:bg-surface-100 dark:hover:bg-surface-800/50"
          }`}
      >
        <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-surface-100 dark:bg-surface-800 group-hover:bg-surface-200 dark:group-hover:bg-surface-700 transition-colors">
          {icon}
        </div>
        <span className="text-sm font-medium text-surface-700 dark:text-surface-200 flex-1 truncate">
          {item.name}
        </span>
        <span className="text-xs text-surface-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
          {!item.isFolder && formatBytes(item.size)}
        </span>
      </div>
    );
  }

  // Details View
  if (viewMode === "details") {
    return (
      <div
        ref={ref}
        draggable
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={() => setIsOver(false)}
        onDrop={handleDrop}
        onContextMenu={(e) => onContext(e, item)}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        className={`file-item flex items-center px-4 py-3 rounded-xl transition-all duration-150 cursor-pointer group
          ${isSelected
            ? "bg-primary-50 dark:bg-primary-950/30 border border-primary-200 dark:border-primary-800 shadow-sm"
            : isOver
            ? "bg-primary-50 dark:bg-primary-950/20 border border-primary-300"
            : "border border-transparent hover:bg-surface-100 dark:hover:bg-surface-800/50"
          }`}
      >
        <div className="flex-[4] flex items-center gap-3 truncate">
          <div className="w-8 h-8 flex items-center justify-center rounded-lg bg-surface-100 dark:bg-surface-800 shrink-0">
            {icon}
          </div>
          <span className="text-sm font-medium text-surface-700 dark:text-surface-200 truncate">
            {item.name}
          </span>
        </div>
        <div className="flex-1 text-center text-xs text-surface-400 font-medium">
          {!item.isFolder ? formatBytes(item.size) : "--"}
        </div>
        <div className="flex-1 text-right text-xs text-surface-400">
          {new Date(item.createdAt).toLocaleDateString()}
        </div>
      </div>
    );
  }

  // Grid View (default)
  return (
    <motion.div
      ref={ref}
      draggable
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragLeave={() => setIsOver(false)}
      onDrop={handleDrop}
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.15 }}
      className={`file-item p-4 flex flex-col items-center gap-3 group cursor-pointer rounded-2xl border transition-all duration-200
        ${isSelected
          ? "bg-primary-50 dark:bg-primary-950/30 border-primary-200 dark:border-primary-800 shadow-md"
          : isOver
          ? "bg-primary-50 dark:bg-primary-950/20 border-primary-300 shadow-md"
          : "bg-white dark:bg-surface-800/60 border-surface-200/60 dark:border-surface-700/40 hover:border-surface-300 dark:hover:border-surface-600 hover:shadow-soft"
        }`}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onContextMenu={(e) => onContext(e, item)}
    >
      <div className="w-14 h-14 flex items-center justify-center rounded-xl bg-surface-50 dark:bg-surface-900/50 group-hover:bg-surface-100 dark:group-hover:bg-surface-800 transition-all duration-300 group-hover:scale-105">
        {icon}
      </div>
      <span
        className="text-xs font-medium text-surface-700 dark:text-surface-300 truncate w-full text-center px-1 leading-tight"
        title={item.name}
      >
        {item.name}
      </span>
      {!item.isFolder && (
        <span className="text-[10px] text-surface-400 font-medium">
          {formatBytes(item.size)}
        </span>
      )}
    </motion.div>
  );
});

export default FileItem;
