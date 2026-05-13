import React from "react";
import { FilePond, registerPlugin } from "react-filepond";
import "filepond/dist/filepond.min.css";
import FilePondPluginFileValidateType from "filepond-plugin-file-validate-type";
import FilePondPluginFileValidateSize from "filepond-plugin-file-validate-size";

registerPlugin(FilePondPluginFileValidateType, FilePondPluginFileValidateSize);

const BACKEND_URL = `${window.location.protocol}//${window.location.hostname}:3001`;

function FilePondUploader({ onUploadComplete }) {
  return (
    <FilePond
      name="file" // <-- Add this line to match the server's expected field
      allowMultiple={true}
      chunkUploads={true}
      chunkSize={20 * 1024 * 1024} // 20MB
      maxParallelUploads={32}
      server={{
        process: {
          url: `${BACKEND_URL}/upload-chunk`,
          method: "POST",
        },
        fetch: null,
        revert: null,
        restore: null,
        load: null,
      }}
      onprocessfiles={onUploadComplete}
      labelIdle='Drag & Drop or <span class="filepond--label-action">Browse</span>'
    />
  );
}

export default FilePondUploader;