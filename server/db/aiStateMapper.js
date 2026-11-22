const EMPTY_AI = {
  productInfo: { brand: "", name: "", notes: "" },
  analysis: null,
  naming: null,
  description: null,
  altText: null,
  captions: {},
  seo: null,
};

function entryData(entry) {
  const data = {};
  if (entry.warnings !== undefined) {
    data.warnings = entry.warnings;
  }
  if (entry.maxChars !== undefined) {
    data.maxChars = entry.maxChars;
  }
  return Object.keys(data).length > 0 ? data : null;
}

export function flattenAiState(ai) {
  const state = ai ?? {};
  const items = [];
  const addItem = (type, platform, variant, entry) => {
    if (entry == null) {
      return;
    }
    items.push({
      type,
      platform,
      variant,
      text: entry.text,
      status: entry.status,
      data: entryData(entry),
    });
  };

  for (const variant of ["short", "ecommerce", "oneLine"]) {
    addItem("description", "", variant, state.description?.[variant]);
  }
  addItem("alt_text", "", "", state.altText);

  for (const [platform, entry] of Object.entries(state.captions ?? {})) {
    addItem("caption", platform, "", entry);
  }

  const seoTitle = state.seo?.seoTitle;
  if (seoTitle != null) {
    const data = { ...state.seo };
    if (seoTitle.warnings !== undefined) {
      data.warnings = seoTitle.warnings;
    }
    items.push({
      type: "seo",
      platform: "",
      variant: "",
      text: seoTitle.text,
      status: seoTitle.status,
      data,
    });
  }

  return {
    productInfo: state.productInfo ?? { ...EMPTY_AI.productInfo },
    naming: state.naming ?? null,
    analysis: state.analysis ?? null,
    items,
  };
}

function stateEntry(row) {
  const data = row.data && typeof row.data === "object" && !Array.isArray(row.data)
    ? row.data
    : {};
  const entry = {
    text: row.body,
    status: row.status,
    warnings: Array.isArray(data.warnings) ? data.warnings : [],
  };
  if (data.maxChars !== undefined) {
    entry.maxChars = data.maxChars;
  }
  return entry;
}

export function buildAiState(projectRow, analysisRow, contentRows) {
  const state = {
    ...EMPTY_AI,
    productInfo: projectRow?.product_info ?? { ...EMPTY_AI.productInfo },
    analysis: analysisRow?.analysis ?? null,
    naming: projectRow?.naming ?? null,
    captions: {},
  };

  for (const row of contentRows ?? []) {
    if (row.type === "description") {
      state.description ??= {};
      state.description[row.variant] = stateEntry(row);
    } else if (row.type === "alt_text") {
      state.altText = stateEntry(row);
    } else if (row.type === "caption") {
      state.captions[row.platform] = stateEntry(row);
    } else if (row.type === "seo") {
      const data = row.data && typeof row.data === "object" && !Array.isArray(row.data)
        ? { ...row.data }
        : {};
      delete data.warnings;
      if (data.seoTitle && typeof data.seoTitle === "object") {
        data.seoTitle = {
          ...data.seoTitle,
          text: row.body,
          status: row.status,
          warnings: Array.isArray(row.data?.warnings)
            ? row.data.warnings
            : Array.isArray(data.seoTitle.warnings)
              ? data.seoTitle.warnings
              : [],
        };
      }
      state.seo = data;
    }
  }

  return state;
}
