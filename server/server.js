/**
 * Share - File Hosting Server
 * 
 * A fast, modern Node.js file server with support for:
 * - File & folder CRUD operations
 * - Chunked uploads for large files
 * - Batch uploads for multiple small files
 * - Zip downloads (single folder or multi-select)
 * - Copy, move, rename operations
 * - Static file serving with compression
 */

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

// ─── Configuration ────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3001;
const UPLOAD_DIR = path.join(__dirname, "uploads");
const TEMP_DIR = path.join(__dirname, "temp_chunks");
const CLIENT_BUILD = path.join(__dirname, "../client/build");
const CHUNK_ASSEMBLY_CONCURRENCY = 4;

// ─── App Setup ────────────────────────────────────────────────────────────────

const app = express();

// Middleware
app.use(compression({
  filter: (req, res) => {
    if (req.url.includes("/api/upload")) return false;
    return compression.filter(req, res);
  },
  level: 6,
}));
app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));

// Static file serving
app.use("/uploads", express.static(UPLOAD_DIR, { maxAge: "1d" }));

if (fsSync.existsSync(CLIENT_BUILD)) {
  app.use(express.static(CLIENT_BUILD));
}

// Ensure directories exist
fsSync.mkdirSync(TEMP_DIR, { recursive: true });
fsSync.mkdirSync(UPLOAD_DIR, { recursive: true });

// ─── Utilities ────────────────────────────────────────────────────────────────

/** Encode a relative path to a URL-safe Base64 ID */
const encodeId = (relPath) => {
  if (!relPath || relPath === ".") return "";
  return Buffer.from(relPath).toString("base64url");
};

/** Decode a Base64 ID back to a relative path (with security checks) */
const decodeId = (id) => {
  if (!id) return "";
  try {
    const decoded = Buffer.from(id, "base64url").toString("utf-8");
    if (decoded.includes("..") || path.isAbsolute(decoded)) {
      throw new Error("Invalid path: traversal detected");
    }
    return decoded;
  } catch {
    return "";
  }
};

/** Resolve a relative path to its absolute physical path */
const toPhysicalPath = (relPath) => {
  if (!relPath) return UPLOAD_DIR;
  if (relPath.includes("..")) throw new Error("Path traversal blocked");
  return path.join(UPLOAD_DIR, relPath);
};

/** Simple request logger */
const log = (method, url, status = 200) => {
  const color = status >= 400 ? "\x1b[31m" : "\x1b[32m";
  console.log(`${color}${method}\x1b[0m ${url} \x1b[90m${status}\x1b[0m`);
};

/** Generate a unique collision-safe filename */
const getUniqueName = async (dir, baseName) => {
  let name = baseName;
  let counter = 1;
  while (true) {
    try {
      await fs.access(path.join(dir, name));
      const ext = path.extname(baseName);
      const nameNoExt = path.basename(baseName, ext);
      name = `${nameNoExt} (${counter})${ext}`;
      counter++;
    } catch {
      return name;
    }
  }
};

// Dir cache for faster multer destination lookups
const dirCache = new Set();
const ensureDir = (dirPath) => {
  if (!dirCache.has(dirPath)) {
    fsSync.mkdirSync(dirPath, { recursive: true });
    dirCache.add(dirPath);
  }
};

// ─── Multer Configurations ────────────────────────────────────────────────────

// Chunk upload storage (temp directory)
const chunkStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, TEMP_DIR),
  filename: (req, file, cb) => {
    const suffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, `chunk-${suffix}`);
  },
});
const chunkUpload = multer({ storage: chunkStorage });

// Direct upload storage (final destination)
const directStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    try {
      const { parentId } = req.body;
      let relativePath = file.originalname;

      if (file.fieldname.startsWith("file_")) {
        const index = file.fieldname.split("_")[1];
        relativePath = req.body[`path_${index}`] || file.originalname;
      } else if (req.body.relativePath) {
        relativePath = req.body.relativePath;
      }

      const targetParent = parentId ? decodeId(parentId) : "";
      const parts = relativePath.split(/[/\\]/).filter(p => p && p !== ".");
      parts.pop(); // Remove filename

      const relativeDir = parts.length > 0
        ? parts.map(p => sanitize(p)).join(path.sep)
        : "";

      const targetDir = relativeDir
        ? path.join(toPhysicalPath(targetParent), relativeDir)
        : toPhysicalPath(targetParent);

      ensureDir(targetDir);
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

// ─── API Routes ───────────────────────────────────────────────────────────────

/**
 * GET /api/files
 * List files in a directory
 */
app.get("/api/files", async (req, res) => {
  try {
    const parentId = req.query.folderId;
    const relPath = parentId ? decodeId(parentId) : "";
    const physicalPath = toPhysicalPath(relPath);

    const entries = await fs.readdir(physicalPath, { withFileTypes: true });
    const fileList = [];

    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;

      try {
        const stats = await fs.stat(path.join(physicalPath, entry.name));
        const itemRelPath = relPath ? path.join(relPath, entry.name) : entry.name;

        fileList.push({
          id: encodeId(itemRelPath),
          name: entry.name,
          isFolder: entry.isDirectory(),
          size: stats.size,
          createdAt: stats.birthtime.toISOString(),
          parentId: parentId || null,
        });
      } catch {
        // Skip files that can't be stat'd
      }
    }

    // Sort: folders first, then by date (newest first)
    fileList.sort((a, b) => {
      if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1;
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    log("GET", `/api/files${parentId ? `?folderId=${parentId.slice(0, 8)}...` : ""}`);
    res.json(fileList);
  } catch (e) {
    log("GET", "/api/files", 404);
    res.status(404).json({ error: "Folder not found" });
  }
});

/**
 * GET /api/folder-path/:id
 * Get breadcrumb path for a folder
 */
app.get("/api/folder-path/:id", async (req, res) => {
  const { id } = req.params;
  if (!id) return res.json([]);

  try {
    const relPath = decodeId(id);
    const parts = relPath.split(path.sep).filter(Boolean);
    const breadcrumbs = [];
    let currentPath = "";

    for (const part of parts) {
      currentPath = currentPath ? path.join(currentPath, part) : part;
      breadcrumbs.push({
        id: encodeId(currentPath),
        name: part,
      });
    }

    res.json(breadcrumbs);
  } catch {
    res.status(500).json([]);
  }
});

/**
 * POST /api/folders
 * Create a new folder
 */
app.post("/api/folders", async (req, res) => {
  const { name, parentId } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: "Folder name is required" });
  }

  try {
    const parentRelPath = parentId ? decodeId(parentId) : "";
    const safeName = sanitize(name.trim());
    const newFolderPath = path.join(toPhysicalPath(parentRelPath), safeName);

    await fs.mkdir(newFolderPath);
    const stats = await fs.stat(newFolderPath);
    const relPath = parentRelPath ? path.join(parentRelPath, safeName) : safeName;

    log("POST", `/api/folders (${safeName})`);
    res.status(201).json({
      id: encodeId(relPath),
      name: safeName,
      isFolder: true,
      parentId: parentId || null,
      createdAt: stats.birthtime.toISOString(),
    });
  } catch (e) {
    log("POST", "/api/folders", 500);
    res.status(500).json({ error: e.message });
  }
});

/**
 * PATCH /api/files/:id/rename
 * Rename a file or folder
 */
app.patch("/api/files/:id/rename", async (req, res) => {
  const { name } = req.body;
  const { id } = req.params;

  if (!name || !name.trim()) {
    return res.status(400).json({ error: "New name is required" });
  }

  try {
    const oldRelPath = decodeId(id);
    const parentRelPath = path.dirname(oldRelPath);
    const physicalParent = toPhysicalPath(parentRelPath === "." ? "" : parentRelPath);

    const oldPath = path.join(physicalParent, path.basename(oldRelPath));
    const newPath = path.join(physicalParent, sanitize(name.trim()));

    await fs.rename(oldPath, newPath);
    log("PATCH", `/api/files/${id.slice(0, 8)}.../rename`);
    res.json({ success: true });
  } catch (e) {
    log("PATCH", `/api/files/rename`, 500);
    res.status(500).json({ error: e.message });
  }
});

/**
 * PATCH /api/files/:id/move
 * Move a file or folder to a new parent
 */
app.patch("/api/files/:id/move", async (req, res) => {
  const { parentId } = req.body;
  const { id } = req.params;

  try {
    const sourceRelPath = decodeId(id);
    const targetParentRelPath = parentId ? decodeId(parentId) : "";

    const sourcePath = toPhysicalPath(sourceRelPath);
    const targetPath = path.join(toPhysicalPath(targetParentRelPath), path.basename(sourceRelPath));

    // Prevent moving folder into itself
    if (targetParentRelPath.startsWith(sourceRelPath)) {
      return res.status(400).json({ error: "Cannot move a folder into itself" });
    }

    await fs.rename(sourcePath, targetPath);
    log("PATCH", `/api/files/${id.slice(0, 8)}.../move`);
    res.json({ success: true });
  } catch (e) {
    log("PATCH", "/api/files/move", 500);
    res.status(500).json({ error: "Move failed" });
  }
});

/**
 * DELETE /api/files/:id
 * Delete a file or folder permanently
 */
app.delete("/api/files/:id", async (req, res) => {
  const { id } = req.params;

  try {
    const relPath = decodeId(id);
    const physicalPath = toPhysicalPath(relPath);
    await fs.rm(physicalPath, { recursive: true, force: true });
    log("DELETE", `/api/files/${id.slice(0, 8)}...`);
    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Delete failed" });
  }
});

/**
 * POST /api/upload
 * Direct batch upload (for small/medium files)
 */
app.post("/api/upload", directUpload.any(), async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: "No files uploaded" });
  }
  log("POST", `/api/upload (${req.files.length} files)`);
  res.status(201).json({ message: "Upload complete", count: req.files.length });
});

/**
 * POST /api/upload-chunk
 * Chunked upload for large files
 */
app.post("/api/upload-chunk", chunkUpload.single("chunk"), async (req, res) => {
  const { originalname, totalChunks, chunkIndex, parentId, uploadId, relativePath } = req.body;

  if (!req.file) {
    return res.status(400).json({ error: "No chunk data" });
  }

  const safeName = sanitize(originalname);
  const sessionId = uploadId || crypto.createHash("md5").update(`${safeName}-${parentId}`).digest("hex");
  const chunkDir = path.join(TEMP_DIR, sessionId);

  try {
    await fs.mkdir(chunkDir, { recursive: true });
    const chunkPath = path.join(chunkDir, `part-${chunkIndex}`);
    await fs.rename(req.file.path, chunkPath);

    const parts = await fs.readdir(chunkDir);

    // All chunks received — assemble file
    if (parts.length === Number(totalChunks)) {
      setImmediate(async () => {
        try {
          const targetParent = parentId ? decodeId(parentId) : "";
          let relativeDir = "";

          if (relativePath) {
            const pathParts = relativePath.split("/").filter(p => p && p !== ".");
            pathParts.pop();
            if (pathParts.length > 0) {
              relativeDir = pathParts.map(p => sanitize(p)).join(path.sep);
            }
          }

          const targetDir = relativeDir
            ? path.join(toPhysicalPath(targetParent), relativeDir)
            : toPhysicalPath(targetParent);

          if (relativeDir) await fs.mkdir(targetDir, { recursive: true });

          const finalPath = path.join(targetDir, safeName);

          if (Number(totalChunks) === 1) {
            await fs.rename(path.join(chunkDir, "part-0"), finalPath);
          } else {
            const writeStream = fsSync.createWriteStream(finalPath);
            for (let i = 0; i < Number(totalChunks); i++) {
              const partPath = path.join(chunkDir, `part-${i}`);
              const data = await fs.readFile(partPath);
              writeStream.write(data);
              await fs.unlink(partPath).catch(() => {});
            }
            writeStream.end();
          }

          await fs.rm(chunkDir, { recursive: true, force: true }).catch(() => {});
          log("POST", `/api/upload-chunk [assembled: ${safeName}]`);
        } catch (e) {
          console.error("Chunk assembly failed:", e.message);
        }
      });

      return res.status(201).json({ message: "Assembly started" });
    }

    res.json({ message: "Chunk received", index: chunkIndex });
  } catch (e) {
    console.error("Chunk upload error:", e.message);
    res.status(500).json({ error: "Chunk upload failed" });
  }
});

/**
 * GET /api/upload-status/:fileName
 * Check upload progress (placeholder for resume support)
 */
app.get("/api/upload-status/:fileName", (req, res) => {
  res.json({ uploadedChunks: [] });
});

/**
 * POST /api/files/copy
 * Copy files/folders to a target directory
 */
app.post("/api/files/copy", async (req, res) => {
  const { itemIds, targetParentId } = req.body;

  try {
    const targetRelPath = targetParentId ? decodeId(targetParentId) : "";
    const targetDir = toPhysicalPath(targetRelPath);

    for (const id of itemIds) {
      const sourceRelPath = decodeId(id);
      const sourcePath = toPhysicalPath(sourceRelPath);
      const baseName = path.basename(sourceRelPath);

      const uniqueName = await getUniqueName(targetDir, baseName);
      await fs.cp(sourcePath, path.join(targetDir, uniqueName), { recursive: true });
    }

    log("POST", `/api/files/copy (${itemIds.length} items)`);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ error: "Copy failed" });
  }
});

/**
 * GET /api/download-folder/:id
 * Download a folder as a zip archive
 */
app.get("/api/download-folder/:id", async (req, res) => {
  try {
    const relPath = decodeId(req.params.id);
    const name = path.basename(relPath);

    res.set("Content-Type", "application/zip");
    res.set("Content-Disposition", `attachment; filename="${name}.zip"`);

    const archive = archiver("zip", { zlib: { level: 1 } });
    archive.on("error", (e) => console.error("Archive error:", e));
    archive.pipe(res);
    archive.directory(toPhysicalPath(relPath), name);
    await archive.finalize();

    log("GET", `/api/download-folder/${name}`);
  } catch (e) {
    if (!res.headersSent) res.status(500).send("Download failed");
  }
});

/**
 * POST /api/download-zip
 * Download multiple items as a zip archive
 */
app.post("/api/download-zip", async (req, res) => {
  let { itemIds } = req.body;

  if (typeof itemIds === "string") {
    try { itemIds = JSON.parse(itemIds); } catch { return res.status(400).json({ error: "Invalid data" }); }
  }

  try {
    res.set("Content-Type", "application/zip");
    res.set("Content-Disposition", `attachment; filename="download.zip"`);

    const archive = archiver("zip", { zlib: { level: 1 } });
    archive.on("error", (e) => console.error("Archive error:", e));
    archive.pipe(res);

    for (const id of itemIds) {
      const relPath = decodeId(id);
      const fullPath = toPhysicalPath(relPath);
      const name = path.basename(relPath);

      try {
        const stats = await fs.stat(fullPath);
        if (stats.isDirectory()) {
          archive.directory(fullPath, name);
        } else {
          archive.file(fullPath, { name });
        }
      } catch {
        // Skip items that no longer exist
      }
    }

    await archive.finalize();
    log("POST", `/api/download-zip (${itemIds.length} items)`);
  } catch (e) {
    if (!res.headersSent) res.status(500).send("Download failed");
  }
});

/**
 * GET /api/files/:id/download
 * Download a single file
 */
app.get("/api/files/:id/download", async (req, res) => {
  try {
    const relPath = decodeId(req.params.id);
    const fullPath = toPhysicalPath(relPath);
    const fileName = path.basename(relPath);
    
    log("GET", `/api/files/download (${fileName})`);
    res.download(fullPath, fileName);
  } catch {
    res.status(404).json({ error: "File not found" });
  }
});

/**
 * POST /api/sync
 * Placeholder for sync functionality
 */
app.post("/api/sync", (req, res) => {
  log("POST", "/api/sync");
  res.json({ message: "Sync complete (filesystem mode)" });
});

// ─── SPA Fallback ─────────────────────────────────────────────────────────────

if (fsSync.existsSync(CLIENT_BUILD)) {
  app.get("*", (req, res) => {
    res.sendFile(path.join(CLIENT_BUILD, "index.html"));
  });
}

// ─── Error Handler ────────────────────────────────────────────────────────────

app.use((err, req, res, next) => {
  console.error("\x1b[31mError:\x1b[0m", err.message);
  res.status(err.status || 500).json({
    error: process.env.NODE_ENV === "production" ? "Internal server error" : err.message,
  });
});

// ─── Server Start ─────────────────────────────────────────────────────────────

const startServer = (port) => {
  const server = app.listen(port, () => {
    console.log("");
    console.log("  \x1b[36m┌─────────────────────────────────────┐\x1b[0m");
    console.log("  \x1b[36m│\x1b[0m                                     \x1b[36m│\x1b[0m");
    console.log("  \x1b[36m│\x1b[0m   \x1b[1m\x1b[32mShare\x1b[0m is running                  \x1b[36m│\x1b[0m");
    console.log(`  \x1b[36m│\x1b[0m   \x1b[90mLocal:\x1b[0m   http://localhost:${port}     \x1b[36m│\x1b[0m`);
    console.log("  \x1b[36m│\x1b[0m                                     \x1b[36m│\x1b[0m");
    console.log("  \x1b[36m└─────────────────────────────────────┘\x1b[0m");
    console.log("");
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.log(`\x1b[33mPort ${port} busy, trying ${port + 1}...\x1b[0m`);
      startServer(port + 1);
    } else {
      console.error("\x1b[31mServer error:\x1b[0m", err);
    }
  });
};

startServer(PORT);
