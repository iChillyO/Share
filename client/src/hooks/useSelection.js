import { useState, useRef, useCallback } from "react";

export const useSelection = (sortedItems) => {
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [selectionBox, setSelectionBox] = useState(null);
  const [isSelecting, setIsSelecting] = useState(false);
  const selectionStartRef = useRef(null);
  const itemRefs = useRef(new Map());

  const [lastSelectedId, setLastSelectedId] = useState(null);
  const selectionMoved = useRef(false);

  const handleSelection = useCallback((item, e) => {
    // If multiple selection modifier used
    if (e.ctrlKey || e.metaKey) {
      setSelectedIds(prev => {
        const next = new Set(prev);
        if (next.has(item.id)) {
            next.delete(item.id);
            setLastSelectedId(null);
        } else {
            next.add(item.id);
            setLastSelectedId(item.id);
        }
        return next;
      });
    } else if (e.shiftKey && lastSelectedId) {
       // Range selection
       const items = sortedItems; // dependency on sortedItems
       const idx1 = items.findIndex(i => i.id === lastSelectedId);
       const idx2 = items.findIndex(i => i.id === item.id);
       
       if (idx1 !== -1 && idx2 !== -1) {
           const start = Math.min(idx1, idx2);
           const end = Math.max(idx1, idx2);
           const range = items.slice(start, end + 1).map(i => i.id);
           setSelectedIds(new Set(range));
           // Conserve lastSelectedId as the anchor? Or move it?
           // Typically Shift clicking extends from Anchor. 
           // We keep lastSelectedId as is? Or update? 
           // Standard: updating anchor usually requires Ctrl+Click. Shift extends.
           // Let's keep lastSelectedId unchanged to allow expanding range.
       }
    } else {
      // Single selection
      setSelectedIds(new Set([item.id]));
      setLastSelectedId(item.id);
    }
  }, [lastSelectedId, sortedItems]);

  const handleMouseDown = (e) => {
    if (e.target.closest('.file-item') || e.button !== 0) return;
    
    // Check if clicking scrollbar?
    // If clicking container
    setIsSelecting(true);
    const rect = e.currentTarget.getBoundingClientRect();
    const scrollTop = e.currentTarget.scrollTop;
    const startX = e.clientX - rect.left;
    const startY = e.clientY - rect.top + scrollTop;

    selectionStartRef.current = {
      x: startX,
      y: startY,
      initialIds: new Set(e.ctrlKey || e.metaKey ? selectedIds : [])
    };
    setSelectionBox({ x: startX, y: startY, width: 0, height: 0 }); 
    
    if (!e.ctrlKey && !e.metaKey) {
      setSelectedIds(new Set());
    }
    selectionMoved.current = false;
  };

  const handleMouseMove = (e) => {
    if (!isSelecting) return;
    selectionMoved.current = true;
    const rect = e.currentTarget.getBoundingClientRect();
    const scrollTop = e.currentTarget.scrollTop;
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top + scrollTop;
    const start = selectionStartRef.current;

    const rawBox = {
      x: Math.min(currentX, start.x),
      y: Math.min(currentY, start.y),
      width: Math.abs(currentX - start.x),
      height: Math.abs(currentY - start.y)
    };

    setSelectionBox(rawBox);

    const nextSelected = new Set(start.initialIds);
    sortedItems.forEach(item => {
      const node = itemRefs.current.get(item.id);
      if (node) {
        // node.offsetLeft is relative to offsetParent. 
        // FileGrid `main` has `relative`. So offsetLeft is relative to main.
        // rawBox x/y are also relative to main (clientX - rect.left).
        // scrollTop is added to valid Y.
        // So we compare:
        // Item: left, top, right, bottom relative to Container
        const itemLeft = node.offsetLeft;
        const itemTop = node.offsetTop; 
        const itemWidth = node.offsetWidth;
        const itemHeight = node.offsetHeight;

        // Box: x, y, width, height (already relative to Container including Scroll)
        // Check intersection
        const isOverlapping = !(
          rawBox.x > itemLeft + itemWidth ||
          rawBox.x + rawBox.width < itemLeft || 
          rawBox.y > itemTop + itemHeight ||
          rawBox.y + rawBox.height < itemTop
        );

        if (isOverlapping) nextSelected.add(item.id);
      }
    });
    setSelectedIds(nextSelected);
  };
    
  const handleMouseUp = () => {
    setIsSelecting(false);
    setSelectionBox(null);
  };

  const handleContainerClick = () => {
    if (!selectionMoved.current) {
      setSelectedIds(new Set());
    }
    selectionMoved.current = false;
  };

  return {
    selectedIds,
    setSelectedIds,
    selectionBox,
    isSelecting,
    itemRefs,
    handleSelection,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleContainerClick
  };
};
