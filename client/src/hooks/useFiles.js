import { useState, useEffect, useMemo } from "react";
import toast from "react-hot-toast";

export const useFiles = (api, currentFolder, setCurrentFolder, search, sortBy, sortOrder) => {
  const [files, setFiles] = useState([]);
  const [breadcrumbs, setBreadcrumbs] = useState([]);
  const [loading, setLoading] = useState(false);

  // Fetch files when folder changes
  const fetchFiles = async () => {
    setLoading(true);
    try {
      const url = currentFolder ? `/files?folderId=${currentFolder}` : "/files";
      const { data } = await api.get(url);
      setFiles(data);

      if (currentFolder) {
         try {
             const pathRes = await api.get(`/folder-path/${currentFolder}`);
             setBreadcrumbs(pathRes.data);
         } catch(e) {
             console.error("Failed to load breadcrumbs");
         }
      } else {
          setBreadcrumbs([]);
      }
    } catch (err) {
      toast.error("Failed to load files");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
      fetchFiles();
  }, [currentFolder]); // Trigger fetch on folder change
  
  // Re-implement breadcrumb fetching logic from App.js if it was there
  // Actually, let's keep it simple.
  
  const sortedItems = useMemo(() => {
    return files
      .filter(f => f.parentId === currentFolder && f.name.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => {
        if (a.isFolder !== b.isFolder) return b.isFolder ? -1 : 1;
        let valA = a[sortBy];
        let valB = b[sortBy];
        if (sortBy === "name") {
          valA = (valA || "").toLowerCase();
          valB = (valB || "").toLowerCase();
        }
        if (valA < valB) return sortOrder === "asc" ? -1 : 1;
        if (valA > valB) return sortOrder === "asc" ? 1 : -1;
        return 0;
      });
  }, [files, currentFolder, search, sortBy, sortOrder]);

  const moveItem = async (itemId, targetFolderId) => {
     if (itemId === targetFolderId) return;
    try {
      await api.patch(`/files/${itemId}/move`, { parentId: targetFolderId });
      toast.success("Moved successfully");
      fetchFiles();
    } catch (e) {
      toast.error("Move failed");
    }
  };

  return { files, setFiles, loading, sortedItems, fetchFiles, moveItem, breadcrumbs };
};
