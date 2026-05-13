import React, { useEffect } from "react";
import { X, Upload, Trash2, Folder, File } from "lucide-react";
import MediaContent from "./MediaContent";
import { formatBytes } from "../utils";

const Modal = ({ isOpen, onClose, title, children, footer, maxWidth = "max-w-md", onSubmit }) => {
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;
      if (e.key === "Escape") {
        onClose();
      }
      if (e.key === "Enter" && onSubmit) {
          // If focus is on a button, let native behavior handle it (usually click)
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
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
        onClick={onClose}
    >
      <div
        className={`bg-white dark:bg-slate-900 w-full ${maxWidth} rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200 border border-slate-100 dark:border-slate-800`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 flex justify-between items-center border-b border-slate-100 dark:border-slate-800">
          <h3 className="font-black text-lg dark:text-white tracking-tight">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-400 hover:text-red-500"
          >
            <X size={20} />
          </button>
        </div>
        <div className="py-6">{children}</div>
        {footer && (
          <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950/50 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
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
    <div className="bg-black flex items-center justify-center min-h-[400px]">
      {item && <MediaContent item={item} />}
    </div>
  </Modal>
);

export const CreateFolderModal = ({ isOpen, onClose, value, setValue, onSubmit }) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    title="New Folder"
    onSubmit={onSubmit}
    footer={
      <>
        <button onClick={onClose} className="btn btn-secondary">
          Cancel
        </button>
        <button onClick={onSubmit} className="btn btn-primary px-8">
          Create Folder
        </button>
      </>
    }
  >
    <div className="px-6 pt-0">
      <input
        autoFocus
        type="text"
        placeholder="Untitled Folder"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="modal-input"
      />
    </div>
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
        <button onClick={onSubmit} className="btn btn-primary px-8">
          Update Name
        </button>
      </>
    }
  >
    <div className="px-6 pt-0">
      <input
        autoFocus
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="modal-input"
      />
    </div>
  </Modal>
);

export const DeleteModal = ({ isOpen, onClose, itemName, onSubmit }) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    title="Security Check"
    onSubmit={onSubmit}
    footer={
      <>
        <button onClick={onClose} className="btn btn-secondary w-full">
          Go Back
        </button>
        <button
          onClick={onSubmit}
          className="btn btn-danger w-full px-8 uppercase font-black text-xs"
        >
          Yes, Delete
        </button>
      </>
    }
  >
    <div className="px-6 pt-0 text-sm dark:text-slate-300">
      Are you sure you want to delete{" "}
      <span className="font-bold text-slate-900 dark:text-white">
        "{itemName}"
      </span>
      ? This action is permanent and cannot be reversed.
    </div>
  </Modal>
);

export const UploadModal = ({ isOpen, onClose, uploading, uploadQueue, progress, onUpload, setUploadQueue, useChunking, setUseChunking }) => (
  <Modal
    isOpen={isOpen}
    onClose={() => !uploading && onClose()}
    title="Cloud Upload"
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
          className="btn btn-primary px-8 font-black"
        >
          START UPLOAD
        </button>
      </>
    }
  >
    <div className="px-6 pt-0 space-y-4">
      {/* Optimization Toggles */}
      <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
        <div>
          <p className="text-xs font-black uppercase tracking-wider dark:text-white">Chunked Upload</p>
          <p className="text-[10px] text-slate-500 uppercase">Recommended for large files (>20MB)</p>
        </div>
        <button 
          onClick={() => !uploading && setUseChunking(!useChunking)}
          className={`w-12 h-6 rounded-full transition-colors relative ${useChunking ? 'bg-primary-500' : 'bg-slate-300 dark:bg-slate-700'}`}
        >
          <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${useChunking ? 'left-7' : 'left-1'}`} />
        </button>
      </div>

      <div
        className="border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-10 text-center hover:border-primary-500 transition-all cursor-pointer group"
        onClick={() =>
          !uploading && document.getElementById("file-input").click()
        }
      >
        <input
          type="file"
          id="file-input"
          multiple
          className="hidden" // Note: standard input file doesn't support folder selection easily without webkitdirectory
          onChange={(e) => setUploadQueue([...uploadQueue, ...Array.from(e.target.files)])}
        />
        <Upload
          size={40}
          className="mx-auto text-primary-500 mb-4 group-hover:scale-110 transition-transform"
        />
        <p className="text-sm font-black uppercase tracking-widest dark:text-slate-200">
          {uploadQueue.length
            ? `${uploadQueue.length} files staged`
            : "Drop or Browse"}
        </p>
      </div>
      {uploadQueue.length > 0 && (
        <div className="space-y-2 max-h-52 overflow-y-auto pr-2 custom-scrollbar">
          {uploadQueue.slice(0, 50).map((f, i) => (
            <div
              key={i}
              className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl border dark:border-slate-700"
            >
              <div className="flex justify-between text-[10px] font-black uppercase dark:text-slate-400 mb-1.5">
                <span className="truncate pr-4">{f.path || f.name}</span>
                <span>{progress[f.path || f.name]?.percent || 0}%</span>
              </div>
              <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden shadow-inner">
                <div
                  className="bg-primary-500 h-full transition-all duration-300"
                  style={{ width: `${progress[f.path || f.name]?.percent || 0}%` }}
                />
              </div>
            </div>
          ))}
          {uploadQueue.length > 50 && (
            <div className="p-3 text-center text-[10px] font-black uppercase text-slate-400 italic">
              ... and {uploadQueue.length - 50} more files
            </div>
          )}
        </div>
      )}
    </div>
  </Modal>
);
