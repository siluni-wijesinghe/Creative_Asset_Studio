import { useState } from "react";
import AssetCard from "./AssetCard";
import SecondaryButton from "./SecondaryButton";
import { downloadAllAsZip } from "../utils/downloadZip";
import Section from "./Section";

// The results section: a title, a Download All button, a note about the
// AI text, and one card per asset.
//   contentExport = what buildContentExport() made from the approved AI text
function GeneratedAssets({ assets, zipName, contentExport }) {
  const [isZipping, setIsZipping] = useState(false); // true while the ZIP is being built
  const [zipError, setZipError] = useState("");

  async function handleDownloadAll() {
    setIsZipping(true);
    setZipError("");

    const extraFiles = [];
    if (contentExport.text !== null) {
      extraFiles.push({ name: "approved-content.md", content: contentExport.text });
    }
    if (contentExport.json !== null) {
      extraFiles.push({ name: "content.json", content: contentExport.json });
    }

    try {
      await downloadAllAsZip(assets, zipName || "creative-assets.zip", extraFiles);
    } catch {
      setZipError("Could not create the ZIP file. Please try again.");
    } finally {
      setIsZipping(false);
    }
  }

  return (
    <Section title="Your assets are ready">
      <div className="mb-4">
        <div
          aria-live="polite"
          className="mb-3 text-sm text-stone-400"
        >
          <p>
            {contentExport.approvedCount > 0
              ? `Download All will include ${contentExport.approvedCount} approved ${
                  contentExport.approvedCount === 1 ? "text" : "texts"
                }.`
              : "No approved texts yet. The ZIP will contain images only."}
          </p>
          {contentExport.leftOut.length > 0 && (
            <p>
              Not included (not approved): {contentExport.leftOut.join(", ")}.
            </p>
          )}
        </div>
        <div className="flex items-center justify-between">
          <SecondaryButton onClick={handleDownloadAll} disabled={isZipping}>
            {isZipping ? "Preparing ZIP..." : "Download All"}
          </SecondaryButton>
        </div>
      </div>

      {zipError && (
        <p className="mb-3 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{zipError}</p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {assets.map((asset) => (
          <AssetCard key={asset.id} asset={asset} />
        ))}
      </div>
    </Section>
  );
}

export default GeneratedAssets;