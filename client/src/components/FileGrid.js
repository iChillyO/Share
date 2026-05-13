import React from "react";
import { AnimatePresence } from "framer-motion";
import { MousePointer2, ChevronRight, ArrowUpDown, Loader2 } from "lucide-react";
import FileItem from "./FileItem";
import BreadcrumbItem from "./BreadcrumbItem";

const FileGrid = ({
  loading,
  sortedItems,
  viewMode,
  selectedIds,
  itemRefs,
  handleSelection,
  navigateTo,
  handleItemContextMenu,
  moveItem,
  handlePreview,
  breadcrumbs,
  currentFolder,
  selectionBox,
  handleMouseDown,
  handleMouseMove,
  handleMouseUp,
  handleContainerClick,
  handleGlobalContextMenu,
  setActiveItem,
  setContextMenu,
  setSelectedIds,
  setSortBy,
  setSortOrder,
  sortOrder,
  handleRootDrop
}) => {
  return (
    <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex flex-col min-w-0 relative">
          <div className="bg-white/50 dark:bg-slate-900/50 border-b dark:border-slate-800 shrink-0">
            <div className="max-w-7xl mx-auto px-6 h-12 flex items-center justify-between">
              <div className="flex items-center gap-1 text-xs font-bold overflow-hidden">
                <BreadcrumbItem
                  name="Root"
                  isActive={currentFolder === null}
                  onDrop={(itemId) => handleRootDrop(itemId)}
                  onClick={() => navigateTo(null)}
                />
                {breadcrumbs.map((b) => (
                  <React.Fragment key={b.id}>
                    <ChevronRight size={12} className="text-slate-300 mx-1 shrink-0" />
                    <BreadcrumbItem
                      name={b.name}
                      isActive={currentFolder === b.id}
                      onDrop={(itemId) => moveItem(itemId, b.id)}
                      onClick={() => navigateTo(b)} // Pass object to match usage
                    />
                  </React.Fragment>
                ))}
              </div>
              <div className="flex items-center gap-4 ml-4 shrink-0">
                <button
                  onClick={() => {
                    setSortBy("name");
                    setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                  }}
                  className="flex items-center gap-1.5 text-[10px] font-black uppercase text-slate-400 hover:text-primary-600 transition-colors"
                >
                  Name <ArrowUpDown size={10} />
                </button>
                <button
                  onClick={() => {
                    setSortBy("size");
                    setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                  }}
                  className="flex items-center gap-1.5 text-[10px] font-black uppercase text-slate-400 hover:text-primary-600 transition-colors"
                >
                  Size <ArrowUpDown size={10} />
                </button>
              </div>
            </div>
          </div>
        <main
          className="flex-1 overflow-y-auto relative"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onClick={() => {
            setContextMenu(null);
            handleContainerClick();
          }}
          onContextMenu={handleGlobalContextMenu}
        >
        <div className="max-w-7xl mx-auto px-6 py-8">
          {selectionBox && (
              <div 
                className="absolute border border-primary-500 bg-primary-500/10 z-50 pointer-events-none"
                style={{
                    left: selectionBox.x,
                    top: selectionBox.y,
                    width: selectionBox.width,
                    height: selectionBox.height
                }}
              />
          )}
          {loading ? (
            <div className="flex justify-center py-40">
              <Loader2 className="w-10 h-10 animate-spin text-primary-600" />
            </div>
          ) : (
            <div
              className={
                viewMode === "grid"
                  ? "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7 gap-6"
                  : viewMode === "list"
                    ? "flex flex-col gap-1.5"
                    : viewMode === "details"
                      ? "w-full"
                      : ""
              }
            >
              {viewMode === "details" && (
                <div className="flex items-center px-4 py-3 text-[11px] font-black uppercase text-slate-400 border-b dark:border-slate-800 mb-3 sticky top-0 bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur-sm z-10">
                  <div className="flex-[4]">Name</div>
                  <div className="flex-1 text-center">Size</div>
                  <div className="flex-1 text-right">Modified Date</div>
                </div>
              )}

              <AnimatePresence mode="popLayout">
                {sortedItems.map((item) => (
                  <FileItem
                    key={item.id}
                    ref={(el) => {
                        if (el) itemRefs.current.set(item.id, el);
                        else itemRefs.current.delete(item.id);
                    }}
                    item={item}
                    viewMode={viewMode}
                    isSelected={selectedIds.has(item.id)}
                    onSelect={(item, e) => handleSelection(item, e)}
                    onOpen={navigateTo}
                    onContext={handleItemContextMenu}
                    onMove={moveItem}
                    onPreview={handlePreview}
                  />
                ))}
              </AnimatePresence>

              {!loading && sortedItems.length === 0 && (
                <div className="col-span-full flex flex-col items-center justify-center py-32 opacity-20 grayscale select-none">
                  <MousePointer2 size={64} className="mb-6 text-slate-400" />
                  <p className="font-black uppercase tracking-[0.3em] text-lg dark:text-white">
                    This directory is empty
                  </p>
                  <p className="text-xs mt-3 dark:text-white font-bold opacity-60">
                    RIGHT-CLICK OR DROP FILES TO BEGIN
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
        </main>
        </div>
    </div>
  );
};

export default FileGrid;
