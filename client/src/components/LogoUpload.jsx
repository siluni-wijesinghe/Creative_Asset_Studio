import { useRef, useState } from "react";
import LogoEditor from "./LogoEditor";
import SecondaryButton from "./SecondaryButton";
import CardShell from "./CardShell";

// Logos are usually PNG (they can be transparent), but JPG is fine too.
const ALLOWED_TYPES = ["image/png", "image/jpeg"];
const MAX_SIZE_MB = 5;

// Shows the optional "Brand" section. App owns the data;
// this component only displays it and reports what the user does.
function LogoUpload({
  logoFile,
  logoPreviewUrl,
  productPreviewUrl,
  presets,
  logoPlacement,
  onLogoSelected,
  onLogoRemoved,
  onPlacementChange,
}) {
  const inputRef = useRef(null); // points to the hidden file input
  const [error, setError] = useState("");

  function handleChange(event) {
    const newFile = event.target.files[0];
    event.target.value = ""; // lets you choose the same file again later
    if (!newFile) return;

    if (!ALLOWED_TYPES.includes(newFile.type)) {
      setError("Unsupported file. Please upload a PNG or JPG logo.");
      return;
    }
    if (newFile.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`That file is too large. The limit is ${MAX_SIZE_MB} MB.`);
      return;
    }

    setError("");
    onLogoSelected(newFile);
  }

  return (
    <CardShell step="03" label="Brand" title="Add your logo" accent="cream">
      <div className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 text-white">
        {logoPreviewUrl ? (
          <>
            <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-white/10">
              <img className="max-h-full max-w-full" src={logoPreviewUrl} alt="Logo preview" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="mb-1 break-all text-sm font-semibold text-white">{logoFile.name}</p>
              <p className="text-sm text-stone-300">Logo added</p>
            </div>
            <SecondaryButton onClick={onLogoRemoved}>Remove</SecondaryButton>
          </>
        ) : (
          <>
            <p className="flex-1 text-sm text-stone-300">
              Add your logo to place it on every asset. PNG or JPG, up to {MAX_SIZE_MB} MB.
            </p>
            <SecondaryButton onClick={() => inputRef.current.click()}>
              Upload logo
            </SecondaryButton>
          </>
        )}

        {/* Always present, so the Upload button can open it */}
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg"
          onChange={handleChange}
          hidden
        />
      </div>

      {error && (
        <p className="mt-3 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
      )}

      {/* The editor only makes sense with a logo (and the platform list loaded) */}
      {logoPreviewUrl && presets.length > 0 && (
        <LogoEditor
          productUrl={productPreviewUrl}
          logoUrl={logoPreviewUrl}
          presets={presets}
          placement={logoPlacement}
          onChange={onPlacementChange}
        />
      )}
    </CardShell>
  );
}

export default LogoUpload;