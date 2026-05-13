export const formatBytes = (bytes) => {
  if (!bytes || bytes === 0) return "0 Bytes";
  const k = 1024;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};
// Recursively read entries with loop for large directories
const readEntry = (entry, path = "") => {
  return new Promise((resolve) => {
    if (entry.isFile) {
      entry.file((file) => {
        file.path = path + file.name;
        resolve([file]);
      }, () => resolve([]));
    } else if (entry.isDirectory) {
      const dirReader = entry.createReader();
      let allEntries = [];
      
      const readBatch = () => {
        dirReader.readEntries(async (entries) => {
          if (entries.length > 0) {
            allEntries = allEntries.concat(entries);
            readBatch();
          } else {
            // All entries read, process them
            const files = await Promise.all(
              allEntries.map((e) => readEntry(e, path + entry.name + "/"))
            );
            resolve(files.flat());
          }
        }, () => resolve([]));
      };
      readBatch();
    } else {
      resolve([]);
    }
  });
};

export const scanFiles = async (dataTransferItems) => {
  const entries = [];
  for (let i = 0; i < dataTransferItems.length; i++) {
    const item = dataTransferItems[i];
    if (item.webkitGetAsEntry) {
      const entry = item.webkitGetAsEntry();
      if (entry) entries.push(entry);
    }
  }

  const files = await Promise.all(entries.map((e) => readEntry(e)));
  return files.flat();
};
