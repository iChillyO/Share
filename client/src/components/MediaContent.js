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
      <video src={url} controls autoPlay className="max-w-full max-h-[80vh]" />
    );
  }
  if (["mp3", "wav"].includes(ext)) {
    return (
      <div className="p-10 flex flex-col items-center gap-6 text-white">
        <Music size={100} className="text-primary-500 animate-pulse" />
        <p className="font-bold text-lg">{item.name}</p>
        <audio src={url} controls autoPlay className="w-full max-w-md" />
      </div>
    );
  }
  return (
    <div className="text-white p-20 font-black">PREVIEW NOT SUPPORTED</div>
  );
};

export default MediaContent;
