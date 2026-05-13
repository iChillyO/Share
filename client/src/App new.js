import React, { useState, useEffect, useCallback } from "react";
import FilePondUploader from "./FilePondUploader";
import axios from "axios";
import "./styles.css";

const BACKEND_URL = `${window.location.protocol}//${window.location.hostname}:3001`;

const api = axios.create({ baseURL: BACKEND_URL });

const FileList = ({ files }) => (
  <div className="file-list-container">
    <h2>Available Files</h2>
    <ul>
      {files.length > 0 ? (
        files.map((file) => (
          <li key={file.name}>
            <a href={file.url} download>
              {file.name}
            </a>
          </li>
        ))
      ) : (
        <p>No files have been uploaded yet.</p>
      )}
    </ul>
  </div>
);

const UploadPopup = ({ onClose, onUploadComplete }) => (
  <div className="upload-popup-overlay">
    <div className="upload-popup-content">
      <div className="upload-popup-header">
        <h2>Upload Files</h2>
        <button className="close" onClick={onClose}>&times;</button>
      </div>
      <div className="upload-area">
        <FilePondUploader onUploadComplete={onUploadComplete} />
      </div>
    </div>
  </div>
);

function App() {
  const [files, setFiles] = useState([]);
  const [showUploadPopup, setShowUploadPopup] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fetchFiles = useCallback(() => {
    api.get("/files")
      .then((response) => setFiles(response.data))
      .catch((error) => console.error("Error fetching files:", error));
  }, []);

  useEffect(() => {
    fetchFiles();
  }, [fetchFiles]);

  // Drag and Drop handlers to trigger popup
  const handleDragEvents = (e, enter = false) => {
    e.preventDefault();
    e.stopPropagation();
    if (enter) setIsDragging(true);
  };
  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };
  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files?.length) {
      setShowUploadPopup(true);
    }
  };

  return (
    <div
      className={`App ${isDragging ? "dragging" : ""}`}
      onDragEnter={handleDragEvents}
      onDragOver={(e) => handleDragEvents(e, true)}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <div className="main-content">
        <h1>FileShare</h1>
        <p>A simple, resumable file upload service</p>
        <button className="upload-button" onClick={() => setShowUploadPopup(true)}>
          Upload Files
        </button>
        <FileList files={files} />
      </div>
      {showUploadPopup && (
        <UploadPopup
          onClose={() => setShowUploadPopup(false)}
          onUploadComplete={() => {
            setShowUploadPopup(false);
            setTimeout(fetchFiles, 2000);
          }}
        />
      )}
    </div>
  );
}

export default App;