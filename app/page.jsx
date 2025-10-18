"use client";

/* eslint-disable @next/next/no-img-element */

import { useCallback, useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors
} from "@dnd-kit/core";
import { arrayMove, SortableContext, rectSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

const CATEGORY_MAP = [
  { key: "currentlyWatching", label: "Currently Watching" },
  { key: "planning", label: "Planning to Watch" },
  { key: "watched", label: "Watched" },
  { key: "dropped", label: "Dropped" }
];

const TYPE_TABS = [
  { value: "all", label: "All" },
  { value: "movie", label: "Movies" },
  { value: "tv", label: "TV Shows" }
];

const PLACEHOLDER_POSTER = "https://dummyimage.com/300x450/111111/ffffff&text=Poster";

const makeId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `id-${Math.random().toString(36).slice(2, 11)}`;

const SAMPLE_DATA = {
  currentlyWatching: [
    {
      id: "cw-1",
      title: "Dune: Part Two",
      type: "movie",
      poster: "https://image.tmdb.org/t/p/w500/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg",
      rating: 9,
      notes: "Epic scope, loving the pacing.",
      year: "2024"
    },
    {
      id: "cw-2",
      title: "The Last of Us",
      type: "tv",
      poster: "https://image.tmdb.org/t/p/w500/uKvVjHNqB5VmOrdxqAt2F7J78ED.jpg",
      rating: 8,
      notes: "Episode 6 next.",
      year: "2023"
    },
    {
      id: "cw-3",
      title: "Shōgun",
      type: "tv",
      poster: "https://image.tmdb.org/t/p/w500/zAUh9cJ1HW8fycQSK9r9nZhCSFR.jpg",
      rating: 10,
      notes: "Masterful atmosphere.",
      year: "2024"
    }
  ],
  planning: [
    {
      id: "pl-1",
      title: "Poor Things",
      type: "movie",
      poster: "https://image.tmdb.org/t/p/w500/8QVDXDiOGHRcAD4oM6MXjE0Gva1.jpg",
      rating: null,
      notes: "",
      year: "2023"
    },
    {
      id: "pl-2",
      title: "3 Body Problem",
      type: "tv",
      poster: "https://image.tmdb.org/t/p/w500/89e7qfpSdVnzfvw2lC6wTz0S0fe.jpg",
      rating: null,
      notes: "Finish the book first.",
      year: "2024"
    },
    {
      id: "pl-3",
      title: "The Iron Claw",
      type: "movie",
      poster: "https://image.tmdb.org/t/p/w500/h5mwdqSx90P7k15n4Z6aY3kcrmB.jpg",
      rating: null,
      notes: "",
      year: "2023"
    }
  ],
  watched: [
    {
      id: "wa-1",
      title: "Spider-Man: Across the Spider-Verse",
      type: "movie",
      poster: "https://image.tmdb.org/t/p/w500/diiENAGolrHbksU3fZ1J3eZ6UIU.jpg",
      rating: 9,
      notes: "Still dazzled by the visuals.",
      year: "2023"
    },
    {
      id: "wa-2",
      title: "Oppenheimer",
      type: "movie",
      poster: "https://image.tmdb.org/t/p/w500/b0pl6Jlw3u0p1tamUQJP6gvZkZl.jpg",
      rating: 8,
      notes: "Need a rewatch with subtitles.",
      year: "2023"
    },
    {
      id: "wa-3",
      title: "Severance",
      type: "tv",
      poster: "https://image.tmdb.org/t/p/w500/2bXqB78BMnAQ0j9BzUZHejXlogT.jpg",
      rating: 9,
      notes: "Waiting on season two.",
      year: "2022"
    },
    {
      id: "wa-4",
      title: "Past Lives",
      type: "movie",
      poster: "https://image.tmdb.org/t/p/w500/yXdORrc4npilMRZ8VnfheLmRc6Q.jpg",
      rating: 8,
      notes: "Bittersweet and lingering.",
      year: "2023"
    }
  ],
  dropped: [
    {
      id: "dr-1",
      title: "Manifest",
      type: "tv",
      poster: "https://image.tmdb.org/t/p/w500/b0EdwQ9AV2XpzGueGSVy4iVPMyA.jpg",
      rating: 4,
      notes: "Lost interest halfway through season two.",
      year: "2018"
    },
    {
      id: "dr-2",
      title: "Morbius",
      type: "movie",
      poster: "https://image.tmdb.org/t/p/w500/6JjfSchsU6daXk2AKX8EEBjO3Fm.jpg",
      rating: 3,
      notes: "Couldn't keep watching.",
      year: "2022"
    },
    {
      id: "dr-3",
      title: "The Witcher",
      type: "tv",
      poster: "https://image.tmdb.org/t/p/w500/8ZYE2zJ85rhbzwKCApoG20fclLX.jpg",
      rating: 5,
      notes: "Season three felt off.",
      year: "2023"
    }
  ]
};

const SortableCard = ({
  item,
  categoryKey,
  onOpenDetail,
  isNotesExpanded,
  onToggleNotes
}) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    data: { category: categoryKey }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={clsx("watch-card glass-surface", item.type)}
      {...attributes}
      {...listeners}
    >
      <div className="watch-card-header">
        <span className="badge">{item.type === "movie" ? "Movie" : "TV"}</span>
        {item.year ? <span className="year">{item.year}</span> : null}
      </div>
      <div className="poster-wrap" onClick={() => onOpenDetail(item.id, categoryKey)}>
        <img src={item.poster} alt={item.title} loading="lazy" />
        <div className="poster-overlay">Edit</div>
      </div>
      <div className="watch-card-content">
        <h3 title={item.title}>{item.title}</h3>
        <div className="rating-chip">
          {item.rating ? `${item.rating}/10` : "Rate"}
        </div>
        <button
          className="notes-toggle"
          onClick={() => onToggleNotes(isNotesExpanded ? null : item.id)}
        >
          Notes
        </button>
        {isNotesExpanded ? (
          <p className="notes-text">{item.notes ? item.notes : "No notes yet."}</p>
        ) : null}
      </div>
    </div>
  );
};

const CategoryTabs = ({ value, onChange }) => {
  return (
    <div className="category-tabs">
      {TYPE_TABS.map((tab) => (
        <button
          key={tab.value}
          className={clsx("tab-chip", value === tab.value && "active")}
          onClick={() => onChange(tab.value)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
};

const RatingSelector = ({ current, onSelect }) => {
  return (
    <div className="rating-selector">
      {Array.from({ length: 10 }).map((_, idx) => {
        const value = idx + 1;
        return (
          <button
            key={value}
            className={clsx("rating-dot", current === value && "active")}
            onClick={() => onSelect(value)}
          >
            {value}
          </button>
        );
      })}
    </div>
  );
};

const EditPanel = ({
  item,
  categoryKey,
  onClose,
  onUpdate,
  onDelete,
  onRatingChange
}) => {
  const [draft, setDraft] = useState(() => ({
    title: item.title,
    poster: item.poster,
    notes: item.notes || ""
  }));

  useEffect(() => {
    setDraft({
      title: item.title,
      poster: item.poster,
      notes: item.notes || ""
    });
  }, [item.id, item.title, item.poster, item.notes]);

  return (
    <div className="edit-panel-backdrop" onClick={onClose}>
      <div className="edit-panel glass-surface" onClick={(e) => e.stopPropagation()}>
        <div className="edit-panel-header">
          <h2>Edit</h2>
          <button className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>
        <div className="edit-panel-body">
          <div className="edit-poster">
            <img src={draft.poster} alt={draft.title} />
          </div>
          <div className="edit-form">
            <label>
              Title
              <input
                value={draft.title}
                onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
              />
            </label>
            <label>
              Poster URL
              <input
                value={draft.poster}
                onChange={(e) => setDraft((prev) => ({ ...prev, poster: e.target.value }))}
              />
            </label>
            <label>
              Notes
              <textarea
                rows={4}
                value={draft.notes}
                onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </label>
          </div>
        </div>
        <div className="rating-edit-block">
          <span>Score</span>
          <RatingSelector current={item.rating} onSelect={onRatingChange} />
        </div>
        <div className="edit-panel-actions">
          <button
            className="ghost-btn"
            onClick={() => {
              onDelete(item.id, categoryKey);
              onClose();
            }}
          >
            Delete
          </button>
          <button
            className="primary-btn"
            onClick={() => {
              onUpdate(item.id, categoryKey, draft);
              onClose();
            }}
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

const CategoryColumn = ({
  category,
  items,
  filterValue,
  onFilterChange,
  onOpenDetail,
  expandedNotesId,
  setExpandedNotesId
}) => {
  const { setNodeRef, isOver } = useDroppable({
    id: category.key
  });

  return (
    <div
      ref={setNodeRef}
      className={clsx("category-column glass-surface", isOver && "droppable-active")}
    >
      <div className="category-header">
        <div>
          <h2>{category.label}</h2>
          <span className="category-count">{items.length} items</span>
        </div>
        <CategoryTabs value={filterValue} onChange={onFilterChange} />
      </div>
      <div className="category-grid">
        <SortableContext id={category.key} items={items.map((item) => item.id)} strategy={rectSortingStrategy}>
          {items.length === 0 ? (
            <div className="empty-drop-hint">Drop items here</div>
          ) : null}
          {items.map((item) => (
            <SortableCard
              key={item.id}
              categoryKey={category.key}
              item={item}
              isNotesExpanded={expandedNotesId === item.id}
              onToggleNotes={setExpandedNotesId}
              onOpenDetail={onOpenDetail}
            />
          ))}
        </SortableContext>
      </div>
    </div>
  );
};

export default function HomePage() {
  const [collections, setCollections] = useState(SAMPLE_DATA);
  const [categoryFilters, setCategoryFilters] = useState({
    currentlyWatching: "all",
    planning: "all",
    watched: "all",
    dropped: "all"
  });
  const [globalFilter, setGlobalFilter] = useState({
    type: "all",
    hideRated: false,
    hideUnrated: false
  });
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [searchMode, setSearchMode] = useState("all");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [draftItem, setDraftItem] = useState({
    title: "",
    poster: "",
    type: "movie",
    category: "currentlyWatching",
    notes: "",
    rating: null,
    year: ""
  });
  const [expandedNotesId, setExpandedNotesId] = useState(null);
  const [activeDetail, setActiveDetail] = useState(null);
  const [activeDrag, setActiveDrag] = useState(null);
  const [persistLocal, setPersistLocal] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const storedPersist = localStorage.getItem("watchlist-persist");
    if (storedPersist === "false") {
      setPersistLocal(false);
    } else {
      const storedData = localStorage.getItem("watchlist-data");
      if (storedData) {
        try {
          const parsed = JSON.parse(storedData);
          setCollections((prev) => ({
            currentlyWatching: parsed.currentlyWatching ?? prev.currentlyWatching,
            planning: parsed.planning ?? prev.planning,
            watched: parsed.watched ?? prev.watched,
            dropped: parsed.dropped ?? prev.dropped
          }));
        } catch (err) {
          console.warn("Failed to parse stored watchlist", err);
        }
      }
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    localStorage.setItem("watchlist-persist", persistLocal ? "true" : "false");
    if (!persistLocal) {
      localStorage.removeItem("watchlist-data");
    }
  }, [persistLocal]);

  useEffect(() => {
    if (typeof window === "undefined" || !persistLocal) return;
    localStorage.setItem("watchlist-data", JSON.stringify(collections));
  }, [collections, persistLocal]);

  useEffect(() => {
    if (!searchTerm) {
      setSearchResults([]);
      setSearchError("");
      return;
    }
    const controller = new AbortController();
    const handleSearch = async () => {
      setSearchLoading(true);
      setSearchError("");

      const tasks = [];
      const encodedTerm = encodeURIComponent(searchTerm.trim());

      if (searchMode === "all" || searchMode === "movies") {
        tasks.push(
          fetch(`https://itunes.apple.com/search?term=${encodedTerm}&media=movie&limit=10`, {
            signal: controller.signal
          })
            .then((res) => res.json())
            .then((data) =>
              data.results.map((entry) => ({
                id: `itunes-${entry.trackId}`,
                title: entry.trackName,
                type: "movie",
                year: entry.releaseDate ? new Date(entry.releaseDate).getFullYear().toString() : "",
                poster: entry.artworkUrl100?.replace("100x100bb", "500x500bb"),
                overview: entry.longDescription || entry.shortDescription || ""
              }))
            )
        );
      }

      if (searchMode === "all" || searchMode === "tv") {
        tasks.push(
          fetch(`https://api.tvmaze.com/search/shows?q=${encodedTerm}`, { signal: controller.signal })
            .then((res) => res.json())
            .then((data) =>
              data.map((entry) => ({
                id: `tvmaze-${entry.show.id}`,
                title: entry.show.name,
                type: "tv",
                year: entry.show.premiered
                  ? entry.show.premiered.split("-")[0]
                  : entry.show.ended
                  ? entry.show.ended.split("-")[0]
                  : "",
                poster: entry.show.image?.original || entry.show.image?.medium || "",
                overview: entry.show.summary ? entry.show.summary.replace(/<[^>]+>/g, "") : ""
              }))
            )
        );
      }

      try {
        const joined = (await Promise.all(tasks)).flat();
        setSearchResults(joined.slice(0, 15));
      } catch (error) {
        if (error.name !== "AbortError") {
          setSearchError("Search failed.");
        }
      } finally {
        setSearchLoading(false);
      }
    };

    const debounce = setTimeout(handleSearch, 350);
    return () => {
      controller.abort();
      clearTimeout(debounce);
    };
  }, [searchTerm, searchMode]);

  const filteredCollections = useMemo(() => {
    const next = {};
    for (const category of CATEGORY_MAP) {
      const tabFilter = categoryFilters[category.key];
      const items = collections[category.key] || [];
      next[category.key] = items.filter((item) => {
        const categoryTypeMatch = tabFilter === "all" || item.type === tabFilter;
        const globalTypeMatch = globalFilter.type === "all" || item.type === globalFilter.type;
        const ratedPass = globalFilter.hideRated ? item.rating === null : true;
        const unratedPass = globalFilter.hideUnrated ? item.rating !== null : true;
        return categoryTypeMatch && globalTypeMatch && ratedPass && unratedPass;
      });
    }
    return next;
  }, [collections, categoryFilters, globalFilter]);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 }
    })
  );

  const findCategoryByItemId = useCallback(
    (id) => {
      if (!id) return null;
      return CATEGORY_MAP.find((category) =>
        collections[category.key]?.some((item) => item.id === id)
      )?.key;
    },
    [collections]
  );

  const handleAddItem = (payload) => {
    if (!payload.title.trim()) return;
    const newItem = {
      id: makeId(),
      title: payload.title.trim(),
      poster: payload.poster || PLACEHOLDER_POSTER,
      type: payload.type,
      notes: payload.notes || "",
      rating: payload.rating || null,
      year: payload.year ? payload.year.trim() : ""
    };
    setCollections((prev) => ({
      ...prev,
      [payload.category]: [newItem, ...prev[payload.category]]
    }));
    setDraftItem({
      title: "",
      poster: "",
      type: payload.type,
      category: payload.category,
      notes: "",
      rating: null,
      year: ""
    });
    setSearchTerm("");
    setSearchResults([]);
  };

  const handleUpdateItem = (id, categoryKey, update) => {
    setCollections((prev) => ({
      ...prev,
      [categoryKey]: prev[categoryKey].map((item) =>
        item.id === id
          ? {
              ...item,
              ...update,
              title: update.title?.trim() || item.title,
              poster: update.poster || item.poster,
              notes: update.notes ?? item.notes
            }
          : item
      )
    }));
  };

  const handleRatingChange = (id, categoryKey, rating) => {
    setCollections((prev) => ({
      ...prev,
      [categoryKey]: prev[categoryKey].map((item) =>
        item.id === id
          ? {
              ...item,
              rating
            }
          : item
      )
    }));
  };

  const handleDeleteItem = (id, categoryKey) => {
    setCollections((prev) => ({
      ...prev,
      [categoryKey]: prev[categoryKey].filter((item) => item.id !== id)
    }));
  };

  const handleDragStart = (event) => {
    const currentCategory = findCategoryByItemId(event.active.id);
    if (!currentCategory) return;
    const item = collections[currentCategory].find((entry) => entry.id === event.active.id);
    setActiveDrag({ id: event.active.id, category: currentCategory });
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;
    setActiveDrag(null);
    if (!over) return;
    const sourceCategory = findCategoryByItemId(active.id);
    if (!sourceCategory) return;

    let destinationCategory = findCategoryByItemId(over.id);
    if (!destinationCategory) {
      const container = CATEGORY_MAP.find((entry) => entry.key === over.id);
      destinationCategory = container ? container.key : null;
    }
    if (!destinationCategory) return;

    if (sourceCategory === destinationCategory) {
      const oldIndex = collections[sourceCategory].findIndex((item) => item.id === active.id);
      const newIndex = collections[destinationCategory].findIndex((item) => item.id === over.id);
      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;
      setCollections((prev) => ({
        ...prev,
        [sourceCategory]: arrayMove(prev[sourceCategory], oldIndex, newIndex)
      }));
      return;
    }

    const movingItem = collections[sourceCategory].find((item) => item.id === active.id);
    if (!movingItem) return;
    setCollections((prev) => {
      const updatedSource = prev[sourceCategory].filter((item) => item.id !== active.id);
      const destinationItems = prev[destinationCategory];
      const overIndex = destinationItems.findIndex((item) => item.id === over.id);
      const insertAt = overIndex === -1 ? destinationItems.length : overIndex;
      const newDestination = [
        ...destinationItems.slice(0, insertAt),
        movingItem,
        ...destinationItems.slice(insertAt)
      ];
      return {
        ...prev,
        [sourceCategory]: updatedSource,
        [destinationCategory]: newDestination
      };
    });
  };

  const handleDragCancel = () => {
    setActiveDrag(null);
  };

  const handleImport = async (file) => {
    if (!file) return;
    const text = await file.text();
    try {
      const parsed = JSON.parse(text);
      setCollections((prev) => ({
        currentlyWatching: parsed.currentlyWatching ?? prev.currentlyWatching,
        planning: parsed.planning ?? prev.planning,
        watched: parsed.watched ?? prev.watched,
        dropped: parsed.dropped ?? prev.dropped
      }));
    } catch (error) {
      console.warn("Import failed", error);
    }
  };

  const handleExport = () => {
    const payload = JSON.stringify(collections, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "watchlist.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const activeDetailItem = useMemo(() => {
    if (!activeDetail) return null;
    const categoryKey = findCategoryByItemId(activeDetail);
    if (!categoryKey) return null;
    const item = collections[categoryKey].find((entry) => entry.id === activeDetail);
    if (!item) return null;
    return { item, categoryKey };
  }, [activeDetail, collections, findCategoryByItemId]);

  return (
    <div className="layout-shell">
      <aside className={clsx("sidebar glass-surface", sidebarCollapsed && "collapsed")}>
        <div className="sidebar-top">
          <button
            className="collapse-toggle"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
          >
            {sidebarCollapsed ? "➤" : "◀"}
          </button>
          {!sidebarCollapsed ? <h1>Watchlist</h1> : null}
        </div>
        {!sidebarCollapsed ? (
          <>
            <div className="search-block">
              <label className="block-label">Smart Search</label>
              <div className="search-bar">
                <input
                  placeholder="Search movies or shows"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchLoading ? <span className="spinner" /> : null}
              </div>
              <div className="search-mode">
                {["all", "movies", "tv"].map((mode) => (
                  <button
                    key={mode}
                    className={clsx("pill", searchMode === mode && "active")}
                    onClick={() => setSearchMode(mode)}
                  >
                    {mode === "all" ? "All" : mode === "movies" ? "Movies" : "TV"}
                  </button>
                ))}
              </div>
              {searchError ? <p className="error-text">{searchError}</p> : null}
              {searchResults.length > 0 ? (
                <div className="search-results glass-surface">
                  {searchResults.map((result) => (
                    <button
                      key={result.id}
                      className="search-item"
                      onClick={() => {
                        setDraftItem((prev) => ({
                          ...prev,
                          title: result.title,
                          poster: result.poster,
                          type: result.type,
                          notes: result.overview ? result.overview.slice(0, 180) : prev.notes || "",
                          rating: null,
                          year: result.year || prev.year || ""
                        }));
                        setSearchResults([]);
                        setSearchTerm(result.title);
                      }}
                    >
                      <img src={result.poster || PLACEHOLDER_POSTER} alt="" />
                      <div>
                        <strong>{result.title}</strong>
                        <span>{result.type === "movie" ? "Movie" : "TV Show"}</span>
                        {result.year ? <span className="muted">{result.year}</span> : null}
                      </div>
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="add-block">
              <label className="block-label">Add Item</label>
              <input
                placeholder="Title"
                value={draftItem.title}
                onChange={(e) => setDraftItem((prev) => ({ ...prev, title: e.target.value }))}
              />
              <input
                placeholder="Poster URL"
                value={draftItem.poster}
                onChange={(e) => setDraftItem((prev) => ({ ...prev, poster: e.target.value }))}
              />
              <input
                placeholder="Year"
                value={draftItem.year}
                onChange={(e) => setDraftItem((prev) => ({ ...prev, year: e.target.value }))}
              />
              <select
                value={draftItem.type}
                onChange={(e) => setDraftItem((prev) => ({ ...prev, type: e.target.value }))}
              >
                <option value="movie">Movie</option>
                <option value="tv">TV Show</option>
              </select>
              <select
                value={draftItem.category}
                onChange={(e) => setDraftItem((prev) => ({ ...prev, category: e.target.value }))}
              >
                {CATEGORY_MAP.map((category) => (
                  <option key={category.key} value={category.key}>
                    {category.label}
                  </option>
                ))}
              </select>
              <textarea
                rows={3}
                placeholder="Notes"
                value={draftItem.notes}
                onChange={(e) => setDraftItem((prev) => ({ ...prev, notes: e.target.value }))}
              />
              <div className="rating-mini">
                <span>Score</span>
                <RatingSelector
                  current={draftItem.rating}
                  onSelect={(value) => setDraftItem((prev) => ({ ...prev, rating: value }))}
                />
              </div>
              <button className="primary-btn full" onClick={() => handleAddItem(draftItem)}>
                Add to {CATEGORY_MAP.find((cat) => cat.key === draftItem.category)?.label}
              </button>
            </div>
            <div className="filter-block">
              <label className="block-label">Filters</label>
              <div className="filter-row">
                <span>Global Type</span>
                <div className="filter-chips">
                  {TYPE_TABS.map((tab) => (
                    <button
                      key={tab.value}
                      className={clsx("pill", globalFilter.type === tab.value && "active")}
                      onClick={() => setGlobalFilter((prev) => ({ ...prev, type: tab.value }))}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={globalFilter.hideRated}
                  onChange={(e) =>
                    setGlobalFilter((prev) => ({
                      ...prev,
                      hideRated: e.target.checked,
                      hideUnrated: e.target.checked && prev.hideUnrated ? false : prev.hideUnrated
                    }))
                  }
                />
                <span>Hide rated items</span>
              </label>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={globalFilter.hideUnrated}
                  onChange={(e) =>
                    setGlobalFilter((prev) => ({
                      ...prev,
                      hideUnrated: e.target.checked,
                      hideRated: e.target.checked && prev.hideRated ? false : prev.hideRated
                    }))
                  }
                />
                <span>Hide unrated items</span>
              </label>
            </div>
            <div className="backup-block">
              <label className="block-label">Import / Export</label>
              <div className="button-row">
                <button className="ghost-btn" onClick={handleExport}>
                  Export JSON
                </button>
                <label className="ghost-btn">
                  Import JSON
                  <input
                    type="file"
                    accept="application/json"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      handleImport(file);
                      e.target.value = "";
                    }}
                    hidden
                  />
                </label>
              </div>
            </div>
            <div className="settings-block">
              <label className="block-label">Settings</label>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={persistLocal}
                  onChange={(e) => setPersistLocal(e.target.checked)}
                />
                <span>Persist to device</span>
              </label>
              <p className="muted">
                Local storage keeps your list cached. Turn off for temporary sessions.
              </p>
            </div>
          </>
        ) : null}
      </aside>
      <main className="content-area">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={handleDragCancel}
        >
          <div className="board-grid">
            {CATEGORY_MAP.map((category) => (
              <div key={category.key} className="board-cell">
                <CategoryColumn
                  category={category}
                  items={filteredCollections[category.key]}
                  filterValue={categoryFilters[category.key]}
                  onFilterChange={(value) =>
                    setCategoryFilters((prev) => ({ ...prev, [category.key]: value }))
                  }
                  onOpenDetail={(id) => setActiveDetail(id)}
                  expandedNotesId={expandedNotesId}
                  setExpandedNotesId={setExpandedNotesId}
                />
              </div>
            ))}
          </div>
          <DragOverlay dropAnimation={null}>
            {activeDrag ? (
              <div className="drag-overlay-chip glass-surface">
                {
                  collections[activeDrag.category].find((item) => item.id === activeDrag.id)?.title ||
                  "Moving"
                }
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      </main>
      {activeDetailItem ? (
        <EditPanel
          item={activeDetailItem.item}
          categoryKey={activeDetailItem.categoryKey}
          onClose={() => setActiveDetail(null)}
          onUpdate={handleUpdateItem}
          onDelete={handleDeleteItem}
          onRatingChange={(value) =>
            handleRatingChange(activeDetailItem.item.id, activeDetailItem.categoryKey, value)
          }
        />
      ) : null}
    </div>
  );
}
