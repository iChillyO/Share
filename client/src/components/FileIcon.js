import React from "react";
import {
  FileText,
  Image as ImageIcon,
  Video,
  Music,
} from "lucide-react";

const FileIcon = ({ ext, size }) => {
  if (["png", "jpg", "jpeg", "gif", "webp"].includes(ext))
    return <ImageIcon size={size} className="text-blue-500" />;
  if (["mp4", "webm", "mov"].includes(ext))
    return <Video size={size} className="text-purple-500" />;
  if (["mp3", "wav", "flac"].includes(ext))
    return <Music size={size} className="text-pink-500" />;
  return <FileText size={size} className="text-slate-400" />;
};

export default FileIcon;
