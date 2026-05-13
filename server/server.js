// ---------------------------------------------------------------- //
//                  filehost-server/server.js                       //
// ---------------------------------------------------------------- //

const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs/promises");
const fsSync = require("fs");
const multer = require("multer");
const sanitize = require("sanitize-filename");
const compression = require("compression");
const archiver = require("archiver");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3001;

// --- Configuration ---
const TEMP_CHUNK_DIR = path.join(__dirname, "temp_chunks");
const FINAL_UPLOAD_DIR = path.join(__dirname, "public");
const CLIENT_BUILD_DIR = path.join(__dirname, "../filehost-client/build");

// --- Middleware ---
app.use(compression({
  filter: (req, res) => {
    if (req.url.includes("/api/upload")) return false;
    if (req.headers['x-no-compression']) return false;
    return compression.filter(req, res);
  }
}));
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const dirCache = new Set();

// Serve files from the 'public' directory
app.use("/uploads", express.static(FINAL_UPLOAD_DIR));

// Serve the React frontend build
if (fsSync.existsSync(CLIENT_BUILD_DIR)) {
  app.use(express.static(CLIENT_BUILD_DIR));
}

// --- Initial Setup ---
fsSync.mkdirSync(TEMP_CHUNK_DIR, { recursive: true });
fsSync.mkdirSync(FINAL_UPLOAD_DIR, { recursive: true });

// --- Helper Functions ---

// Encode relative path to ID (Base64URL)
const encodeId = (relPath) => {
    if (!relPath || relPath === ".") return "";
    return Buffer.from(relPath).toString('base64url');
};

// Decode ID to relative path (Base64URL) + Security Check
const decodeId = (id) => {
    if (!id) return "";
    try {
        const decoded = Buffer.from(id, 'base64url').toString('utf-8');
        // Security: Prevent traversal
        if (decoded.includes("..") || path.isAbsolute(decoded)) {
            throw new Error("Invalid path");
        }
        return decoded;
    } catch (e) {
        return "";
    }
};

// Get file info object
const getFileInfo = async (relPath) => {
    try {
        const fullPath = path.join(FINAL_UPLOAD_DIR, relPath);
        const stats = await fs.stat(fullPath);
        return {
            id: encodeId(relPath),
            name: path.basename(relPath),
            isFolder: stats.isDirectory(),
            size: stats.size,
            createdAt: stats.birthtime.toISOString(),
            parentId: relPath.includes(path.sep) ? encodeId(path.dirname(relPath)) : null,
            // Helper for client logic that expects parentId to be null for root items
            // If relPath is just "file.txt", dirname is "." (or empty depending on impl), 
            // encodeId(".") should return "" or null equivalent?
            // Let's standardise: Root items have parentId: null
        };
    } catch (e) {
        return null;
    }
};

// Helper to resolve physical path safely
const getPhysicalPath = (relPath) => {
    if (!relPath) return FINAL_UPLOAD_DIR;
    // Security check again just in case
    if (relPath.includes("..")) throw new Error("Security Error");
    return path.join(FINAL_UPLOAD_DIR, relPath);
};


// --- Multer Setup ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, TEMP_CHUNK_DIR),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `chunk-${uniqueSuffix}`);
  },
});
const upload = multer({ storage });

// High-speed direct storage (No intermediate move)
const directStorage = multer.diskStorage({
    destination: (req, file, cb) => {
        try {
            const { parentId } = req.body;
            let relativePath = file.originalname;
            
            // Map file to its relative path using the indexed field name
            if (file.fieldname.startsWith("file_")) {
                const index = file.fieldname.split("_")[1];
                relativePath = req.body[`path_${index}`] || file.originalname;
            } else if (req.body.relativePath) {
                relativePath = req.body.relativePath;
            }

            const targetParentRelPath = parentId ? decodeId(parentId) : "";
            let relativeDir = "";
            const parts = relativePath.split(/[/\\]/).filter(p => p && p !== ".");
            parts.pop(); 
            if (parts.length > 0) {
                relativeDir = parts.map(p => sanitize(p)).join(path.sep);
            }
            
            const targetDir = relativeDir 
                ? path.join(getPhysicalPath(targetParentRelPath), relativeDir)
                : getPhysicalPath(targetParentRelPath);

            if (!dirCache.has(targetDir)) {
                fsSync.mkdirSync(targetDir, { recursive: true });
                dirCache.add(targetDir);
            }
            cb(null, targetDir);
        } catch (e) {
            cb(e);
        }
    },
    filename: (req, file, cb) => {
        cb(null, sanitize(file.originalname || "unnamed"));
    },
});
const directUpload = multer({ storage: directStorage });

const getChunkFilePaths = async (dir, fileName) => {
    try {
        const files = await fs.readdir(dir);
        return files
            .filter(f => f.startsWith(`${fileName}.part`))
            .sort((a, b) => {
                const partA = parseInt(a.split('.part')[1], 10);
                const partB = parseInt(b.split('.part')[1], 10);
                return partA - partB;
            });
    } catch { return []; }
};

// --- Routes ---

// List Files
app.get("/api/files", async (req, res) => {
    try {
        const parentId = req.query.folderId;
        const relPath = parentId ? decodeId(parentId) : "";
        const physicalPath = getPhysicalPath(relPath);

        const items = await fs.readdir(physicalPath, { withFileTypes: true });
        
        const fileList = [];
        for (const item of items) {
            if (item.name.startsWith(".")) continue; // Skip hidden
            const itemRelPath = path.join(relPath, item.name);
            
            // Build simple object first, stat later/lazy? 
            // Need stats for size/date.
            try {
                const stats = await fs.stat(path.join(physicalPath, item.name));
                fileList.push({
                    id: encodeId(itemRelPath),
                    name: item.name,
                    isFolder: item.isDirectory(),
                    size: stats.size,
                    createdAt: stats.birthtime.toISOString(),
                    parentId: parentId || null,
                     url: `/download/${item.name}` // Legacy URL support?
                });
            } catch (e) { }
        }

        // Sort: Folders first, then new
        fileList.sort((a, b) => {
            if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1;
            return new Date(b.createdAt) - new Date(a.createdAt);
        });

        res.json(fileList);
    } catch (e) {
        console.error("List files error:", e);
        res.status(404).json({ error: "Folder not found" });
    }
});

// Breadcrumbs
app.get("/api/folder-path/:id", async (req, res) => {
    const id = req.params.id;
    if (!id) return res.json([]);

    try {
        const relPath = decodeId(id);
        const parts = relPath.split(path.sep);
        const breadcrumbs = [];
        
        // Build path cumulatively
        let currentPath = "";
        for (let i = 0; i < parts.length; i++) {
            currentPath = i === 0 ? parts[i] : path.join(currentPath, parts[i]);
            // Avoid adding "undefined" or empty parts
            if (!parts[i]) continue; 
            
            breadcrumbs.push({
                id: encodeId(currentPath),
                name: parts[i],
                // We could fetch correct capitalization from disk if we wanted strict correctness, 
                // but path parts usually match.
            });
        }
        
        // Client expects [Root, ...Parents, Current]. 
        // Our logic above produces [Grandparent, Parent, Current].
        // "Root" is handled by client usually.
        // We return strict ancestors + current.
        res.json(breadcrumbs);
    } catch (e) {
        res.status(500).json([]);
    }
});


// Create Folder
app.post("/api/folders", async (req, res) => {
    const { name, parentId } = req.body;
    try {
        const parentRelPath = parentId ? decodeId(parentId) : "";
        const newFolderPath = path.join(getPhysicalPath(parentRelPath), sanitize(name));
        
        await fs.mkdir(newFolderPath);
        
        // Return new folder object
        const stats = await fs.stat(newFolderPath);
        const relPath = path.join(parentRelPath, sanitize(name));
        
        res.json({
            id: encodeId(relPath),
            name: sanitize(name),
            isFolder: true,
            parentId: parentId || null,
            createdAt: stats.birthtime.toISOString()
        });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
});

// Rename
app.patch("/api/files/:id/rename", async (req, res) => {
    const { name } = req.body;
    const id = req.params.id;
    try {
        const oldRelPath = decodeId(id);
        const parentRelPath = path.dirname(oldRelPath);
        // Special case: if at root, dirname is "."
        const physicalParent = getPhysicalPath(parentRelPath === "." ? "" : parentRelPath);
        
        const oldPath = path.join(physicalParent, path.basename(oldRelPath));
        const newPath = path.join(physicalParent, sanitize(name));
        
        await fs.rename(oldPath, newPath);
        res.json({ success: true });
    } catch (e) {
        console.error("Rename Error:", e.message, req.params.id, req.body.name);
        res.status(500).json({ error: e.message });
    }
});

// Move
app.patch("/api/files/:id/move", async (req, res) => {
    const { parentId } = req.body; // Target Folder ID
    const id = req.params.id; // Source ID
    try {
        const sourceRelPath = decodeId(id);
        const targetParentRelPath = parentId ? decodeId(parentId) : "";
        
        const sourcePath = getPhysicalPath(sourceRelPath);
        const targetPath = path.join(getPhysicalPath(targetParentRelPath), path.basename(sourceRelPath));
        
        // Prevent moving into self
        if (targetParentRelPath.startsWith(sourceRelPath)) {
            return res.status(400).json({ error: "Cannot move folder into itself" });
        }

        await fs.rename(sourcePath, targetPath);
        res.json({ success: true });
    } catch (e) {
        console.error(e);
        res.status(500).json({ error: "Move failed" });
    }
});

// Delete
app.delete("/api/files/:id", async (req, res) => {
    const id = req.params.id;
    try {
        const relPath = decodeId(id);
        const physicalPath = getPhysicalPath(relPath);
        await fs.rm(physicalPath, { recursive: true, force: true });
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: "Delete failed" });
    }
});

// Direct Upload (Batch support, high speed)
app.post("/api/upload", directUpload.any(), async (req, res) => {
    if (!req.files || req.files.length === 0) return res.status(400).json({ error: "No files uploaded" });
    console.log(`Upload received: ${req.files.length} file(s)`);
    res.status(201).json({ message: "Upload complete" });
});

// Upload Chunk
app.post("/api/upload-chunk", upload.single("chunk"), async (req, res) => {
    const { originalname, totalChunks, chunkIndex, parentId, uploadId, relativePath } = req.body;
    if (!req.file) return res.status(400).json({ error: "No chunk uploaded" });

    const safeOriginalName = sanitize(originalname);
    const sessionToken = uploadId || crypto.createHash('md5').update(`${safeOriginalName}-${parentId}`).digest('hex');
    const chunkDir = path.join(TEMP_CHUNK_DIR, sessionToken);

    try {
        await fs.mkdir(chunkDir, { recursive: true });
        const chunkPath = path.join(chunkDir, `part-${chunkIndex}`);
        await fs.rename(req.file.path, chunkPath);
        
        // Count parts in this specific directory (fast)
        const files = await fs.readdir(chunkDir);
        
        if (files.length === Number(totalChunks)) {
             // Use setImmediate to not block the response
             setImmediate(async () => {
                 try {
                     const targetParentRelPath = parentId ? decodeId(parentId) : "";
                     let relativeDir = "";
                     if (relativePath) {
                        const parts = relativePath.split('/').filter(p => p && p !== ".");
                        parts.pop(); // Remove filename
                        if (parts.length > 0) {
                            relativeDir = parts.map(p => sanitize(p)).join(path.sep);
                        }
                     }

                     const targetDir = relativeDir 
                        ? path.join(getPhysicalPath(targetParentRelPath), relativeDir)
                        : getPhysicalPath(targetParentRelPath);

                     if (relativeDir) {
                         await fs.mkdir(targetDir, { recursive: true });
                     }

                     const finalPath = path.join(targetDir, safeOriginalName);
                     
                     // Optimization: If only 1 chunk, just rename/move it
                     if (Number(totalChunks) === 1) {
                         await fs.rename(path.join(chunkDir, "part-0"), finalPath);
                     } else {
                         // Assemble
                         const writeStream = fsSync.createWriteStream(finalPath);
                         for (let i = 0; i < Number(totalChunks); i++) {
                             const partPath = path.join(chunkDir, `part-${i}`);
                             const content = await fs.readFile(partPath);
                             writeStream.write(content);
                             await fs.unlink(partPath).catch(() => {});
                         }
                         writeStream.end();
                     }
                     
                     // Cleanup chunk directory
                     await fs.rm(chunkDir, { recursive: true, force: true }).catch(() => {});
                     console.log(`Assembled ${safeOriginalName}`);
                 } catch (e) {
                     console.error("Assembly failed", e);
                 }
             });
             return res.status(201).json({ message: "Assembly started" });
        }
        
        res.status(200).json({ message: "Chunk uploaded" });
    } catch(e) {
        console.error("Upload error:", e);
        res.status(500).json({ error: "Upload failed" });
    }
});

// STATUS (Optional, for Resume) - Skipping for brevity/complexity matching request level
app.get("/api/upload-status/:fileName", async (req, res) => {
    res.json({ uploadedChunks: [] }); // Disable resume for now or impl later
});

// Copy
app.post("/api/files/copy", async (req, res) => {
    const { itemIds, targetParentId } = req.body;
    try {
        const targetRelPath = targetParentId ? decodeId(targetParentId) : "";
        const targetDir = getPhysicalPath(targetRelPath);

        for (const id of itemIds) {
            const sourceRelPath = decodeId(id);
            const sourcePath = getPhysicalPath(sourceRelPath);
            const baseName = path.basename(sourceRelPath);
            
            // Name collision handling
            let newName = baseName;
            let counter = 1;
            while (true) {
                try {
                    await fs.access(path.join(targetDir, newName));
                    const ext = path.extname(baseName);
                    const nameNoExt = path.basename(baseName, ext);
                    newName = `${nameNoExt} - Copy ${counter}${ext}`;
                    counter++;
                } catch { break; }
            }
            
            await fs.cp(sourcePath, path.join(targetDir, newName), { recursive: true });
        }
        res.json({ success: true });
    } catch (e) {
        res.status(500).json({ error: "Copy failed" });
    }
});

// Download Helpers
const getZipFileList = async (items) => {
    const entries = [];
    const processItem = async (relPath, archiveBase) => {
        const fullPath = getPhysicalPath(relPath);
        try {
            const stats = await fs.stat(fullPath);
            const name = path.basename(relPath);
            const archivePath = archiveBase ? path.join(archiveBase, name) : name;
            
            if (stats.isDirectory()) {
                const children = await fs.readdir(fullPath);
                for (const child of children) {
                    await processItem(path.join(relPath, child), archivePath);
                }
            } else {
                entries.push({
                    physicalPath: fullPath,
                    archivePath: archivePath.replace(/\\/g, '/'),
                    size: stats.size
                });
            }
        } catch {}
    };

    for (const item of items) {
        // item: { id }
        const relPath = decodeId(item.id);
        await processItem(relPath, "");
    }
    return entries;
};

const calculateTotalZipSize = (entries) => {
    let total = 22; 
    for (const entry of entries) {
        const nameLen = Buffer.byteLength(entry.archivePath);
        total += 30 + nameLen + entry.size + 16;
        total += 46 + nameLen;
    }
    return total;
};

// Download Folder (Zip)
app.get("/api/download-folder/:id", async (req, res) => {
    try {
        const relPath = decodeId(req.params.id);
        const name = path.basename(relPath);
        
        const entries = await getZipFileList([{ id: req.params.id }]);
        const totalSize = calculateTotalZipSize(entries);

        res.set('Content-Type', 'application/zip');
        res.set('Content-Disposition', `attachment; filename="${name}.zip"`);
        res.set('Content-Length', totalSize.toString());

        const archive = archiver("zip", { zlib: { level: 0 } });
        archive.on("error", e => console.error(e));
        archive.pipe(res);
        
        for (const entry of entries) {
            archive.file(entry.physicalPath, { name: entry.archivePath });
        }
        archive.finalize();
    } catch (e) {
        if (!res.headersSent) res.status(500).send("Error");
    }
});

// Bulk Download
app.post("/api/download-zip", async (req, res) => {
    let { itemIds } = req.body;
    // Handle form submission where itemIds might be JSON string
    if (typeof itemIds === 'string') {
        try { itemIds = JSON.parse(itemIds); } catch {}
    }
    try {
        const items = itemIds.map(id => ({ id }));
        const entries = await getZipFileList(items);
        const totalSize = calculateTotalZipSize(entries);

        res.set('Content-Type', 'application/zip');
        res.set('Content-Disposition', `attachment; filename="download.zip"`);
        res.set('Content-Length', totalSize.toString());

        const archive = archiver("zip", { zlib: { level: 0 } });
        archive.on("error", e => console.error(e));
        archive.pipe(res);
        
        for (const entry of entries) {
            archive.file(entry.physicalPath, { name: entry.archivePath });
        }
        archive.finalize();
    } catch (e) {
        if (!res.headersSent) res.status(500).send("Error");
    }
});

// Download Single File
app.get("/api/files/:id/download", async (req, res) => {
    try {
        const relPath = decodeId(req.params.id);
        const fullPath = getPhysicalPath(relPath);
        res.download(fullPath, path.basename(relPath));
    } catch {
        res.status(404).send("File not found");
    }
});

// Sync (Dummy)
app.post("/api/sync", (req, res) => res.json({ message: "No sync needed (FS mode)" }));


const startServer = (port) => {
  app.listen(port, () => {
    console.log(`\x1b[32m%s\x1b[0m`, `FileHost FS-Mode is LIVE`);
    console.log(`URL: http://localhost:${port}`);
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`Port ${port} is busy, trying ${port + 1}...`);
      startServer(port + 1);
    } else { console.error(err); }
  });
};

startServer(81);
