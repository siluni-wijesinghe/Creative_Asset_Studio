// One card for one generated asset, with a Download button.
function AssetCard({ asset }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-white/5">
      {/* aspect-square keeps the picture area a square, whatever the image shape */}
      <div className="flex aspect-square items-center justify-center bg-white/5">
        <img
          className="max-h-full max-w-full"
          src={asset.url}
          alt={`${asset.platform} version`}
        />
      </div>

      <div className="px-4 pb-4 pt-3.5">
        <p className="mb-1 font-semibold text-white">{asset.platform}</p>
        <p className="text-[13px] text-stone-400">
          {asset.width} × {asset.height} · {asset.format}
        </p>
        <p className="mt-1 break-all font-mono text-[11px] text-stone-400">{asset.fileName}</p>

        {/* A normal link. The server's header makes the browser save the file. */}
        <a
          className="mt-3.5 block rounded-[10px] border border-white/10 bg-clay py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-orange-600"
          href={asset.downloadUrl}
        >
          Download
        </a>
      </div>
    </div>
  );
}

export default AssetCard;