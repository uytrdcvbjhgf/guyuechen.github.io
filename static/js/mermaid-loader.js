(() => {
  // Colors live in custom-mermaid.css, so switching themes needs no SVG rebuild.
  mermaid.initialize({
    startOnLoad: false,
    theme: "neutral",
    fontFamily: "Segoe UI, PingFang SC, Hiragino Sans GB, Microsoft YaHei, sans-serif",
  });

  async function renderDiagrams() {
    document.querySelectorAll("pre > code.language-mermaid").forEach(code => {
      const diagram = document.createElement("div");
      diagram.className = "mermaid";
      diagram.textContent = code.textContent;
      code.parentElement.replaceWith(diagram);
    });

    const nodes = document.querySelectorAll(".mermaid:not([data-processed])");
    if (!nodes.length) return;

    try {
      await mermaid.run({ nodes });
    } catch (error) {
      console.warn("[Mermaid] render error:", error);
    }
  }

  renderDiagrams();
  window.InstantClick?.on("change", renderDiagrams);
})();
