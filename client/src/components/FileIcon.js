import React from "react";
import {
  FileText,
  Image as ImageIcon,
  Video,
  Music,
  FileCode,
  FileArchive,
  File,
} from "lucide-react";

const FileIcon = ({ ext, size }) => {
  if (["png", "jpg", "jpeg", "gif", "webp", "svg", "bmp"].includes(ext))
    return <ImageIcon size={size} className="text-sky-500" />;
  if (["mp4", "webm", "mov", "avi", "mkv"].includes(ext))
    return <Video size={size} className="text-purple-500" />;
  if (["mp3", "wav", "flac", "ogg", "aac"].includes(ext))
    return <Music size={size} className="text-rose-500" />;
  if (["js", "ts", "jsx", "tsx", "py", "rb", "go", "rs", "java", "css", "html", "json", "xml"].includes(ext))
    return <FileCode size={size} className="text-emerald-500" />;
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext))
    return <FileArchive size={size} className="text-orange-500" />;
  if (["pdf", "doc", "docx", "txt", "md"].includes(ext))
    return <FileText size={size} className="text-blue-500" />;
  return <File size={size} className="text-surface-400" />;
};

export default FileIcon;
