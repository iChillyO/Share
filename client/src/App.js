import React, { useState, useEffect, useRef } from "react";
import { Upload } from "lucide-react";
import { Toaster, toast } from "react-hot-toast";
import axios from "axios";
import { scanFiles } from "./utils";

// Components
import Header from "./components/Header";
import Sidebar from "./components/Sidebar";
import FileGrid from "./components/FileGrid";
import ContextMenus from "./components/ContextMenus";
import { 
  CreateFolderModal, 
  RenameModal, 
  DeleteModal, 
  UploadModal, 
  PreviewModal 
} from "./components/Modals";

// Hooks
import { useFiles } from "./hooks/useFiles";
import { useSelection } from "./hooks/useSelection";
import { useUpload } from "./hooks/useUpload";

const api = axios.create({ baseURL: "/api" });

const App = () => {
  // State
  const [currentFolder, setCurrentFolder] = useState(null);
  const [viewMode, setViewMode] = useState(localStorage.getItem("viewMode") || "grid");
  const [sortOrder, setSortOrder] = useState("asc");
  const [sortBy, setSortBy] = useState("name");
  const [search, setSearch] = useState("");
  const [darkMode, setDarkMode] = useState(localStorage.getItem("theme") === "dark");
  
  // UI State
  const [contextMenu, setContextMenu] = useState(null);
  const [modalType, setModalType] = useState(null);
  const [activeItem, setActiveItem] = useState(null);
  const [inputValue, setInputValue] = useState("");
  const [previewItem, setPreviewItem] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [clipboard, setClipboard] = useState(null); // { items: [], type: 'copy'|'cut' }
  const dragCounter = useRef(0);

  // Hooks
  const { files, loading, sortedItems, fetchFiles, moveItem, breadcrumbs } = useFiles(
    api, currentFolder, setCurrentFolder, search, sortBy, sortOrder
  );
  
  const { 
    selectedIds, setSelectedIds, selectionBox, itemRefs, 
    handleSelection, handleMouseDown, handleMouseMove, handleMouseUp, handleContainerClick 
  } = useSelection(sortedItems);

  const { 
    uploadQueue, setUploadQueue, uploading, progress, performUpload, 
    useChunking, setUseChunking 
  } = useUpload(
    api, currentFolder, fetchFiles, () => setModalType(null)
  );

  // Effects
  useEffect(() => {
    const handleLocationChange = () => {
      const params = new URLSearchParams(window.location.search);
      const folderId = params.get("folder");
      setCurrentFolder(folderId || null);
    };

    handleLocationChange();
    window.addEventListener("popstate", handleLocationChange);
    return () => window.removeEventListener("popstate", handleLocationChange);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      // Ignore if input/textarea is focused
      if (['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;

      if (e.key === "Delete") {
        if (selectedIds.size > 0) {
            // If multiple, just use first for name (modal handles one currently), or update modal handling
            // For now, let's assume activeItem serves as representative or fallback
            // But if we have selection, we should probably pass that context
            // Limitation: DeleteModal currently takes "itemName" string
            // Let's rely on activeItem if it's in selection, or fallback to first selected
            const toDelete = activeItem && selectedIds.has(activeItem.id) ? activeItem : sortedItems.find(i => selectedIds.has(i.id));
            if (toDelete) {
                setActiveItem(toDelete);
                setModalType("delete");
            }
        } else if (activeItem) {
            setModalType("delete");
        }
      }

      if (e.key === "F2") {
        if (selectedIds.size === 1) {
             const item = sortedItems.find(i => selectedIds.has(i.id));
             if (item) {
                 setActiveItem(item);
                 setInputValue(item.name);
                 setModalType("rename");
             }
        } else if (activeItem) {
             setInputValue(activeItem.name);
             setModalType("rename");
        }
      }
      
      if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
          e.preventDefault();
          setSelectedIds(new Set(sortedItems.map(i => i.id)));
      }

      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
          e.preventDefault();
          handleCopy();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'x') {
          e.preventDefault();
          handleCut();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
          e.preventDefault();
          handlePaste();
      }
    };
    
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIds, activeItem, sortedItems, setSelectedIds, clipboard, currentFolder]);

  // Handlers
  const navigateTo = (item) => {
    if (!item) {
      setCurrentFolder(null); // Root
      window.history.pushState({}, "", "/");
    } else if (item.isFolder || item.id) { // Handle breadcrumb object (has name/id) or file object
       // Check if item is just an ID or object?
       // from BreadcrumbItem onClick: item is breadcrumb object {id, name}
       // from FileItem onOpen: item is file object {id, isFolder...}
       if (item.id !== undefined) {
           setCurrentFolder(item.id);
           window.history.pushState({}, "", `/?folder=${item.id}`);
       }
    } else {
        // Preview logic handled by onPreview usually
        handlePreview(item);
    }
  };

  const handlePreview = (item) => {
      const ext = item.name.split('.').pop().toLowerCase();
      if (['jpg','png','jpeg','gif','mp4','webm','pdf'].includes(ext)) {
          setPreviewItem(item);
      } else {
          window.open(`/api/files/${item.id}/download`); // Use ID download
      }
  };

  const handleAction = async () => {
    try {
      if (modalType === "folder") {
        await api.post("/folders", { name: inputValue, parentId: currentFolder });
        toast.success("Folder created");
      } else if (modalType === "rename") {
        await api.patch(`/files/${activeItem.id}/rename`, { name: inputValue });
        toast.success("Renamed");
      } else if (modalType === "delete") {
        await api.delete(`/files/${activeItem.id}`);
        toast.success("Deleted");
      }
      fetchFiles();
      setModalType(null);
    } catch (e) {
      toast.error("Action failed");
    }
  };

  const handleCopy = (specificItem = null) => {
      let items = [];
      if (specificItem) {
          if (selectedIds.size > 0 && selectedIds.has(specificItem.id)) {
              items = sortedItems.filter(i => selectedIds.has(i.id));
          } else {
              items = [specificItem];
          }
      } else {
          items = sortedItems.filter(i => selectedIds.has(i.id));
      }

      if (items.length === 0) return;
      setClipboard({ items, type: 'copy' });
      toast.success(`Copied ${items.length} item(s)`);
  };

  const handleCut = (specificItem = null) => {
      let items = [];
      if (specificItem) {
          if (selectedIds.size > 0 && selectedIds.has(specificItem.id)) {
              items = sortedItems.filter(i => selectedIds.has(i.id));
          } else {
              items = [specificItem];
          }
      } else {
          items = sortedItems.filter(i => selectedIds.has(i.id));
      }

      if (items.length === 0) return;
      setClipboard({ items, type: 'cut' });
      toast.success(`Cut ${items.length} item(s)`);
  };

  const handlePaste = async () => {
      if (!clipboard || !clipboard.items.length) return;
      const targetId = currentFolder; 
      const itemIds = clipboard.items.map(i => i.id);
      
      try {
          if (clipboard.type === 'copy') {
              await api.post("/files/copy", { itemIds, targetParentId: targetId });
              toast.success("Pasted");
          } else if (clipboard.type === 'cut') {
              for (const item of clipboard.items) {
                  await api.patch(`/files/${item.id}/move`, { parentId: targetId });
              }
              toast.success("Moved");
              setClipboard(null); 
          }
          fetchFiles();
      } catch (e) {
          toast.error("Paste failed");
          console.error(e);
      }
  };

  const handleDownload = (item) => {
      if (item.isFolder) window.location.href = `/api/download-folder/${item.id}`;
      else window.location.href = `/api/files/${item.id}/download`;
      setContextMenu(null);
  };

  const handleBulkDownload = async () => {
      if (selectedIds.size === 0) return;
      try {
        // Create hidden form for download to avoid memory buffering
        const form = document.createElement('form');
        form.style.display = 'none';
        form.method = 'POST';
        form.action = '/api/download-zip';
        
        // Add JSON data
        const input = document.createElement('input');
        input.type = 'hidden';
        input.name = 'itemIds';
        input.value = JSON.stringify(Array.from(selectedIds)); // Send as JSON string
        form.appendChild(input); 
        
        document.body.appendChild(form);
        form.submit();
        document.body.removeChild(form);
      } catch (e) {
          toast.error("Download failed");
      }
  };

  return (
    <div 
        className="h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-primary-500/30"
        onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
        onDragEnter={(e) => { 
            e.preventDefault(); 
            e.stopPropagation();
            
            // Ignore internal drags
            if (e.dataTransfer.types.includes("application/x-filehost-item")) return;
            // Ensure it's files (OS drag)
            if (!e.dataTransfer.types.includes("Files")) return;

            dragCounter.current++;
            if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
                setDragActive(true);
            }
        }}
        onDragLeave={(e) => {
            e.preventDefault();
            e.stopPropagation();
            dragCounter.current--;
            if (dragCounter.current === 0) {
                setDragActive(false);
            }
        }}
        onDrop={async (e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragActive(false);
            dragCounter.current = 0;
            const items = e.dataTransfer.items ? await scanFiles(e.dataTransfer.items) : Array.from(e.dataTransfer.files);
            if (items.length) {
                setUploadQueue(items);
                setModalType("upload");
            }
        }}
    >
      <Toaster position="bottom-right" toastOptions={{ style: { background: '#333', color: '#fff' } }} />
      <Header 
        search={search} setSearch={setSearch} 
        darkMode={darkMode} setDarkMode={setDarkMode}
        viewMode={viewMode} setViewMode={setViewMode}
        onUploadClick={() => setModalType("upload")}
        onNavigateRoot={() => navigateTo(null)}
        onSync={async () => {
             try {
                 await api.post("/sync");
                 toast.success("Sync started");
             } catch(e) { toast.error("Sync failed"); }
        }}
      />

      <div className="flex-1 flex overflow-hidden">
        <FileGrid 
            loading={loading} sortedItems={sortedItems} viewMode={viewMode}
            selectedIds={selectedIds} itemRefs={itemRefs} handleSelection={handleSelection}
            navigateTo={navigateTo} handleItemContextMenu={(e, item) => {
                e.preventDefault(); e.stopPropagation();
                
                // Smart Selection Logic
                let newSelected = new Set(selectedIds);
                if (!newSelected.has(item.id)) {
                    // Right clicked item NOT in selection -> Select ONLY this item
                    newSelected = new Set([item.id]);
                    setSelectedIds(newSelected);
                }
                // Else: Right clicked item IS in selection -> Keep existing selection
                
                setContextMenu({ x: e.clientX, y: e.clientY, type: "item", item });
            }}
            moveItem={moveItem} handlePreview={handlePreview}
            breadcrumbs={breadcrumbs} currentFolder={currentFolder}
            selectionBox={selectionBox} handleMouseDown={handleMouseDown}
            handleMouseMove={handleMouseMove} handleMouseUp={handleMouseUp}
            handleContainerClick={handleContainerClick}
            handleGlobalContextMenu={(e) => {
                e.preventDefault(); setContextMenu({ x: e.clientX, y: e.clientY, type: "global" });
            }}
            setActiveItem={setActiveItem} setContextMenu={setContextMenu}
            setSelectedIds={setSelectedIds} setSortBy={setSortBy} setSortOrder={setSortOrder} sortOrder={sortOrder}
            handleRootDrop={(itemId) => moveItem(itemId, null)}
        />
        <Sidebar selectedIds={selectedIds} items={files} onClose={() => setSelectedIds(new Set())} onDownloadBulk={handleBulkDownload} />
      </div>

      <ContextMenus 
        contextMenu={contextMenu} setContextMenu={setContextMenu}
        setModalType={setModalType} setInputValue={setInputValue} setActiveItem={setActiveItem}
        handleDownload={handleDownload} handleBulkDownload={handleBulkDownload} selectedIds={selectedIds}
        clipboard={clipboard} setClipboard={setClipboard}
        onCopy={(item) => {
            handleCopy(item);
            setContextMenu(null);
        }}
        onCut={(item) => {
            handleCut(item);
            setContextMenu(null);
        }}
        onPaste={async () => {
            await handlePaste();
            setContextMenu(null);
        }}
      />
      
      <PreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
      <CreateFolderModal isOpen={modalType === "folder"} onClose={() => setModalType(null)} value={inputValue} setValue={setInputValue} onSubmit={handleAction} />
      <RenameModal isOpen={modalType === "rename"} onClose={() => setModalType(null)} value={inputValue} setValue={setInputValue} onSubmit={handleAction} />
      <DeleteModal isOpen={modalType === "delete"} onClose={() => setModalType(null)} itemName={activeItem?.name} onSubmit={handleAction} />
      <UploadModal 
        isOpen={modalType === "upload"} 
        onClose={() => setModalType(null)} 
        uploading={uploading} 
        uploadQueue={uploadQueue} 
        progress={progress} 
        onUpload={performUpload} 
        setUploadQueue={setUploadQueue} 
        useChunking={useChunking}
        setUseChunking={setUseChunking}
      />
      
      {dragActive && (
        <div className="absolute inset-0 z-50 bg-primary-500/10 backdrop-blur-sm border-4 border-primary-500 border-dashed m-4 rounded-3xl flex items-center justify-center pointer-events-none animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 p-10 rounded-3xl shadow-2xl flex flex-col items-center animate-bounce">
            <Upload size={64} className="text-primary-500 mb-4" />
            <h2 className="text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">
              Drop files here
            </h2>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
