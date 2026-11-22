import { useEffect, useState } from "react";
import SecondaryButton from "../SecondaryButton";
import { previewNames } from "../../utils/aiApi";

// These ids match the asset types the server accepts
const ASSET_TYPES = [
  { id: "product", label: "Product" },
  { id: "lifestyle", label: "Lifestyle" },
  { id: "detail", label: "Detail" },
  { id: "branded", label: "Branded (with logo)" },
];

const inputClass =
  "w-full rounded-[10px] border border-white/10 bg-white/5 px-3 py-2 text-sm text-white outline-none transition-colors placeholder:text-stone-400 focus:border-clay";

// Shows the final file names. The names are built on the server by plain code
// (no AI). The brand comes only from what you typed in "Product info".
// "naming" = { product, assetType, version } and is owned by App.
function NamingSection({ brand, naming, onNamingChange, platforms }) {
  const [names, setNames] = useState([]);
  const [error, setError] = useState("");
  const { product, assetType, version } = naming;

  // Changes some of the naming choices and tells the parent
  function update(changes) {
    onNamingChange({ ...naming, ...changes });
  }

  // Asks the server for the names whenever something changes.
  // The short delay (300 ms) avoids a request on every single keystroke.
  useEffect(() => {
    let cancelled = false; // ignore answers that arrive after we've moved on

    const timer = setTimeout(async () => {
      try {
        const result = await previewNames({
          brand,
          product,
          assetType,
          version,
          // Only the platforms you selected (all of them if none are selected yet)
          platforms: platforms.length > 0 ? platforms : undefined,
        });
        if (!cancelled) {
          setNames(result);
          setError("");
        }
      } catch (err) {
        if (!cancelled) setError(err.message);
      }
    }, 300);

    // This cleanup runs before the next effect: it cancels the waiting request
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [brand, product, assetType, version, platforms]);

  return (
    <div className="mt-6 rounded-2xl border border-white/10 bg-white/5 p-4 text-stone-300">
      <h3 className="mb-1 text-sm font-semibold text-white">File naming</h3>
      <p className="mb-3 text-[13px] text-stone-300">
        Pattern: brand-product-platform-asset type-version. The names are built by the app, not by
        the AI.
      </p>

      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className="mb-1 block text-[13px] text-stone-300">Product name for the files</span>
          <input
            className={inputClass}
            value={product}
            maxLength={100}
            placeholder="e.g. Blue coffee mug"
            onChange={(e) => update({ product: e.target.value })}
          />
        </label>

        <label className="block">
          <span className="mb-1 block text-[13px] text-stone-300">Asset type</span>
          <select
            className={inputClass}
            value={assetType}
            onChange={(e) => update({ assetType: e.target.value })}
          >
            {ASSET_TYPES.map((type) => (
              <option key={type.id} value={type.id}>
                {type.label}
              </option>
            ))}
          </select>
        </label>

        <div>
          <span className="mb-1 block text-[13px] text-stone-300">Version</span>
          <div className="flex items-center gap-2">
            <SecondaryButton
              className="px-3 py-2"
              onClick={() => update({ version: Math.max(version - 1, 1) })}
              disabled={version <= 1}
            >
              −
            </SecondaryButton>
            <span className="min-w-10 text-center text-sm font-semibold text-white">v{version}</span>
            <SecondaryButton
              className="px-3 py-2"
              onClick={() => update({ version: Math.min(version + 1, 99) })}
              disabled={version >= 99}
            >
              +
            </SecondaryButton>
          </div>
        </div>
      </div>

      <p className="mb-3 text-[13px] text-stone-300">
        Brand:{" "}
        {brand ? (
          <span className="font-semibold text-white">{brand}</span>
        ) : (
          "none (it is left out of the names). Type one in Product info above."
        )}
      </p>

      {error && (
        <p className="mb-3 rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>
      )}

      {names.length > 0 && (
        <ul className="space-y-1.5 rounded-xl border border-white/10 bg-white/5 p-3">
          {names.map((item) => (
            <li key={item.id} className="flex flex-wrap items-baseline justify-between gap-x-3">
              <span className="text-[13px] text-stone-400">{item.platform}</span>
              <span className="break-all font-mono text-xs text-white">{item.filename}</span>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-2 text-xs text-stone-400">
        These names are used when you click Generate Assets, for the platforms you select.
      </p>
    </div>
  );
}

export default NamingSection;