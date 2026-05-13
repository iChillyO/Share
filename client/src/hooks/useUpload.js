import { useState } from "react";
import toast from "react-hot-toast";

const CHUNK_SIZE = 20 * 1024 * 1024; // 20MB
const CONCURRENT_FILES = 5; // Reduced number of concurrent BATCHES to avoid saturating 6-conn limit
const BATCH_SIZE_LIMIT = 50 * 1024 * 1024; // 50MB per batch
const BATCH_COUNT_LIMIT = 50; // 50 files per batch

export const useUpload = (api, currentFolder, fetchFiles, onComplete) => {
  const [uploadQueue, setUploadQueue] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState({});
  const [useChunking, setUseChunking] = useState(false); // Default to off for speed

  const uploadBatch = async (files) => {
    const formData = new FormData();
    formData.append("parentId", currentFolder || "");
    formData.append("isBatch", "true");

    files.forEach((f, i) => {
        // IMPORTANT: path_i MUST be appended BEFORE file_i for the server to read it correctly
        formData.append(`path_${i}`, f.path || f.name);
        formData.append(`file_${i}`, f);
        setProgress(prev => ({ ...prev, [f.path || f.name]: { percent: 0 } }));
    });

    try {
      await api.post("/upload", formData, {
        onUploadProgress: (p) => {
            const totalSize = files.reduce((sum, f) => sum + f.size, 0);
            const percent = Math.round((p.loaded / (p.total || totalSize)) * 100);
            files.forEach(f => {
                setProgress(prev => ({ ...prev, [f.path || f.name]: { percent } }));
            });
        }
      });
      files.forEach(f => {
          setProgress(prev => ({ ...prev, [f.path || f.name]: { percent: 100 } }));
      });
    } catch (err) {
      console.error(err);
      toast.error(`Batch failed: ${err.message}`);
      throw err;
    }
  };

  const uploadFileChunked = async (file) => {
    const fileName = file.name;
    const uniqueKey = file.path || file.name;
    const uploadId = (Math.random().toString(36).substring(2) + Date.now().toString(36));
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    
    setProgress((prev) => ({ ...prev, [uniqueKey]: { percent: 0 } }));

    try {
      const chunksToUpload = Array.from({ length: totalChunks }, (_, i) => i);
      let completedCount = 0;

      const uploadChunk = async (chunkIndex) => {
        const formData = new FormData();
        const start = chunkIndex * CHUNK_SIZE;
        const end = Math.min(file.size, (chunkIndex + 1) * CHUNK_SIZE);
        
        formData.append("chunk", file.slice(start, end));
        formData.append("originalname", fileName);
        formData.append("relativePath", file.path || fileName); 
        formData.append("chunkIndex", chunkIndex);
        formData.append("totalChunks", totalChunks);
        formData.append("parentId", currentFolder || "");
        formData.append("uploadId", uploadId);
        
        await api.post("/upload-chunk", formData);
        completedCount++;
        const percent = Math.round((completedCount / totalChunks) * 100);
        setProgress((prev) => ({ ...prev, [uniqueKey]: { percent } }));
      };

      for (let i = 0; i < chunksToUpload.length; i += 4) {
        await Promise.all(chunksToUpload.slice(i, i + 4).map(uploadChunk));
      }
    } catch (err) {
      console.error(err);
      toast.error(`Failed ${fileName}: ${err.message}`);
      throw err;
    }
  };

  const performUpload = async () => {
    setUploading(true);
    const queue = [...uploadQueue];
    
    const tasks = [];
    
    // 1. Separate large files (for chunking) from small ones (for batching)
    const largeFiles = [];
    const smallFiles = [];
    
    queue.forEach(f => {
        if (useChunking && f.size > CHUNK_SIZE) largeFiles.push(f);
        else smallFiles.push(f);
    });

    // 2. Process Large Files (one by one or small concurrency)
    for (const f of largeFiles) {
        await uploadFileChunked(f).catch(() => {});
    }

    // 3. Process Small Files in Batches
    const batches = [];
    let currentBatch = [];
    let currentBatchSize = 0;

    smallFiles.forEach(f => {
        if (currentBatch.length >= BATCH_COUNT_LIMIT || currentBatchSize >= BATCH_SIZE_LIMIT) {
            batches.push(currentBatch);
            currentBatch = [];
            currentBatchSize = 0;
        }
        currentBatch.push(f);
        currentBatchSize += f.size;
    });
    if (currentBatch.length > 0) batches.push(currentBatch);

    const uploadNextBatch = async () => {
        if (batches.length === 0) return;
        const batch = batches.shift();
        await uploadBatch(batch).catch(() => {});
        await uploadNextBatch();
    };

    await Promise.all(Array.from({ length: Math.min(batches.length, CONCURRENT_FILES) }, uploadNextBatch));

    setUploading(false);
    setTimeout(() => {
        fetchFiles();
        setUploadQueue([]);
        setProgress({});
        if (onComplete) onComplete();
    }, 1000);
  };

  return {
    uploadQueue,
    setUploadQueue,
    uploading,
    progress,
    performUpload,
    useChunking,
    setUseChunking
  };
};
