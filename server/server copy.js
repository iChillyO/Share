const express = require("express");
const cors = require("cors");
const path = require("path");
const fs = require("fs/promises");
const fsSync = require("fs");
const multer = require("multer");
const sanitize = require("sanitize-filename");

const app = express();
const PORT = 3001;

const TEMP_CHUNK_DIR = path.join(__dirname, "temp_chunks");
const FINAL_UPLOAD_DIR = path.join(__dirname, "public");

app.use(cors());
app.use(express.static(FINAL_UPLOAD_DIR));
// app.use(express.json());

fsSync.mkdirSync(TEMP_CHUNK_DIR, { recursive: true });
fsSync.mkdirSync(FINAL_UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, TEMP_CHUNK_DIR),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `chunk-${uniqueSuffix}`);
  },
});
const upload = multer({ storage });

// Helper: List all chunk files for a given file
const getChunkFilePaths = async (dir, fileName) => {
  const files = await fs.readdir(dir);
  return files
    .filter(f => f.startsWith(`${fileName}.part`))
    .sort((a, b) => {
      const partA = parseInt(a.split('.part')[1], 10);
      const partB = parseInt(b.split('.part')[1], 10);
      return partA - partB;
    });
};

async function assembleFile(totalChunks, fileName) {
  const finalFilePath = path.join(FINAL_UPLOAD_DIR, fileName);
  const writeStream = fsSync.createWriteStream(finalFilePath);

  try {
    for (let i = 0; i < Number(totalChunks); i++) {
      const chunkPath = path.join(TEMP_CHUNK_DIR, `${fileName}.part${i}`);
      const readStream = fsSync.createReadStream(chunkPath);
      await new Promise((resolve, reject) => {
        readStream.pipe(writeStream, { end: false });
        readStream.on('end', resolve);
        readStream.on('error', reject);
      });
      await fs.unlink(chunkPath);
    }
  } catch (error) {
    console.error(`Error assembling ${fileName}:`, error);
    writeStream.end();
    await fs.unlink(finalFilePath).catch(() => {});
    return;
  }
  writeStream.end();
  console.log(`${fileName} assembled successfully.`);
}
// FilePond chunked upload endpoint
app.post("/upload-chunk", upload.single("file"), async (req, res) => {
  // First, check if a file was actually uploaded.
  if (!req.file) {
    return res.status(400).json({ error: "No chunk uploaded" });
  }

  // Now it's safe to access req.file and headers
  const originalname = sanitize(req.headers["upload-name"] || req.body.originalname || req.file.originalname);
  const chunkIndex = Number(req.headers["upload-chunk-index"] || req.body.chunkIndex || 0);
  const totalChunks = Number(req.headers["upload-total-chunks"] || req.body.totalChunks || 1);

  if (!originalname) {
    await fs.unlink(req.file.path);
    return res.status(400).json({ error: "Missing filename." });
  }

  const tempPath = req.file.path;
  const newPath = path.join(TEMP_CHUNK_DIR, `${originalname}.part${chunkIndex}`);

  try {
    await fs.rename(tempPath, newPath);
    console.log(`Received chunk ${chunkIndex + 1} of ${totalChunks} for ${originalname}`);

    const allChunks = await getChunkFilePaths(TEMP_CHUNK_DIR, originalname);
    const isUploadComplete = allChunks.length === Number(totalChunks);

    if (isUploadComplete) {
      setImmediate(() => assembleFile(totalChunks, originalname));
      return res.status(201).json({ id: originalname, message: "Assembly started" });
    }

    res.status(200).json({ id: originalname, message: `Chunk ${chunkIndex + 1} uploaded` });
  } catch (error) {
    console.error("Error processing chunk:", error);
    res.status(500).json({ error: "Failed to process chunk." });
  }
});
// Endpoint to check which chunks are already uploaded (for resumability)
app.get('/upload-status/:filename', async (req, res) => {
  try {
    const fileName = sanitize(req.params.filename);
    const chunkFiles = await getChunkFilePaths(TEMP_CHUNK_DIR, fileName);
    const uploadedChunks = chunkFiles.map(file => {
      const parts = file.split('.part');
      return parseInt(parts[parts.length - 1], 10);
    });
    res.status(200).json({ uploadedChunks });
  } catch (error) {
    if (error.code === 'ENOENT') {
      return res.status(200).json({ uploadedChunks: [] });
    }
    res.status(500).json({ error: "Could not check upload status." });
  }
});

// List all fully assembled files
app.get("/files", async (req, res) => {
  try {
    const files = await fs.readdir(FINAL_UPLOAD_DIR);
    const fileDetails = files.map((file) => ({
      name: file,
      url: `http://${req.hostname}:${PORT}/download/${file}`,
    }));
    res.json(fileDetails);
  } catch (err) {
    res.status(500).json({ error: "Unable to scan files" });
  }
});

// Download endpoint with range support
app.get("/download/:fileName", (req, res) => {
  const fileName = sanitize(req.params.fileName);
  const filePath = path.join(FINAL_UPLOAD_DIR, fileName);

  if (!fsSync.existsSync(filePath)) {
    return res.status(404).send("File not found");
  }

  const stat = fsSync.statSync(filePath);
  const fileSize = stat.size;
  const range = req.headers.range;

  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunkSize = end - start + 1;
    const fileStream = fsSync.createReadStream(filePath, { start, end });
    const head = {
      "Content-Range": `bytes ${start}-${end}/${fileSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": "application/octet-stream",
    };
    res.writeHead(206, head);
    fileStream.pipe(res);
  } else {
    const head = {
      "Content-Length": fileSize,
      "Content-Type": "application/octet-stream",
    };
    res.writeHead(200, head);
    fsSync.createReadStream(filePath).pipe(res);
  }
});

app.listen(PORT, () => {
  console.log(`File host server running at http://localhost:${PORT}`);
});