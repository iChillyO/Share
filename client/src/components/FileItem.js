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
      size={viewMode === "grid" ? 48 : 20}
      className="text-yellow-500 fill-yellow-500/10 group-hover:scale-110 transition-transform duration-300"
    />
  ) : (
    <FileIcon
      ext={item.name.split(".").pop().toLowerCase()}
      size={viewMode === "grid" ? 40 : 20}
    />
  );

  if (viewMode === "list") {
    return (
      <div
        ref={ref}
        draggable
        onDragStart={handleDragStart}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onContextMenu={(e) => onContext(e, item)}
        className={`file-item flex items-center gap-4 px-4 py-2.5 rounded-xl hover:bg-white dark:hover:bg-slate-800 transition-all cursor-pointer group border border-transparent hover:border-slate-100 dark:hover:border-slate-700 ${isOver || isSelected ? "bg-primary-50 dark:bg-primary-900/20 border-primary-500 shadow-lg ring-1 ring-primary-500" : ""}`}
      >
        {icon}
        <span className="text-xs font-bold dark:text-slate-200 flex-1 truncate">
          {item.name}
        </span>
        <span className="text-[10px] text-slate-400 font-black uppercase opacity-0 group-hover:opacity-100 transition-opacity">
          {!item.isFolder && formatBytes(item.size)}
        </span>
      </div>
    );
  }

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
        className={`flex items-center px-4 py-2.5 rounded-xl hover:bg-white dark:hover:bg-slate-800 transition-all cursor-pointer border border-transparent hover:border-slate-100 dark:hover:border-slate-700 ${isOver || isSelected ? "bg-primary-50 dark:bg-primary-900/20 border-primary-500 shadow-lg ring-1 ring-primary-500" : ""}`}
      >
        <div className="flex-[4] flex items-center gap-4 truncate text-xs font-bold dark:text-slate-200 leading-none">
          {icon} {item.name}
        </div>
        <div className="flex-1 text-center text-slate-400 font-black uppercase text-[10px]">
          {!item.isFolder ? formatBytes(item.size) : "--"}
        </div>
        <div className="flex-1 text-right text-slate-400 text-[10px] font-medium tracking-tight">
          {new Date(item.createdAt).toLocaleDateString()}
        </div>
      </div>
    );
  }

  return (
    <motion.div
      ref={ref}
      draggable
      onDragStart={handleDragStart}
      className={`file-item card p-5 flex flex-col items-center gap-3 group cursor-pointer hover:border-primary-500 dark:hover:border-primary-700 transition-all ${isOver || isSelected ? "ring-2 ring-primary-500 bg-primary-50 dark:bg-primary-900/10 shadow-2xl" : ""}`}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
      onContextMenu={(e) => onContext(e, item)}
    >
      <div className="w-16 h-16 flex items-center justify-center group-hover:scale-110 transition-transform duration-500">
        {icon}
      </div>
      <span
        className="text-xs font-bold dark:text-slate-200 truncate w-full text-center px-1"
        title={item.name}
      >
        {item.name}
      </span>
      {!item.isFolder && (
        <span className="text-[9px] text-slate-400 font-black uppercase tracking-tighter opacity-60">
          {formatBytes(item.size)}
        </span>
      )}
    </motion.div>
  );
});

export default FileItem;
