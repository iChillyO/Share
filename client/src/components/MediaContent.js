import React from "react";
import { Music } from "lucide-react";

const MediaContent = ({ item }) => {
  const ext = item.name.split(".").pop().toLowerCase();
  const url = `/uploads/${item.name}`;

  if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) {
    return (
      <img
        src={url}
        alt={item.name}
        className="max-w-full max-h-[80vh] object-contain"
      />
    );
  }
  if (["mp4", "webm"].includes(ext)) {
    return (
      <video src={url} controls autoPlay className="max-w-full max-h-[80vh] rounded-lg" />
    );
  }
  if (["mp3", "wav"].includes(ext)) {
    return (
      <div className="p-10 flex flex-col items-center gap-6 text-white">
        <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center animate-pulse-soft">
          <Music size={48} className="text-white" />
        </div>
        <p className="font-medium text-lg">{item.name}</p>
        <audio src={url} controls autoPlay className="w-full max-w-md" />
      </div>
    );
  }
  return (
    <div className="text-surface-400 p-20 text-center">
      <p className="text-lg font-medium">Preview not available</p>
      <p className="text-sm mt-2">This file type cannot be previewed</p>
    </div>
  );
};

export default MediaContent;
