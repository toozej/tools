const tabList = document.querySelector("[role='tablist']");
const tabs = Array.from(tabList.querySelectorAll("[role='tab']"));
const sourceLink = document.getElementById("tool-source");
const panelFor = tab => document.getElementById(tab.getAttribute("aria-controls"));
let activeFrame;

function selectTab(selectedTab) {
  for (const tab of tabs) {
    const selected = tab === selectedTab;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    panelFor(tab).hidden = !selected;
  }

  activeFrame = panelFor(selectedTab).querySelector("iframe");
  if (activeFrame && !activeFrame.hasAttribute("src")) {
    activeFrame.src = activeFrame.dataset.src;
  }
  sourceLink.href = `https://github.com/simonw/tools/blob/main/${selectedTab.dataset.source}.html`;
}

function activateTab(tab) {
  selectTab(tab);
  history.replaceState(null, "", `#${tab.id}`);
}

function selectTabFromHash() {
  const selectedTab = tabs.find(tab => `#${tab.id}` === location.hash);
  selectTab(selectedTab ?? tabs[0]);
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener("click", () => activateTab(tab));
  tab.addEventListener("keydown", event => {
    let nextTab;
    switch (event.key) {
      case "ArrowLeft":
        nextTab = tabs.at(index - 1);
        break;
      case "ArrowRight":
        nextTab = tabs[(index + 1) % tabs.length];
        break;
      case "Home":
        nextTab = tabs[0];
        break;
      case "End":
        nextTab = tabs.at(-1);
        break;
      default:
        return;
    }

    event.preventDefault();
    activateTab(nextTab);
    nextTab.focus();
  });
}

window.addEventListener("hashchange", selectTabFromHash);
selectTabFromHash();

// Forward a paste from the tab bar to the active tool.
document.addEventListener("paste", event => {
  const toolDocument = activeFrame?.contentDocument;
  if (toolDocument?.readyState !== "complete" || !event.clipboardData) return;

  const paste = new ClipboardEvent("paste", {
    clipboardData: event.clipboardData,
    cancelable: true,
  });
  if (!toolDocument.dispatchEvent(paste)) event.preventDefault();
});

// EXIF viewer adapted from https://github.com/simonw/tools/blob/main/exif.html (Apache-2.0).
const fileInput = document.getElementById("file-input");
const status = document.getElementById("exif-status");
const coordinates = document.getElementById("coordinates");
const exifData = document.getElementById("exif-data");
const exifTags = document.getElementById("exif-tags");
const latitude = document.getElementById("latitude");
const longitude = document.getElementById("longitude");
let exifReader;

function loadExifReader() {
  exifReader ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/exif-js/2.3.0/exif.min.js";
    script.integrity = "sha384-lY3kvVQ+V0PVBIZXIDRHqS5puww73PS/mczZnLbmzkb4ji2AvKdckl8lSzhur8aj";
    script.crossOrigin = "anonymous";
    script.addEventListener("load", () => resolve(window.EXIF), { once: true });
    script.addEventListener("error", () => {
      exifReader = undefined;
      script.remove();
      reject(new Error("The EXIF reader did not load."));
    }, { once: true });
    document.head.append(script);
  });
  return exifReader;
}

fileInput.addEventListener("change", async () => {
  const file = fileInput.files[0];
  coordinates.hidden = true;
  exifData.hidden = true;
  exifTags.textContent = "";
  status.textContent = file ? "Reading EXIF metadata…" : "";
  if (!file) return;

  try {
    const [reader, buffer] = await Promise.all([loadExifReader(), file.arrayBuffer()]);
    if (fileInput.files[0] !== file) return;

    const tags = reader.readFromBinaryFile(buffer) || {};
    status.textContent = "";
    if (tags.GPSLatitude && tags.GPSLongitude) {
      latitude.textContent = decimalDegrees(tags.GPSLatitude, tags.GPSLatitudeRef).toFixed(6);
      longitude.textContent = decimalDegrees(tags.GPSLongitude, tags.GPSLongitudeRef).toFixed(6);
      coordinates.hidden = false;
    } else {
      status.textContent = "The image has no GPS coordinates.";
    }

    exifTags.textContent = JSON.stringify(tags, null, 2);
    exifData.hidden = false;
  } catch {
    if (fileInput.files[0] === file) {
      fileInput.value = "";
      status.textContent = window.EXIF
        ? "The EXIF reader could not read this image."
        : "The EXIF reader did not load. Select the image again to retry.";
    }
  }
});

// EXIF stores each coordinate as degrees, minutes, and seconds.
function decimalDegrees([degrees, minutes, seconds], hemisphere) {
  const value = degrees + minutes / 60 + seconds / 3600;
  return hemisphere === "S" || hemisphere === "W" ? -value : value;
}
