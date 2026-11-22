import { useState } from "react";
import AssetCard from "./AssetCard";
import SecondaryButton from "./SecondaryButton";
import { downloadAllAsZip } from "../utils/downloadZip";
import CardShell from "./CardShell";

// The results section: a title, a Download All button, a note about the
// AI text, and one card per asset.
//   contentExport = what buildContentExport() made from the approved AI text
function GeneratedAssets({ assets, zipName, contentExport }) {
  const [isZipping, setIsZipping] = useState(false); // true while the ZIP is being built
  const [zipError, setZipError] = useState("");

  async function handleDownloadAll() {
    setIsZipping(true);
    setZipError("");

    // Only approved text goes into the ZIP, as a text file
    const extraFiles = contentExport.text
      ? [{ name: "approved-content.txt", content: contentExport.text }]
      : [];

    try {
      await downloadAllAsZip(assets, zipName || "creative-assets.zip", extraFiles);
    } catch (error) {
      setZipError("Could not create the ZIP file. Please try again.");
    } finally {
      setIsZipping(false);
    }
  }

  return (
    <CardShell step="05" label="Results" title="Your assets are ready" accent="cobalt">
      <div className="mb-4 flex items-center justify-between">
        <SecondaryButton onClick={handleDownloadAll} disabled={isZipping}>
          {isZipping ? "Preparing ZIP..." : "Download All"}
        </SecondaryButton>
      </div>

      {/* A note about the AI text. Shown only if the AI wrote something. */}
      {contentExport.generatedCount > 0 && (
        <div className="mb-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-[13px] text-stone-300">
          {contentExport.approvedCount > 0 ? (
            <p>
              Download All also includes <span className="font-semibold">approved-content.txt</span>{" "}
              with {contentExport.approvedCount} approved{" "}
              {contentExport.approvedCount === 1 ? "text" : "texts"}.
            </p>
          ) : (
            <p>No AI text is approved, so the ZIP contains only the images.</p>
          )}
          {contentExport.leftOut.length > 0 && (
            <p className="mt-1 text-amber-300">
              Not approved, so left out: {contentExport.leftOut.join(", ")}.
            </p>
          )}
        </div>
      )}

      {zipError && (
        <p className="mb-3 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{zipError}</p>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {assets.map((asset) => (
          <AssetCard key={asset.id} asset={asset} />
        ))}
      </div>
    </CardShell>
  );
}

export default GeneratedAssets;