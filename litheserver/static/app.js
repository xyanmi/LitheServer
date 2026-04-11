(function () {
    const root = document.querySelector('[data-page="directory"]');
    if (!root) {
        return;
    }

    const currentPath = root.dataset.pathFragment || "";
    const workbench = document.getElementById("workbench");
    const fileInput = document.getElementById("fileInput");
    const uploadArea = document.getElementById("uploadArea");
    const uploadForm = document.getElementById("uploadForm");
    const selectBtn = document.getElementById("selectBtn");
    const uploadBtn = document.getElementById("uploadBtn");
    const clearUploadBtn = document.getElementById("clearUploadBtn");
    const fileCount = document.getElementById("fileCount");
    const fileListPreview = document.getElementById("fileListPreview");
    const selectedFilesList = document.getElementById("selectedFilesList");
    const searchInput = document.getElementById("searchInput");
    const clearSearchBtn = document.getElementById("clearSearch");
    const sortSelect = document.getElementById("sortSelect");
    const hiddenToggle = document.getElementById("hiddenToggle");
    const newFolderBtn = document.getElementById("newFolderBtn");
    const directorySummary = document.getElementById("directorySummary");
    const previewPane = document.getElementById("previewPane");
    const previewTitle = document.getElementById("previewTitle");
    const previewMeta = document.getElementById("previewMeta");
    const previewBody = document.getElementById("previewBody");
    const previewDownload = document.getElementById("previewDownload");
    const closePreviewBtn = document.getElementById("closePreviewBtn");
    const hiddenToggleStorageKey = "litheserver.showHidden";
    const sortStorageKey = "litheserver.sortMode";

    let draggedFileName = null;

    function buildUrl(path, params) {
        const url = new URL(path, window.location.origin);
        Object.entries(params).forEach(([key, value]) => {
            url.searchParams.set(key, value);
        });
        return url.toString();
    }

    function formatFileSize(bytes) {
        if (bytes === 0) {
            return "0 B";
        }

        const base = 1024;
        const units = ["B", "KB", "MB", "GB", "TB"];
        const index = Math.min(
            Math.floor(Math.log(bytes) / Math.log(base)),
            units.length - 1
        );

        return `${(bytes / (base ** index)).toFixed(index === 0 ? 0 : 2)} ${units[index]}`;
    }

    function resetUploadForm() {
        fileInput.value = "";
        fileListPreview.hidden = true;
        selectedFilesList.innerHTML = "";
        fileCount.textContent = "No files selected";
        uploadBtn.disabled = true;
        uploadArea.classList.remove("has-files");
    }

    function updateSelectedFiles() {
        const { files } = fileInput;
        if (!files || files.length === 0) {
            resetUploadForm();
            return;
        }

        selectedFilesList.innerHTML = "";
        Array.from(files).forEach((file) => {
            const item = document.createElement("li");
            const name = document.createElement("span");
            const size = document.createElement("span");

            name.className = "file-name";
            size.className = "file-size";
            name.textContent = file.name;
            size.textContent = formatFileSize(file.size);

            item.append(name, size);
            selectedFilesList.appendChild(item);
        });

        fileListPreview.hidden = false;
        fileCount.textContent = `${files.length} file${files.length > 1 ? "s" : ""} ready`;
        uploadBtn.disabled = false;
        uploadArea.classList.add("has-files");
    }

    function refreshPage() {
        window.location.reload();
    }

    function requestJson(url, failureLabel) {
        return fetch(url)
            .then((response) => response.json())
            .then((data) => {
                if (!data.success) {
                    throw new Error(data.message || failureLabel);
                }
                return data;
            });
    }

    function createFolder(folderName) {
        requestJson(
            buildUrl("/api/mkdir", { dir: folderName, path: currentPath }),
            "Unable to create folder."
        )
            .then(refreshPage)
            .catch((error) => {
                window.alert(`Could not create folder: ${error.message}`);
            });
    }

    function renameItem(itemName) {
        const nextName = window.prompt(`Rename "${itemName}" to:`, itemName);
        if (!nextName || !nextName.trim() || nextName.trim() === itemName) {
            return;
        }

        requestJson(
            buildUrl("/api/rename", {
                file: itemName,
                new_name: nextName.trim(),
                path: currentPath
            }),
            "Unable to rename item."
        )
            .then(refreshPage)
            .catch((error) => {
                window.alert(`Could not rename item: ${error.message}`);
            });
    }

    function deleteItem(itemName, kind) {
        const descriptor = kind === "directory"
            ? `Delete the folder "${itemName}"? Empty folders only.`
            : `Delete "${itemName}"?`;

        if (!window.confirm(descriptor)) {
            return;
        }

        requestJson(
            buildUrl("/api/delete", { file: itemName, path: currentPath }),
            "Unable to delete item."
        )
            .then(refreshPage)
            .catch((error) => {
                window.alert(`Could not delete item: ${error.message}`);
            });
    }

    function moveFile(fileName, targetDir) {
        requestJson(
            buildUrl("/api/move", {
                file: fileName,
                target_dir: targetDir,
                path: currentPath
            }),
            "Unable to move file."
        )
            .then(refreshPage)
            .catch((error) => {
                window.alert(`Could not move file: ${error.message}`);
            });
    }

    function markActiveEntry(trigger) {
        document.querySelectorAll(".entry.is-active").forEach((entry) => {
            entry.classList.remove("is-active");
        });

        const entry = trigger.closest(".entry");
        if (entry) {
            entry.classList.add("is-active");
        }
    }

    function showPreviewPane() {
        previewPane.hidden = false;
        workbench.classList.add("has-preview");
        document.body.classList.add("preview-open");
    }

    function clearPreviewBody() {
        previewBody.replaceChildren();
    }

    function showPreviewMessage(message) {
        clearPreviewBody();
        const note = document.createElement("div");
        note.className = "preview-message";
        note.textContent = message;
        previewBody.appendChild(note);
    }

    function renderFileInfo(data) {
        clearPreviewBody();

        const card = document.createElement("div");
        card.className = "preview-file-card";

        const heading = document.createElement("h3");
        heading.textContent = data.name || "File";

        const meta = document.createElement("dl");
        meta.className = "preview-file-meta";

        const rows = [
            ["Type", data.mime_type || "application/octet-stream"],
            ["Size", data.size || "Unknown"],
        ];

        rows.forEach(([label, value]) => {
            const dt = document.createElement("dt");
            const dd = document.createElement("dd");
            dt.textContent = label;
            dd.textContent = value;
            meta.append(dt, dd);
        });

        const note = document.createElement("p");
        note.className = "preview-file-note";
        note.textContent = data.message || "Rich preview is not available for this file type.";

        card.append(heading, meta, note);
        previewBody.appendChild(card);
    }

    function setPreviewLoading(name) {
        showPreviewPane();
        previewTitle.textContent = name || "Loading preview";
        previewMeta.textContent = "Preparing preview...";
        previewDownload.hidden = true;
        showPreviewMessage("Loading preview...");
    }

    function renderPreview(data) {
        clearPreviewBody();
        previewTitle.textContent = data.name || "Preview";
        const metaParts = [data.type || "file", data.size || "unknown size"];
        if (data.language && data.type === "text") {
            metaParts.push(data.language);
        }
        previewMeta.textContent = metaParts.join(" · ");

        if (data.download_url) {
            previewDownload.href = data.download_url;
            previewDownload.hidden = false;
        } else {
            previewDownload.hidden = true;
        }

        if (!data.success) {
            showPreviewMessage(data.message || "Preview is not available for this file.");
            return;
        }

        if (data.type === "image") {
            const image = document.createElement("img");
            image.className = "preview-image";
            image.alt = data.name || "Image preview";
            image.src = data.url;
            previewBody.appendChild(image);
            return;
        }

        if (data.type === "pdf") {
            const frame = document.createElement("iframe");
            frame.className = "preview-frame";
            frame.title = data.name || "PDF preview";
            frame.src = data.url;
            previewBody.appendChild(frame);
            return;
        }

        if (data.type === "text") {
            const pre = document.createElement("pre");
            const code = document.createElement("code");
            code.className = `preview-code language-${data.language || "plaintext"}`;
            code.textContent = data.truncated
                ? `${data.content}\n\n--- Preview truncated at 512 KB. Download the file to view the rest. ---`
                : data.content;
            pre.className = "preview-code-shell";
            pre.appendChild(code);
            previewBody.appendChild(pre);
            if (window.hljs && typeof window.hljs.highlightElement === "function") {
                window.hljs.highlightElement(code);
            }
            return;
        }

        renderFileInfo(data);
    }

    function openPreview(trigger) {
        const previewUrl = trigger.dataset.previewUrl;
        const name = trigger.dataset.itemName || trigger.textContent.trim();
        if (!previewUrl) {
            return;
        }

        markActiveEntry(trigger);
        setPreviewLoading(name);

        fetch(previewUrl)
            .then((response) => response.json())
            .then(renderPreview)
            .catch((error) => {
                previewTitle.textContent = name || "Preview failed";
                previewMeta.textContent = "Could not load preview";
                showPreviewMessage(error.message || "Preview failed.");
            });
    }

    function closePreview() {
        previewPane.hidden = true;
        workbench.classList.remove("has-preview");
        document.body.classList.remove("preview-open");
        previewDownload.hidden = true;
        document.querySelectorAll(".entry.is-active").forEach((entry) => {
            entry.classList.remove("is-active");
        });
    }

    function sortEntries() {
        const entryList = document.getElementById("entryList");
        const sortMode = sortSelect.value;
        const entries = Array.from(entryList.querySelectorAll(".entry"));
        const parentEntries = entries.filter((entry) => entry.dataset.entryType === "parent");
        const sortableEntries = entries.filter((entry) => entry.dataset.entryType !== "parent");

        const direction = sortMode.endsWith("desc") ? -1 : 1;

        sortableEntries.sort((left, right) => {
            const leftType = left.dataset.entryType === "directory" ? 0 : 1;
            const rightType = right.dataset.entryType === "directory" ? 0 : 1;
            if (leftType !== rightType) {
                return leftType - rightType;
            }

            const leftName = left.dataset.itemName.toLowerCase();
            const rightName = right.dataset.itemName.toLowerCase();
            return leftName.localeCompare(rightName) * direction;
        });

        [...parentEntries, ...sortableEntries].forEach((entry) => {
            entryList.appendChild(entry);
        });
    }

    function filterEntries() {
        const query = searchInput.value.trim().toLowerCase();
        const showHidden = hiddenToggle.checked;
        const entries = document.querySelectorAll(".entry");
        let visibleEntries = 0;
        let visibleDirectories = 0;
        let visibleFiles = 0;

        entries.forEach((entry) => {
            const entryType = entry.dataset.entryType;
            const isHidden = entry.dataset.hiddenItem === "true";
            if (entryType === "parent" && query === "") {
                entry.hidden = false;
                return;
            }

            if (entryType === "parent" && query !== "") {
                entry.hidden = true;
                return;
            }

            const name = entry.dataset.itemName.toLowerCase();
            const matchesSearch = query === "" || name.includes(query);
            const matchesHiddenRule = showHidden || !isHidden;
            const isVisible = matchesSearch && matchesHiddenRule;
            entry.hidden = !isVisible;
            
            if (isVisible) {
                visibleEntries += 1;
                if (entryType === "directory") {
                    visibleDirectories += 1;
                } else if (entryType === "file") {
                    visibleFiles += 1;
                }
            }
        });

        clearSearchBtn.hidden = query === "";
        directorySummary.textContent = `${visibleEntries} items · ${visibleDirectories} folders · ${visibleFiles} files`;
    }

    selectBtn.addEventListener("click", () => fileInput.click());
    clearUploadBtn.addEventListener("click", resetUploadForm);
    fileInput.addEventListener("change", updateSelectedFiles);
    closePreviewBtn.addEventListener("click", closePreview);

    uploadArea.addEventListener("click", () => fileInput.click());
    uploadArea.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            fileInput.click();
        }
    });

    uploadArea.addEventListener("dragover", (event) => {
        if (draggedFileName) {
            return;
        }
        event.preventDefault();
        uploadArea.classList.add("drag-over");
    });

    uploadArea.addEventListener("dragleave", () => {
        uploadArea.classList.remove("drag-over");
    });

    uploadArea.addEventListener("drop", (event) => {
        if (draggedFileName) {
            return;
        }
        event.preventDefault();
        uploadArea.classList.remove("drag-over");

        if (event.dataTransfer && event.dataTransfer.files) {
            fileInput.files = event.dataTransfer.files;
            updateSelectedFiles();
        }
    });

    uploadForm.addEventListener("submit", (event) => {
        if (!fileInput.files || fileInput.files.length === 0) {
            event.preventDefault();
            window.alert("Select at least one file before uploading.");
            return;
        }

        uploadBtn.disabled = true;
        uploadBtn.textContent = "Uploading...";
    });

    searchInput.addEventListener("input", filterEntries);
    sortSelect.addEventListener("change", () => {
        try {
            window.localStorage.setItem(sortStorageKey, sortSelect.value);
        } catch (error) {
            // Ignore storage failures and keep sorting functional.
        }
        sortEntries();
        filterEntries();
    });
    hiddenToggle.addEventListener("change", () => {
        try {
            window.localStorage.setItem(hiddenToggleStorageKey, hiddenToggle.checked ? "1" : "0");
        } catch (error) {
            // Ignore storage failures and keep the toggle functional.
        }
        filterEntries();
    });
    clearSearchBtn.addEventListener("click", () => {
        searchInput.value = "";
        filterEntries();
        searchInput.focus();
    });

    newFolderBtn.addEventListener("click", () => {
        const folderName = window.prompt("Create a folder named:");
        if (!folderName || !folderName.trim()) {
            return;
        }
        createFolder(folderName.trim());
    });

    document.addEventListener("click", (event) => {
        const action = event.target.closest("[data-action]");
        if (!action) {
            return;
        }

        if (action.dataset.action === "preview") {
            event.preventDefault();
            openPreview(action);
            return;
        }

        event.preventDefault();
        const itemName = action.dataset.itemName;
        const itemKind = action.dataset.itemKind;

        if (action.dataset.action === "rename") {
            renameItem(itemName);
            return;
        }

        if (action.dataset.action === "delete") {
            deleteItem(itemName, itemKind);
        }
    });

    document.querySelectorAll(".entry[data-file-name]").forEach((entry) => {
        entry.addEventListener("dragstart", (event) => {
            draggedFileName = entry.dataset.fileName;
            entry.classList.add("dragging");
            if (event.dataTransfer) {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", draggedFileName);
            }
        });

        entry.addEventListener("dragend", () => {
            draggedFileName = null;
            entry.classList.remove("dragging");
            document.querySelectorAll(".entry.drag-over").forEach((dropTarget) => {
                dropTarget.classList.remove("drag-over");
            });
        });
    });

    document.querySelectorAll(".entry[data-droppable='true']").forEach((entry) => {
        entry.addEventListener("dragover", (event) => {
            if (!draggedFileName) {
                return;
            }
            event.preventDefault();
            entry.classList.add("drag-over");
        });

        entry.addEventListener("dragleave", () => {
            entry.classList.remove("drag-over");
        });

        entry.addEventListener("drop", (event) => {
            if (!draggedFileName) {
                return;
            }
            event.preventDefault();
            entry.classList.remove("drag-over");

            const targetDir = entry.dataset.dirPath;
            const targetLabel = targetDir === ".." ? "the parent folder" : `"${targetDir}"`;
            if (!window.confirm(`Move "${draggedFileName}" into ${targetLabel}?`)) {
                return;
            }

            moveFile(draggedFileName, targetDir);
        });
    });

    resetUploadForm();
    try {
        hiddenToggle.checked = window.localStorage.getItem(hiddenToggleStorageKey) === "1";
    } catch (error) {
        hiddenToggle.checked = false;
    }
    try {
        const storedSortMode = window.localStorage.getItem(sortStorageKey);
        if (storedSortMode) {
            sortSelect.value = storedSortMode;
        }
    } catch (error) {
        sortSelect.value = "folders-name-asc";
    }
    sortEntries();
    filterEntries();
})();
