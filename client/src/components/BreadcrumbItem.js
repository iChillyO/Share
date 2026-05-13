import React, { useState } from "react";

const BreadcrumbItem = ({ name, isActive, onClick, onDrop }) => {
  const [isOver, setIsOver] = useState(false);
  return (
    <button
      onClick={onClick}
      onDragOver={(e) => {
        e.preventDefault();
        setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsOver(false);
        const itemId = e.dataTransfer.getData("itemId");
        if (itemId) onDrop(itemId);
      }}
      className={`px-2 py-1 rounded-lg transition-all ${isActive ? "text-primary-600 bg-primary-50 dark:bg-primary-950/30" : "text-slate-400 hover:text-primary-600 dark:hover:text-white"} ${isOver ? "ring-2 ring-primary-500 scale-105" : ""}`}
    >
      {name}
    </button>
  );
};

export default BreadcrumbItem;
