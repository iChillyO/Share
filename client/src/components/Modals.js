import React, { useEffect } from "react";
import { X, Upload, Folder, CloudUpload } from "lucide-react";
import MediaContent from "./MediaContent";
import { formatBytes } from "../utils";

const Modal = ({ isOpen, onClose, title, children, footer, maxWidth = "max-w-md", onSubmit }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === "Escape") onClose();
      if (e.key === "Enter" && onSubmit) {
        if (e.target.tagName === "BUTTON") return;
        e.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose, onSubmit]);

  if (!isOpen) return null;
  
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-fade-in"
      onClick={onClose}
    >
      <div
        className={`bg-white dark:bg-surface-900 w-full ${maxWidth} rounded-2xl shadow-elevated overflow-hidden animate-scale-in border border-surface-200/50 dark:border-surface-700/50`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 flex justify-between items-center border-b border-surface-100 dark:border-surface-800">
          <h3 className="font-semibold text-surface-900 dark:text-white">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-surface-100 dark:hover:bg-surface-800 rounded-lg transition-colors text-surface-400 hover:text-surface-600"
          >
            <X size={18} />
          </button>
        </div>
        
        {/* Body */}
        <div className="p-6">{children}</div>
        
        {/* Footer */}
        {footer && (
          <div className="px-6 py-4 bg-surface-50 dark:bg-surface-950/50 border-t border-surface-100 dark:border-surface-800 flex justify-end gap-3">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export const PreviewModal = ({ item, onClose }) => (
  <Modal
    isOpen={!!item}
    onClose={onClose}
    title={item?.name}
    maxWidth="max-w-4xl"
  >
    <div className="bg-surface-950 rounded-xl flex items-center justify-center min-h-[400px] overflow-hidden -m-6 -mb-6">
      {item && <MediaContent item={item} />}
    </div>
  </Modal>
);

export const CreateFolderModal = ({ isOpen, onClose, value, setValue, onSubmit }) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    title="Create New Folder"
    onSubmit={onSubmit}
    footer={
      <>
        <button onClick={onClose} className="btn btn-secondary">
          Cancel
        </button>
        <button onClick={onSubmit} className="btn btn-primary px-6">
          Create
        </button>
      </>
    }
  >
    <div className="flex items-center gap-3 mb-4">
      <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center">
        <Folder size={20} className="text-amber-500" />
      </div>
      <p className="text-sm text-surface-500">Enter a name for the new folder</p>
    </div>
    <input
      autoFocus
      type="text"
      placeholder="Untitled Folder"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      className="modal-input"
    />
  </Modal>
);

export const RenameModal = ({ isOpen, onClose, value, setValue, onSubmit }) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    title="Rename"
    onSubmit={onSubmit}
    footer={
      <>
        <button onClick={onClose} className="btn btn-secondary">
          Cancel
        </button>
        <button onClick={onSubmit} className="btn btn-primary px-6">
          Rename
        </button>
      </>
    }
  >
    <input
      autoFocus
      type="text"
      value={value}
      onChange={(e) => setValue(e.target.value)}
      className="modal-input"
    />
  </Modal>
);

export const DeleteModal = ({ isOpen, onClose, itemName, onSubmit }) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    title="Delete Permanently"
    onSubmit={onSubmit}
    footer={
      <>
        <button onClick={onClose} className="btn btn-secondary flex-1">
          Cancel
        </button>
        <button onClick={onSubmit} className="btn btn-danger flex-1">
          Delete
        </button>
      </>
    }
  >
    <div className="flex flex-col items-center text-center py-2">
      <div className="w-12 h-12 rounded-full bg-red-50 dark:bg-red-950/30 flex items-center justify-center mb-4">
        <X size={24} className="text-red-500" />
      </div>
      <p className="text-sm text-surface-600 dark:text-surface-300">
        Are you sure you want to delete{" "}
        <span className="font-semibold text-surface-900 dark:text-white">
          "{itemName}"
        </span>
        ? This action cannot be undone.
      </p>
    </div>
  </Modal>
);

export const UploadModal = ({ isOpen, onClose, uploading, uploadQueue, progress, onUpload, setUploadQueue, useChunking, setUseChunking }) => (
  <Modal
    isOpen={isOpen}
    onClose={() => !uploading && onClose()}
    title="Upload Files"
    maxWidth="max-w-lg"
    footer={
      <>
        <button
          onClick={onClose}
          disabled={uploading}
          className="btn btn-secondary"
        >
          Cancel
        </button>
        <button
          onClick={onUpload}
          disabled={uploading || uploadQueue.length === 0}
          className="btn btn-primary px-6 gap-2"
        >
          <CloudUpload size={16} />
          Upload {uploadQueue.length > 0 && `(${uploadQueue.length})`}
        </button>
      </>
    }
  >
    <div className="space-y-4">
      {/* Chunked Upload Toggle */}
      <div className="flex items-center justify-between p-3 bg-surface-50 dark:bg-surface-800/50 rounded-xl border border-surface-100 dark:border-surface-700/50">
        <div>
          <p className="text-sm font-medium text-surface-700 dark:text-surface-200">Chunked Upload</p>
          <p className="text-xs text-surface-400 mt-0.5">For large files (20MB+)</p>
        </div>
        <button
          onClick={() => !uploading && setUseChunking(!useChunking)}
          className={`w-11 h-6 rounded-full transition-all duration-200 relative ${useChunking ? 'bg-primary-500' : 'bg-surface-300 dark:bg-surface-700'}`}
        >
          <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-sm transition-all duration-200 ${useChunking ? 'left-6' : 'left-1'}`} />
        </button>
      </div>

      {/* Drop Zone */}
      <div
        className="border-2 border-dashed border-surface-200 dark:border-surface-700 rounded-xl p-8 text-center hover:border-primary-400 dark:hover:border-primary-600 transition-all duration-200 cursor-pointer group"
        onClick={() => !uploading && document.getElementById("file-input").click()}
      >
        <input
          type="file"
          id="file-input"
          multiple
          className="hidden"
          onChange={(e) => setUploadQueue([...uploadQueue, ...Array.from(e.target.files)])}
        />
        <div className="w-14 h-14 rounded-full bg-primary-50 dark:bg-primary-950/30 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform duration-300">
          <Upload size={24} className="text-primary-500" />
        </div>
        <p className="text-sm font-medium text-surface-600 dark:text-surface-300">
          {uploadQueue.length
            ? `${uploadQueue.length} file${uploadQueue.length > 1 ? 's' : ''} selected`
            : "Click to browse or drop files"}
        </p>
        <p className="text-xs text-surface-400 mt-1">Any file type supported</p>
      </div>

      {/* File Queue */}
      {uploadQueue.length > 0 && (
        <div className="space-y-2 max-h-48 overflow-y-auto scrollbar-thin pr-1">
          {uploadQueue.slice(0, 50).map((f, i) => (
            <div
              key={i}
              className="p-3 bg-surface-50 dark:bg-surface-800/50 rounded-xl border border-surface-100 dark:border-surface-700/50"
            >
              <div className="flex justify-between text-xs mb-2">
                <span className="font-medium text-surface-600 dark:text-surface-300 truncate pr-4">
                  {f.path || f.name}
                </span>
                <span className="text-surface-400 shrink-0">
                  {progress[f.path || f.name]?.percent || 0}%
                </span>
              </div>
              <div className="w-full bg-surface-200 dark:bg-surface-700 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-primary-500 to-primary-400 h-full rounded-full transition-all duration-300"
                  style={{ width: `${progress[f.path || f.name]?.percent || 0}%` }}
                />
              </div>
            </div>
          ))}
          {uploadQueue.length > 50 && (
            <p className="text-center text-xs text-surface-400 py-2">
              ...and {uploadQueue.length - 50} more files
            </p>
          )}
        </div>
      )}
    </div>
  </Modal>
);
