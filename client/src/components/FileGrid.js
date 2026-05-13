import React from "react";
import { AnimatePresence } from "framer-motion";
import { FolderOpen, ChevronRight, ArrowUpDown, Loader2 } from "lucide-react";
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
        {/* Breadcrumb Bar */}
        <div className="bg-white/60 dark:bg-surface-900/60 backdrop-blur-md border-b border-surface-200/50 dark:border-surface-800/50 shrink-0">
          <div className="max-w-7xl mx-auto px-6 h-12 flex items-center justify-between">
            <div className="flex items-center gap-0.5 text-sm overflow-hidden">
              <BreadcrumbItem
                name="Home"
                isActive={currentFolder === null}
                onDrop={(itemId) => handleRootDrop(itemId)}
                onClick={() => navigateTo(null)}
              />
              {breadcrumbs.map((b) => (
                <React.Fragment key={b.id}>
                  <ChevronRight size={14} className="text-surface-300 dark:text-surface-600 mx-0.5 shrink-0" />
                  <BreadcrumbItem
                    name={b.name}
                    isActive={currentFolder === b.id}
                    onDrop={(itemId) => moveItem(itemId, b.id)}
                    onClick={() => navigateTo(b)}
                  />
                </React.Fragment>
              ))}
            </div>
            
            {/* Sort Controls */}
            <div className="flex items-center gap-1 ml-4 shrink-0">
              <button
                onClick={() => {
                  setSortBy("name");
                  setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-surface-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-950/30 transition-all duration-200"
              >
                Name <ArrowUpDown size={12} />
              </button>
              <button
                onClick={() => {
                  setSortBy("size");
                  setSortOrder(sortOrder === "asc" ? "desc" : "asc");
                }}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-surface-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-950/30 transition-all duration-200"
              >
                Size <ArrowUpDown size={12} />
              </button>
            </div>
          </div>
        </div>

        {/* Main Content Area */}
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
          <div className="max-w-7xl mx-auto px-6 py-6">
            {/* Selection Box */}
            {selectionBox && (
              <div
                className="absolute border-2 border-primary-500/60 bg-primary-500/10 z-50 pointer-events-none rounded-lg"
                style={{
                  left: selectionBox.x,
                  top: selectionBox.y,
                  width: selectionBox.width,
                  height: selectionBox.height,
                }}
              />
            )}

            {loading ? (
              <div className="flex flex-col items-center justify-center py-40 gap-4">
                <Loader2 className="w-8 h-8 animate-spin text-primary-500" />
                <p className="text-sm text-surface-400 font-medium">Loading files...</p>
              </div>
            ) : (
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
                    : viewMode === "list"
                    ? "flex flex-col gap-1"
                    : viewMode === "details"
                    ? "w-full"
                    : ""
                }
              >
                {/* Details Header */}
                {viewMode === "details" && sortedItems.length > 0 && (
                  <div className="flex items-center px-4 py-3 text-xs font-semibold uppercase text-surface-400 tracking-wider border-b border-surface-200 dark:border-surface-800 mb-2 sticky top-0 bg-surface-50/90 dark:bg-surface-950/90 backdrop-blur-sm z-10 rounded-lg">
                    <div className="flex-[4]">Name</div>
                    <div className="flex-1 text-center">Size</div>
                    <div className="flex-1 text-right">Modified</div>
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

                {/* Empty State */}
                {!loading && sortedItems.length === 0 && (
                  <div className="col-span-full flex flex-col items-center justify-center py-32 select-none">
                    <div className="w-24 h-24 rounded-full bg-surface-100 dark:bg-surface-800 flex items-center justify-center mb-6">
                      <FolderOpen size={40} className="text-surface-300 dark:text-surface-600" />
                    </div>
                    <h3 className="text-lg font-semibold text-surface-400 dark:text-surface-500 mb-2">
                      No files here yet
                    </h3>
                    <p className="text-sm text-surface-400 dark:text-surface-600 max-w-xs text-center">
                      Drop files here or right-click to create a folder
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
