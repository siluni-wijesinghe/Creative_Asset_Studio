import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import UploadZone from "./components/UploadZone";
import LogoUpload from "./components/LogoUpload";
import PlatformSelector from "./components/PlatformSelector";
import GeneratedAssets from "./components/GeneratedAssets";
import AiAssistant from "./components/ai/AiAssistant";
import { DEFAULT_LOGO_PLACEMENT } from "./utils/logoPlacement";
import { EMPTY_AI } from "./utils/aiState";
import { buildContentExport } from "./utils/buildContentFile";
import Hero from "./components/Hero";
import HeroMockups from "./components/HeroMockups";
import ProjectsPanel from "./components/ProjectsPanel";
import useProjectAutosave from "./hooks/useProjectAutosave";
import { fetchProject, fetchSourceImageFile } from "./utils/projectApi";
import { clearLastProjectId, getLastProjectId, setLastProjectId } from "./utils/lastProject";

const API_URL = "http://localhost:5000";

function App() {
  const [serverStatus, setServerStatus] = useState("Checking server...");
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [presets, setPresets] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [presetsError, setPresetsError] = useState("");

  const [logoFile, setLogoFile] = useState(null);
  const [logoPreviewUrl, setLogoPreviewUrl] = useState("");
  const [logoPlacement, setLogoPlacement] = useState(DEFAULT_LOGO_PLACEMENT);

  // New in Phase 6: everything the AI assistant produced (see utils/aiState.js)
  const [ai, setAi] = useState(EMPTY_AI);

  const [assets, setAssets] = useState([]);
  const [zipName, setZipName] = useState(""); // the ZIP's file name, from the server
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState("");
  const [resetCount, setResetCount] = useState(0);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isProjectsOpen, setIsProjectsOpen] = useState(false);
  const restoreStartedRef = useRef(false);
  const restoreRequestRef = useRef(0);
  const skipAssetClearRef = useRef(null);
  const {projectId, saveStatus, restoreProject } = useProjectAutosave({ file, ai, resetCount });

  const openProject = useCallback(async (id, fromPageLoad = false) => {
    const requestId = ++restoreRequestRef.current;
    setIsRestoring(true);

    try {
      const data = await fetchProject(id);
      if (requestId !== restoreRequestRef.current) return false;
      if (!data || !data.sourceImage) {
        if (fromPageLoad) {
          clearLastProjectId();
          return false;
        }
        throw new Error(data ? "Could not load project photo." : "Could not load project.");
      }
      if (!data.project?.id) {
        throw new Error("Could not load project.");
      }

      const restoredFile = await fetchSourceImageFile(
        id,
        data.sourceImage.original_name,
      );
      if (requestId !== restoreRequestRef.current) return false;

      const restoredAi = {
        ...EMPTY_AI,
        ...(data.state || {}),
        productInfo: {
          ...EMPTY_AI.productInfo,
          ...(data.state?.productInfo || {}),
        },
      };
      const restoredPreviewUrl = URL.createObjectURL(restoredFile);
      skipAssetClearRef.current = {
        naming: restoredAi.naming,
        brand: restoredAi.productInfo.brand,
      };

      restoreProject(data.project, restoredFile);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
      setLastProjectId(id);
      setFile(restoredFile);
      setPreviewUrl(restoredPreviewUrl);
      setLogoFile(null);
      setLogoPreviewUrl("");
      setLogoPlacement(DEFAULT_LOGO_PLACEMENT);
      setSelectedIds([]);
      setAi(restoredAi);
      setAssets([]);
      setZipName("");
      setGenerateError("");
      return true;
    } finally {
      if (requestId === restoreRequestRef.current) {
        setIsRestoring(false);
      }
    }
  }, [logoPreviewUrl, previewUrl, restoreProject]);

  useEffect(() => {
    fetch(`${API_URL}/api/health`)
      .then((res) => res.json())
      .then((data) => setServerStatus(data.message))
      .catch(() => setServerStatus("Server not reachable"));

    fetch(`${API_URL}/api/presets`)
      .then((res) => res.json())
      .then((data) => setPresets(data))
      .catch(() => setPresetsError("Could not load platform options. Is the server running?"));
  }, []);

  useEffect(() => {
    if (restoreStartedRef.current) return;
    restoreStartedRef.current = true;
    const projectId = getLastProjectId();
    if (!projectId) return;

    openProject(projectId, true).catch(() => {
      // Keep the remembered id so a transient server or network failure can be retried.
    });
  }, [openProject]);

  // If the brand or the naming choices change, results made with the old
  // names are out of date, so clear them.
  useEffect(() => {
    if (
      skipAssetClearRef.current?.naming === ai.naming &&
      skipAssetClearRef.current?.brand === ai.productInfo.brand
    ) {
      skipAssetClearRef.current = null;
      return;
    }
    skipAssetClearRef.current = null;
    setAssets([]);
  }, [ai.naming, ai.productInfo.brand]);

  function handleFileSelected(newFile) {
    restoreRequestRef.current += 1;
    setIsRestoring(false);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(newFile);
    setPreviewUrl(URL.createObjectURL(newFile));
    setAssets([]);
    setGenerateError("");
    // A new photo means a new product: clear the AI results, but keep the brand
    setAi((current) => ({
      ...EMPTY_AI,
      productInfo: { ...EMPTY_AI.productInfo, brand: current.productInfo.brand },
    }));
  }

  function handleLogoSelected(newLogo) {
    if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
    setLogoFile(newLogo);
    setLogoPreviewUrl(URL.createObjectURL(newLogo));
    setAssets([]); // old results were made without this logo
  }

  function handleLogoRemoved() {
    if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
    setLogoFile(null);
    setLogoPreviewUrl("");
    setLogoPlacement(DEFAULT_LOGO_PLACEMENT);
    setAssets([]);
  }

  // Called while the logo is dragged or resized
  function handlePlacementChange(newPlacement) {
    setLogoPlacement(newPlacement);
    setAssets([]); // old results used the old placement
  }

  function handleToggle(id) {
    setSelectedIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  function handleStartOver() {
    restoreRequestRef.current += 1;
    setIsRestoring(false);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (logoPreviewUrl) URL.revokeObjectURL(logoPreviewUrl);
    setFile(null);
    setPreviewUrl("");
    setLogoFile(null);
    setLogoPreviewUrl("");
    setLogoPlacement(DEFAULT_LOGO_PLACEMENT);
    setSelectedIds([]);
    setAi(EMPTY_AI);
    setAssets([]);
    setZipName("");
    setGenerateError("");
    setResetCount((count) => count + 1);
  }

  function handleCurrentProjectDeleted() {
    handleStartOver();
    clearLastProjectId();
  }

  async function handleOpenProject(id) {
    const opened = await openProject(id);
    if (opened) {
      document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
    }
    return opened;
  }

  async function handleGenerate() {
    setIsGenerating(true);
    setGenerateError("");
    setAssets([]);

    const formData = new FormData();
    formData.append("image", file);
    formData.append("platforms", JSON.stringify(selectedIds));
    if (logoFile) {
      formData.append("logo", logoFile);
      formData.append("logoPlacement", JSON.stringify(logoPlacement));
    }

    // The naming choices. Without the AI assistant they are mostly empty,
    // and the server falls back to the uploaded file's name.
    const naming = {
      brand: ai.productInfo.brand,
      product: ai.naming?.product ?? "",
      assetType: ai.naming?.assetType ?? (logoFile ? "branded" : "product"),
      version: ai.naming?.version ?? 1,
    };
    formData.append("naming", JSON.stringify(naming));

    try {
      const response = await fetch(`${API_URL}/api/assets/generate`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      setZipName(data.zipName || "");
      setAssets(
        data.assets.map((asset) => ({
          ...asset,
          url: API_URL + asset.url,
          downloadUrl: API_URL + asset.downloadUrl,
        }))
      );
    } catch (error) {
      setGenerateError(
        error.message === "Failed to fetch"
          ? "Could not reach the server. Is it running?"
          : error.message
      );
    } finally {
      setIsGenerating(false);
    }
  }

  const canGenerate = file && selectedIds.length > 0 && !isGenerating;
    // The approved AI text for the ZIP. It is rebuilt whenever an approval changes,
  // so Download All always uses the current approvals.
  const contentExport = useMemo(
    () => buildContentExport(ai, assets.map((asset) => ({ id: asset.id, name: asset.platform }))),
    [ai, assets]
  );

    return (
        <div className="grain relative overflow-hidden bg-ink pb-10">
      <Hero onOpenProjects={() => setIsProjectsOpen(true)} />
      <ProjectsPanel
        open={isProjectsOpen}
        onClose={() => setIsProjectsOpen(false)}
        currentProjectId={projectId}
        saveStatus={saveStatus}
        onOpenProject={handleOpenProject}
        onNewProject={handleStartOver}
        onCurrentDeleted={handleCurrentProjectDeleted}
      />

      <div className="mx-auto -mt-6 w-full max-w-[1200px] px-4 pb-12 sm:-mt-12 sm:px-8">
        <div className="mx-auto w-full sm:w-[95%]">
          <HeroMockups />
        </div>
      </div>
      
      <main
        id="studio"
        className="relative z-10 mx-auto -mt-8 max-w-[700px] scroll-mt-4 px-4 pb-16 sm:px-0"
      >
      {isRestoring && (
        <p aria-live="polite" className="mb-2 text-right font-mono text-[11px] uppercase text-stone-400">
          Restoring your last project...
        </p>
      )}
      {file && saveStatus !== "idle" && (
        <p
          aria-live="polite"
          className={`mb-2 text-right font-mono text-[11px] uppercase ${
            saveStatus === "error" ? "text-red-300" : "text-stone-400"
          }`}
        >
          {saveStatus === "saving"
            ? "Saving..."
            : saveStatus === "saved"
              ? "Saved"
              : "Couldn't save. Retrying"}
        </p>
      )}
      <UploadZone
        key={resetCount}
        file={file}
        previewUrl={previewUrl}
        onFileSelected={handleFileSelected}
      />

      {file && <AiAssistant file={file} ai={ai} setAi={setAi} platforms={selectedIds} />}

      {file && (
        <LogoUpload
          logoFile={logoFile}
          logoPreviewUrl={logoPreviewUrl}
          productPreviewUrl={previewUrl}
          presets={presets}
          logoPlacement={logoPlacement}
          onLogoSelected={handleLogoSelected}
          onLogoRemoved={handleLogoRemoved}
          onPlacementChange={handlePlacementChange}
        />
      )}

      {file && presets.length > 0 && (
        <PlatformSelector presets={presets} selectedIds={selectedIds} onToggle={handleToggle} />
      )}

      {presetsError && (
        <p className="mt-3 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{presetsError}</p>
      )}

      {file && (
        <div className="mt-8">
          <button
            className="w-full cursor-pointer rounded-xl bg-clay text-base font-semibold text-white transition-colors hover:enabled:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-35"
            onClick={handleGenerate}
            disabled={!canGenerate}
          >
            {isGenerating ? "Generating..." : "Generate Assets"}
          </button>
          {selectedIds.length === 0 && (
            <p className="mt-2.5 text-center text-[13px] text-stone-300">
              Select at least one platform to continue.
            </p>
          )}
        </div>
      )}

      {generateError && (
        <p className="mt-3 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{generateError}</p>
      )}

      {assets.length > 0 && (
        <GeneratedAssets assets={assets} zipName={zipName} contentExport={contentExport} />
      )}

      {file && (
        <button
          className="mx-auto mt-10 block cursor-pointer rounded-lg px-4 py-2 text-sm text-stone-300 transition-colors hover:enabled:bg-white/10 hover:enabled:text-white disabled:cursor-not-allowed disabled:opacity-40"
          onClick={handleStartOver}
          disabled={isGenerating}
        >
          Start Over
        </button>
      )}

      <p className="mt-12 text-center text-xs text-stone-400">{serverStatus}</p>
      </main>
    </div>
  );
}

export default App;