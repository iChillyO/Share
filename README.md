# Share.

A modern, self-hosted file sharing and management platform built with React and Node.js. Fast uploads, smooth UI, and full file management — all running on your own server.

![Node.js](https://img.shields.io/badge/Node.js-18+-339933?logo=node.js&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white)
![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)
![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue)

---

## Features

- **Drag & Drop Upload** — Drop files or entire folders directly into the browser
- **Chunked Uploads** — Large file support with 20MB chunk splitting for reliable transfers
- **Batch Upload** — Upload hundreds of small files simultaneously
- **Folder Management** — Create, rename, move, and delete folders
- **Multi-Select** — Click, Ctrl+Click, Shift+Click, or drag-select multiple items
- **Copy / Cut / Paste** — Full clipboard support with keyboard shortcuts
- **Zip Downloads** — Download folders or multiple selected items as a zip archive
- **File Preview** — Built-in preview for images, videos, and audio files
- **Dark Mode** — Smooth dark/light theme toggle with system-aware defaults
- **3 View Modes** — Grid, List, and Detail views
- **Context Menus** — Right-click for quick actions
- **Breadcrumb Navigation** — Click breadcrumbs or drag items onto them to move files
- **Responsive Design** — Works on desktop and tablet screens
- **No Database Required** — Pure filesystem-based storage, zero configuration

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Tailwind CSS, Framer Motion, Lucide Icons, Axios |
| **Backend** | Node.js, Express, Multer, Archiver |
| **Styling** | Tailwind CSS with custom design system (glass-morphism, gradients) |
| **Fonts** | Inter, Tajawal |

---

## Quick Start

### Prerequisites

- **Node.js** 18 or higher
- **npm** or **yarn**

### 1. Clone the repository

```bash
git clone https://github.com/iChillyO/Share.git
cd Share
```

### 2. Install dependencies

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 3. Start the development servers

**Server** (runs on port 3001):
```bash
cd server
npm run dev
```

**Client** (runs on port 81 with proxy to server):
```bash
cd client
npm start
```

### 4. Production build

```bash
# Build the React frontend
cd client
npm run build

# Start the server (serves the built frontend automatically)
cd ../server
npm start
```

The app will be available at `http://localhost:3001`

---

## Project Structure

```
Share/
├── client/                 # React frontend
│   ├── public/             # Static assets
│   ├── src/
│   │   ├── components/     # UI components
│   │   │   ├── Header.js         # Top navigation bar
│   │   │   ├── FileGrid.js       # Main file display area
│   │   │   ├── FileItem.js       # Individual file/folder card
│   │   │   ├── Sidebar.js        # File details panel
│   │   │   ├── Modals.js         # Upload, rename, delete dialogs
│   │   │   ├── ContextMenus.js   # Right-click menus
│   │   │   ├── BreadcrumbItem.js # Navigation breadcrumb
│   │   │   ├── FileIcon.js       # File type icons
│   │   │   └── MediaContent.js   # Preview renderer
│   │   ├── hooks/          # Custom React hooks
│   │   │   ├── useFiles.js       # File fetching & sorting
│   │   │   ├── useSelection.js   # Multi-select logic
│   │   │   └── useUpload.js      # Upload queue management
│   │   ├── fonts/          # Custom fonts (Tajawal)
│   │   ├── App.js          # Root component
│   │   ├── index.css       # Tailwind & global styles
│   │   └── utils.js        # Helper functions
│   ├── tailwind.config.js  # Tailwind configuration
│   └── package.json
├── server/                 # Express backend
│   ├── server.js           # Main server file
│   ├── package.json
│   ├── uploads/            # File storage (created automatically)
│   └── temp_chunks/        # Temporary chunk storage (created automatically)
├── start.cmd               # Windows start script
└── README.md
```

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/files?folderId=` | List files in a directory |
| `GET` | `/api/folder-path/:id` | Get breadcrumb path |
| `POST` | `/api/folders` | Create a new folder |
| `PATCH` | `/api/files/:id/rename` | Rename a file or folder |
| `PATCH` | `/api/files/:id/move` | Move to a different folder |
| `DELETE` | `/api/files/:id` | Delete permanently |
| `POST` | `/api/upload` | Batch file upload |
| `POST` | `/api/upload-chunk` | Chunked upload (large files) |
| `POST` | `/api/files/copy` | Copy files to target folder |
| `GET` | `/api/files/:id/download` | Download a single file |
| `GET` | `/api/download-folder/:id` | Download folder as zip |
| `POST` | `/api/download-zip` | Download multiple items as zip |

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl + A` | Select all items |
| `Ctrl + C` | Copy selected |
| `Ctrl + X` | Cut selected |
| `Ctrl + V` | Paste |
| `Delete` | Delete selected |
| `F2` | Rename selected |
| `Double-click` | Open folder / Preview file |

---

## Configuration

### Server

Environment variables (optional):

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Server port |

### Client

The client proxies API requests to the server. Configure the proxy in `client/package.json` if needed.

---

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/new-feature`)
3. Commit your changes (`git commit -m 'Add new feature'`)
4. Push to the branch (`git push origin feature/new-feature`)
5. Open a Pull Request

---

## License

This project is licensed under the MIT License. See the [LICENSE](LICENSE) file for details.
