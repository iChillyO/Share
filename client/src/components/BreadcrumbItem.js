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
      className={`px-2.5 py-1 rounded-lg text-sm font-medium transition-all duration-200
        ${isActive
          ? "text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/30"
          : "text-surface-500 hover:text-surface-700 dark:text-surface-400 dark:hover:text-surface-200 hover:bg-surface-100 dark:hover:bg-surface-800"
        }
        ${isOver ? "ring-2 ring-primary-500 scale-105 bg-primary-50 dark:bg-primary-950/30" : ""}
      `}
    >
      {name}
    </button>
  );
};

export default BreadcrumbItem;
