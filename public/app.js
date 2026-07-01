const form = document.getElementById("qr-form");
const resultEl = document.getElementById("result");
const formErrorEl = document.getElementById("form-error");
const generateBtn = document.getElementById("generate-btn");
const includeDebtorCheckbox = document.getElementById("include-debtor");
const debtorFieldset = document.getElementById("debtor-fieldset");
const debtorFieldsEl = document.getElementById("debtor-fields");

let currentResultUrl = null;

// ---------- path helpers ----------

function setByPath(target, path, value) {
  const parts = path.split(".");
  let node = target;
  for (let i = 0; i < parts.length - 1; i++) {
    node[parts[i]] ??= {};
    node = node[parts[i]];
  }
  node[parts[parts.length - 1]] = value;
}

function getByPath(source, path) {
  return path.split(".").reduce((node, key) => (node == null ? undefined : node[key]), source);
}

// ---------- validation ----------

const IBAN_PATTERN = /^(CH|LI)\d{2}\s?\d{4}\s?\d{4}\s?\d{4}\s?\d{1,4}\s?\d{0,2}$/i;
const COUNTRY_PATTERN = /^[A-Za-z]{2}$/;

function validateField(input) {
  if (!includeDebtorCheckbox.checked && input.name.startsWith("debtor.")) return null;

  const value = input.value.trim();

  if (input.required && value === "") {
    return "This field is required.";
  }
  if (value === "") return null;

  if (input.dataset.validate === "iban" && !IBAN_PATTERN.test(value)) {
    return "Must be a valid CH or LI IBAN, e.g. CH44 3199 9123 0008 8901 2.";
  }
  if (input.dataset.validate === "country" && !COUNTRY_PATTERN.test(value)) {
    return "Must be a 2-letter country code, e.g. CH.";
  }
  if (input.maxLength > 0 && value.length > input.maxLength) {
    return `Must be at most ${input.maxLength} characters.`;
  }
  if (input.type === "number") {
    const num = Number(value);
    if (input.min !== "" && num < Number(input.min)) {
      return `Must be at least ${input.min}.`;
    }
    if (input.max !== "" && num > Number(input.max)) {
      return `Must be at most ${input.max}.`;
    }
  }
  return null;
}

function setFieldError(input, message) {
  const errorEl = document.getElementById(`error-${input.name}`);
  if (!errorEl) return;
  if (message) {
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", errorEl.id);
    errorEl.textContent = message;
  } else {
    input.removeAttribute("aria-invalid");
    errorEl.textContent = "";
  }
}

function validateForm() {
  let firstInvalid = null;
  let valid = true;

  for (const input of form.elements) {
    if (!input.name || input.type === "checkbox" || input.type === "radio" || input.tagName === "SELECT") continue;
    const error = validateField(input);
    setFieldError(input, error);
    if (error) {
      valid = false;
      firstInvalid ??= input;
    }
  }

  return { valid, firstInvalid };
}

for (const input of form.elements) {
  if (input.name && input.tagName === "INPUT" && input.type !== "checkbox" && input.type !== "radio") {
    input.addEventListener("blur", () => setFieldError(input, validateField(input)));
  }
}

// ---------- debtor toggle ----------

function syncDebtorState() {
  const active = includeDebtorCheckbox.checked;
  debtorFieldsEl.style.display = active ? "" : "none";
  debtorFieldset.classList.toggle("is-collapsed", !active);
  for (const input of debtorFieldsEl.querySelectorAll("[data-debtor-required]")) {
    input.required = active;
  }
  if (!active) {
    for (const input of debtorFieldsEl.querySelectorAll("input")) {
      setFieldError(input, null);
    }
  }
}

includeDebtorCheckbox.addEventListener("change", syncDebtorState);

// ---------- progressive disclosure by format ----------

function syncFormatFields() {
  const format = form.querySelector('input[name="format"]:checked')?.value;
  for (const el of form.querySelectorAll("[data-format-only]")) {
    el.hidden = el.dataset.formatOnly !== format;
  }
}

for (const radio of form.querySelectorAll('input[name="format"]')) {
  radio.addEventListener("change", syncFormatFields);
}

// ---------- prefill ----------

function fillForm(example) {
  const merged = { ...example.data, options: example.options };
  for (const input of form.elements) {
    if (!input.name || input.name === "format") continue;
    const value = getByPath(merged, input.name);
    if (value === undefined) continue;
    if (input.type === "checkbox") {
      input.checked = Boolean(value);
    } else {
      input.value = value;
    }
  }
}

function renderCurlExamples(example) {
  const fullBody = { ...example.data, options: example.options };
  setHighlighted(document.getElementById("example-json"), JSON.stringify(fullBody, null, 2), "json");

  for (const format of ["pdf", "svg", "png"]) {
    const cmd = `curl -X POST "https://swiss-qr-bill.fr34k.ch/api/qr-bill?format=${format}" \\
  -H "Content-Type: application/json" \\
  -d '${JSON.stringify(fullBody)}' \\
  -o qr-bill.${format}`;
    for (const el of document.querySelectorAll(`[data-curl-format="${format}"]`)) {
      setHighlighted(el, cmd, "bash");
    }
  }
}

// ---------- tiny syntax highlighting (no dependency) ----------

function escapeHtml(str) {
  return str.replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch]);
}

function highlightJson(json) {
  const escaped = escapeHtml(json);
  return escaped.replace(
    /("(\\.|[^"\\])*"(\s*:)?|\b(true|false|null)\b|-?\d+(\.\d+)?)/g,
    (match) => {
      if (/^"/.test(match)) {
        return /:$/.test(match)
          ? `<span class="tok-key">${match.slice(0, -1)}</span>:`
          : `<span class="tok-string">${match}</span>`;
      }
      if (/true|false|null/.test(match)) return `<span class="tok-bool">${match}</span>`;
      return `<span class="tok-number">${match}</span>`;
    }
  );
}

function highlightBash(bash) {
  const escaped = escapeHtml(bash);
  return escaped.replace(
    /(^curl\b)|((?<=\s)-{1,2}[A-Za-z-]+)|("(\\.|[^"\\])*")/gm,
    (match, cmd, flag, string) => {
      if (cmd) return `<span class="tok-cmd">${cmd}</span>`;
      if (flag) return `<span class="tok-flag">${flag}</span>`;
      return `<span class="tok-string">${string}</span>`;
    }
  );
}

function setHighlighted(el, text, lang) {
  el.innerHTML = lang === "json" ? highlightJson(text) : highlightBash(text);
}

// ---------- copy buttons ----------

for (const button of document.querySelectorAll(".copy-btn")) {
  button.addEventListener("click", async () => {
    const target = document.getElementById(button.dataset.copyTarget);
    if (!target) return;
    try {
      await navigator.clipboard.writeText(target.textContent);
      const original = button.textContent;
      button.textContent = "Copied!";
      button.classList.add("copied");
      setTimeout(() => {
        button.textContent = original;
        button.classList.remove("copied");
      }, 1500);
    } catch {
      button.textContent = "Press Ctrl+C";
    }
  });
}

// ---------- submit ----------

function setLoading(loading) {
  generateBtn.disabled = loading;
  generateBtn.classList.toggle("is-loading", loading);
  generateBtn.querySelector(".btn-label").textContent = loading ? "Generating…" : "Generate";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  formErrorEl.textContent = "";

  const { valid, firstInvalid } = validateForm();
  if (!valid) {
    formErrorEl.textContent = "Please fix the highlighted fields below.";
    firstInvalid?.focus();
    return;
  }

  const body = {};
  for (const input of form.elements) {
    if (!input.name || input.name === "format") continue;
    if (input.closest("[data-format-only]")?.hidden) continue;

    if (input.type === "checkbox") {
      setByPath(body, input.name, input.checked);
      continue;
    }
    if (input.value === "") continue;

    const value = input.type === "number" ? Number(input.value) : input.value;
    setByPath(body, input.name, value);
  }

  if (!includeDebtorCheckbox.checked) delete body.debtor;

  const format = form.querySelector('input[name="format"]:checked').value;

  setLoading(true);
  try {
    const response = await fetch(`/api/qr-bill?format=${encodeURIComponent(format)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: response.statusText }));
      formErrorEl.textContent = error.error;
      return;
    }

    const blob = await response.blob();
    if (currentResultUrl) URL.revokeObjectURL(currentResultUrl);
    currentResultUrl = URL.createObjectURL(blob);
    renderResult(format, currentResultUrl, blob.size);
  } catch (err) {
    formErrorEl.textContent = `Request failed: ${err.message}`;
  } finally {
    setLoading(false);
  }
});

function renderResult(format, url, byteSize) {
  const sizeKb = (byteSize / 1024).toFixed(1);
  const filename = `qr-bill.${format}`;

  const preview =
    format === "pdf"
      ? `<embed src="${url}" type="application/pdf" width="100%" height="500" aria-label="Generated Swiss QR bill PDF preview" />`
      : `<img src="${url}" alt="Generated Swiss QR bill (${format.toUpperCase()})" />`;

  resultEl.innerHTML = `
    <div class="result-card" tabindex="-1">
      <div class="result-header">
        <h3>Your QR bill is ready</h3>
        <a class="download-link" href="${url}" download="${filename}">Download ${format.toUpperCase()} (${sizeKb} KB)</a>
      </div>
      ${preview}
    </div>
  `;
  resultEl.querySelector(".result-card").focus();
}

// ---------- init ----------

syncDebtorState();
syncFormatFields();

fetch("/api/example")
  .then((res) => res.json())
  .then((example) => {
    fillForm(example);
    renderCurlExamples(example);
  });
