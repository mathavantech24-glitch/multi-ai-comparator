import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import "./ImageHistory.css";


function getStoredToken() {
  return (
    localStorage.getItem("access_token") ||
    localStorage.getItem("accessToken") ||
    localStorage.getItem("token") ||
    sessionStorage.getItem("access_token") ||
    sessionStorage.getItem("accessToken") ||
    sessionStorage.getItem("token") ||
    ""
  );
}


function ImageHistory({
  isOpen = false,
  onClose,
  apiBaseUrl = "https://multi-ai-comparator-api.onrender.com",
  accessToken = "",
  initialImageId = "",
}) {
  const [images, setImages] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [deletingId, setDeletingId] = useState("");


  const token = accessToken || getStoredToken();


  const toAbsoluteImageUrl = useCallback(
    (imageUrl) => {
      if (!imageUrl) {
        return "";
      }

      if (
        imageUrl.startsWith("http://") ||
        imageUrl.startsWith("https://") ||
        imageUrl.startsWith("data:") ||
        imageUrl.startsWith("blob:")
      ) {
        return imageUrl;
      }

      const base = apiBaseUrl.replace(/\/+$/, "");
      const path = imageUrl.startsWith("/")
        ? imageUrl
        : `/${imageUrl}`;

      return `${base}${path}`;
    },
    [apiBaseUrl]
  );


  const request = useCallback(
    async (url, options = {}) => {
      if (!token) {
        throw new Error(
          "Your login session was not found. Please sign in again."
        );
      }

      const response = await fetch(url, {
        ...options,
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      });

      let data = null;

      try {
        data = await response.json();
      } catch {
        data = null;
      }

      if (response.status === 401) {
        throw new Error(
          "Your session has expired or is invalid. Please sign in again."
        );
      }

      if (!response.ok) {
        throw new Error(
          data?.detail ||
            data?.message ||
            `Request failed (${response.status}).`
        );
      }

      return data;
    },
    [token]
  );


  const loadImages = useCallback(
    async () => {
      setLoading(true);
      setError("");

      try {
        const data = await request(
          `${apiBaseUrl}/image-history?limit=100&skip=0`
        );

        const nextImages = Array.isArray(data?.images)
          ? data.images
          : [];

        setImages(nextImages);

        if (initialImageId) {
          const match = nextImages.find(
            (item) => item.id === initialImageId
          );

          if (match) {
            setSelectedImage(match);
          }
        }
      } catch (requestError) {
        console.error(
          "Image history loading error:",
          requestError
        );

        setError(
          requestError?.message ||
            "Unable to load generated images."
        );
      } finally {
        setLoading(false);
      }
    },
    [
      apiBaseUrl,
      initialImageId,
      request,
    ]
  );


  useEffect(() => {
    if (!isOpen) {
      return;
    }

    loadImages();
  }, [
    isOpen,
    loadImages,
  ]);


  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const previousOverflow =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key !== "Escape") {
        return;
      }

      if (selectedImage) {
        setSelectedImage(null);
        return;
      }

      onClose?.();
    };

    window.addEventListener(
      "keydown",
      handleKeyDown
    );

    return () => {
      document.body.style.overflow =
        previousOverflow;

      window.removeEventListener(
        "keydown",
        handleKeyDown
      );
    };
  }, [
    isOpen,
    onClose,
    selectedImage,
  ]);


  const filteredImages = useMemo(() => {
    const value =
      search.trim().toLowerCase();

    if (!value) {
      return images;
    }

    return images.filter((image) => {
      const searchable = [
        image?.prompt,
        image?.style,
        image?.aspect_ratio,
        image?.model,
        image?.provider,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchable.includes(value);
    });
  }, [
    images,
    search,
  ]);


  const formatDate = (value) => {
    if (!value) {
      return "";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleString();
  };


  const handleDelete = async (image) => {
    if (!image?.id || deletingId) {
      return;
    }

    const confirmed = window.confirm(
      "Delete this generated image permanently?"
    );

    if (!confirmed) {
      return;
    }

    setDeletingId(image.id);
    setError("");

    try {
      await request(
        `${apiBaseUrl}/image-history/${image.id}`,
        {
          method: "DELETE",
        }
      );

      setImages((current) =>
        current.filter(
          (item) => item.id !== image.id
        )
      );

      if (selectedImage?.id === image.id) {
        setSelectedImage(null);
      }
    } catch (requestError) {
      console.error(
        "Image delete error:",
        requestError
      );

      setError(
        requestError?.message ||
          "Unable to delete the image."
      );
    } finally {
      setDeletingId("");
    }
  };


  const handleDownload = async (image) => {
    const imageUrl = toAbsoluteImageUrl(
      image?.image_url
    );

    if (!imageUrl) {
      return;
    }

    try {
      const response = await fetch(imageUrl);

      if (!response.ok) {
        throw new Error(
          "Unable to download the image."
        );
      }

      const blob = await response.blob();
      const objectUrl =
        URL.createObjectURL(blob);

      const extension =
        blob.type === "image/webp"
          ? "webp"
          : blob.type === "image/jpeg"
            ? "jpg"
            : "png";

      const link =
        document.createElement("a");

      link.href = objectUrl;
      link.download =
        `ai-image-${image?.id || Date.now()}.${extension}`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(objectUrl);
    } catch (downloadError) {
      console.error(
        "Image download error:",
        downloadError
      );

      window.open(
        imageUrl,
        "_blank",
        "noopener,noreferrer"
      );
    }
  };


  if (!isOpen) {
    return null;
  }


  return (
    <div
      className="image-history-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget
        ) {
          onClose?.();
        }
      }}
    >
      <section
        className="image-history-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Generated image history"
      >
        <header className="image-history-header">
          <div>
            <div className="image-history-eyebrow">
              RECENTS
            </div>

            <h2>
              Generated Images
            </h2>

            <p>
              Revisit, preview, download, or delete
              your AI-generated images.
            </p>
          </div>

          <div className="image-history-header-actions">
            <button
              type="button"
              className="image-history-refresh"
              onClick={loadImages}
              disabled={loading}
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>

            <button
              type="button"
              className="image-history-close"
              onClick={() => onClose?.()}
              aria-label="Close generated images"
            >
              ×
            </button>
          </div>
        </header>


        <div className="image-history-toolbar">
          <div className="image-history-search">
            <span>⌕</span>

            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search prompts, styles, models..."
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className="image-history-count">
            {filteredImages.length}
            {" "}
            {filteredImages.length === 1
              ? "image"
              : "images"}
          </div>
        </div>


        {error && (
          <div className="image-history-error">
            <span>⚠</span>
            <span>{error}</span>
          </div>
        )}


        <div className="image-history-scroll">
          {loading && images.length === 0 && (
            <div className="image-history-state">
              <div className="image-history-spinner" />
              <strong>
                Loading generated images
              </strong>
              <span>
                Fetching your saved image history...
              </span>
            </div>
          )}


          {!loading &&
            images.length === 0 &&
            !error && (
              <div className="image-history-state">
                <div className="image-history-empty-icon">
                  🖼
                </div>

                <strong>
                  No generated images yet
                </strong>

                <span>
                  Images you create will automatically
                  appear here.
                </span>
              </div>
            )}


          {!loading &&
            images.length > 0 &&
            filteredImages.length === 0 && (
              <div className="image-history-state">
                <div className="image-history-empty-icon">
                  ⌕
                </div>

                <strong>
                  No matching images
                </strong>

                <span>
                  Try another prompt, style, or model.
                </span>
              </div>
            )}


          {filteredImages.length > 0 && (
            <div className="image-history-grid">
              {filteredImages.map((image) => {
                const imageUrl =
                  toAbsoluteImageUrl(
                    image.image_url
                  );

                return (
                  <article
                    className="image-history-card"
                    key={image.id}
                  >
                    <button
                      type="button"
                      className="image-history-thumbnail"
                      onClick={() =>
                        setSelectedImage(image)
                      }
                      title="Open image"
                    >
                      <img
                        src={imageUrl}
                        alt={
                          image.prompt ||
                          "AI generated image"
                        }
                        loading="lazy"
                      />

                      <span className="image-history-open-overlay">
                        View
                      </span>
                    </button>

                    <div className="image-history-card-body">
                      <p className="image-history-prompt">
                        {image.prompt ||
                          "Generated image"}
                      </p>

                      <div className="image-history-tags">
                        {image.style && (
                          <span>
                            {image.style}
                          </span>
                        )}

                        {image.aspect_ratio && (
                          <span>
                            {image.aspect_ratio}
                          </span>
                        )}
                      </div>

                      <div className="image-history-date">
                        {formatDate(
                          image.created_at
                        )}
                      </div>

                      <div className="image-history-card-actions">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedImage(image)
                          }
                        >
                          View
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleDownload(image)
                          }
                        >
                          ↓ Download
                        </button>

                        <button
                          type="button"
                          className="danger"
                          disabled={
                            deletingId === image.id
                          }
                          onClick={() =>
                            handleDelete(image)
                          }
                        >
                          {deletingId === image.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>


        {selectedImage && (
          <div
            className="image-history-preview-backdrop"
            role="presentation"
            onMouseDown={(event) => {
              if (
                event.target === event.currentTarget
              ) {
                setSelectedImage(null);
              }
            }}
          >
            <div
              className="image-history-preview"
              role="dialog"
              aria-modal="true"
              aria-label="Generated image preview"
            >
              <div className="image-history-preview-top">
                <div>
                  <strong>
                    Generated Image
                  </strong>

                  <span>
                    {formatDate(
                      selectedImage.created_at
                    )}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedImage(null)
                  }
                  aria-label="Close preview"
                >
                  ×
                </button>
              </div>

              <div className="image-history-preview-image">
                <img
                  src={toAbsoluteImageUrl(
                    selectedImage.image_url
                  )}
                  alt={
                    selectedImage.prompt ||
                    "AI generated image"
                  }
                />
              </div>

              <div className="image-history-preview-info">
                <p>
                  {selectedImage.prompt}
                </p>

                <div className="image-history-preview-meta">
                  {selectedImage.style && (
                    <span>
                      Style: {selectedImage.style}
                    </span>
                  )}

                  {selectedImage.aspect_ratio && (
                    <span>
                      Ratio: {selectedImage.aspect_ratio}
                    </span>
                  )}

                  {selectedImage.model && (
                    <span>
                      Model: {selectedImage.model}
                    </span>
                  )}

                  {selectedImage.generation_time != null && (
                    <span>
                      {selectedImage.generation_time}s
                    </span>
                  )}
                </div>

                <div className="image-history-preview-actions">
                  <button
                    type="button"
                    className="primary"
                    onClick={() =>
                      handleDownload(selectedImage)
                    }
                  >
                    ↓ Download image
                  </button>

                  <button
                    type="button"
                    className="danger"
                    disabled={
                      deletingId === selectedImage.id
                    }
                    onClick={() =>
                      handleDelete(selectedImage)
                    }
                  >
                    {deletingId === selectedImage.id
                      ? "Deleting..."
                      : "Delete"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}


export default ImageHistory;
