(function () {
  if (window.__talimWebmcpRegistered) return;

  function contextWithRegisterTool() {
    if (navigator.modelContext && typeof navigator.modelContext.registerTool === "function") {
      return navigator.modelContext;
    }
    if (document.modelContext && typeof document.modelContext.registerTool === "function") {
      return document.modelContext;
    }
    return null;
  }

  var modelContext = contextWithRegisterTool();
  if (!modelContext) return;

  window.__talimWebmcpRegistered = true;

  var emptySchema = { type: "object", properties: {} };
  var tools = [
    {
      name: "get_product",
      description: "Return the public Talim product summary from trytalim.com.",
      inputSchema: emptySchema,
      annotations: { readOnlyHint: true },
      execute: function () {
        return {
          name: "Talim",
          url: "https://trytalim.com/",
          summary: "Talim turns a PDF or text file into a question bank. You answer out loud, in your own words.",
          prototype: "https://trytalim.com/app.html",
          maker: "Noaman Khalil",
          makerUrl: "https://noamankhalil.com",
          source: "https://github.com/NoamanKhalil/Talim",
          pricing: "Pricing has not been published on this site."
        };
      }
    },
    {
      name: "list_pages",
      description: "List the public pages on trytalim.com.",
      inputSchema: emptySchema,
      annotations: { readOnlyHint: true },
      execute: function () {
        return [
          { name: "Home", url: "https://trytalim.com/", markdown: "https://trytalim.com/index.md" },
          { name: "Prototype", url: "https://trytalim.com/app.html", markdown: "https://trytalim.com/app.md" },
          { name: "About", url: "https://trytalim.com/about/", markdown: "https://trytalim.com/about/index.md" },
          { name: "Contact", url: "https://trytalim.com/contact/", markdown: "https://trytalim.com/contact/index.md" },
          { name: "Privacy", url: "https://trytalim.com/privacy/", markdown: "https://trytalim.com/privacy/index.md" },
          { name: "Terms", url: "https://trytalim.com/terms/", markdown: "https://trytalim.com/terms/index.md" }
        ];
      }
    },
    {
      name: "get_prototype",
      description: "Return facts about the in-browser Talim question-bank prototype.",
      inputSchema: emptySchema,
      annotations: { readOnlyHint: true },
      execute: function () {
        return {
          url: "https://trytalim.com/app.html",
          version: "0.4.0",
          runsLocally: true,
          acceptedFiles: ["PDF", "TXT"],
          questionCount: { min: 3, max: 15, default: 8 },
          models: {
            embeddings: "Xenova/all-MiniLM-L6-v2",
            questionWriting: "onnx-community/Qwen2.5-0.5B-Instruct",
            speechRecognition: "Xenova/whisper-tiny.en"
          },
          notes: [
            "The file, embeddings, and question generation stay in the browser tab.",
            "Scanned or image-only PDF pages are not supported yet.",
            "Password-protected PDFs are rejected."
          ]
        };
      }
    },
    {
      name: "get_contact",
      description: "Return the public contact links already printed on trytalim.com.",
      inputSchema: emptySchema,
      annotations: { readOnlyHint: true },
      execute: function () {
        return {
          contactPage: "https://trytalim.com/contact/",
          maker: "Noaman Khalil",
          makerSite: "https://noamankhalil.com",
          makerEmail: "hi@noamankhalil.com",
          github: "https://github.com/NoamanKhalil",
          repository: "https://github.com/NoamanKhalil/Talim"
        };
      }
    }
  ];

  tools.forEach(function (tool) {
    try {
      var result = navigator.modelContext && typeof navigator.modelContext.registerTool === "function"
        ? navigator.modelContext.registerTool(tool)
        : modelContext.registerTool(tool);
      if (result && typeof result.catch === "function") result.catch(function () {});
    } catch (e) {}
  });
})();
