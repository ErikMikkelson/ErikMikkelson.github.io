"use strict";
(() => {
  // src/color-scheme/errors.ts
  var ColorSchemeError = class extends Error {
    errorType;
    data;
    constructor(message, data, options) {
      super(message, options);
      this.errorType = this.constructor.name;
      this.data = data;
    }
  };
  var MissingElementError = class extends ColorSchemeError {
    constructor(selector) {
      super(`The page has no ${selector}`, { selector });
    }
  };
  var WriteStorageError = class extends ColorSchemeError {
    constructor(key, options) {
      super(`Cannot store ${key}`, { key }, options);
    }
  };

  // src/color-scheme/schemas.ts
  var STORAGE_KEY = "color-scheme";
  var SYSTEM_CONTENT = "light dark";
  var DARK_QUERY = "(prefers-color-scheme: dark)";
  var META_SELECTOR = 'meta[name="color-scheme"]';
  var TOGGLE_SELECTOR = "#color-scheme-toggle";
  var SCHEMES = ["light", "dark"];
  var isScheme = (value) => SCHEMES.includes(value);
  var OPPOSITE = { light: "dark", dark: "light" };
  var TOGGLE_LABEL = {
    light: "Switch to dark theme",
    dark: "Switch to light theme"
  };

  // src/color-scheme/color-scheme.ts
  var ColorScheme = class {
    dependencies;
    constructor(dependencies) {
      this.dependencies = dependencies;
    }
    apply() {
      this.meta().content = this.storedScheme() ?? SYSTEM_CONTENT;
    }
    connect() {
      const toggle = this.toggleButton();
      toggle.hidden = false;
      toggle.addEventListener("click", () => this.toggle());
      this.dependencies.matchMedia(DARK_QUERY).addEventListener("change", () => this.label());
      this.dependencies.addEventListener("storage", () => {
        this.apply();
        this.label();
      });
      this.label();
    }
    toggle() {
      this.remember(OPPOSITE[this.renderedScheme()]);
      this.apply();
      this.label();
    }
    remember(scheme) {
      if (scheme === this.systemScheme()) {
        this.dependencies.removeItem(STORAGE_KEY);
        return;
      }
      this.store(scheme);
    }
    label() {
      const scheme = this.renderedScheme();
      const toggle = this.toggleButton();
      toggle.setAttribute("aria-label", TOGGLE_LABEL[scheme]);
      toggle.title = TOGGLE_LABEL[scheme];
      toggle.dataset.scheme = scheme;
    }
    renderedScheme() {
      return this.storedScheme() ?? this.systemScheme();
    }
    systemScheme() {
      return this.dependencies.matchMedia(DARK_QUERY).matches ? "dark" : "light";
    }
    storedScheme() {
      const stored = this.dependencies.getItem(STORAGE_KEY);
      if (stored === null || !isScheme(stored)) {
        return void 0;
      }
      return stored;
    }
    store(scheme) {
      try {
        this.dependencies.setItem(STORAGE_KEY, scheme);
      } catch (error) {
        throw new WriteStorageError(STORAGE_KEY, { cause: error });
      }
    }
    meta() {
      const meta = this.dependencies.querySelector(META_SELECTOR);
      if (!(meta instanceof HTMLMetaElement)) {
        throw new MissingElementError(META_SELECTOR);
      }
      return meta;
    }
    toggleButton() {
      const toggle = this.dependencies.querySelector(TOGGLE_SELECTOR);
      if (!(toggle instanceof HTMLButtonElement)) {
        throw new MissingElementError(TOGGLE_SELECTOR);
      }
      return toggle;
    }
  };
  var defaultColorSchemeDependencies = {
    getItem: (key) => localStorage.getItem(key),
    setItem: (key, value) => localStorage.setItem(key, value),
    removeItem: (key) => localStorage.removeItem(key),
    matchMedia: (query) => window.matchMedia(query),
    querySelector: (selector) => document.querySelector(selector),
    addEventListener: (type, listener) => window.addEventListener(type, listener)
  };
  var colorSchemeInstance = new ColorScheme(defaultColorSchemeDependencies);

  // src/color-scheme/page.ts
  colorSchemeInstance.apply();
  document.addEventListener("DOMContentLoaded", () => colorSchemeInstance.connect());
})();
