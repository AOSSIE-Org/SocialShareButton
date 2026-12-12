/**
 * SocialShareButton QR Code Extension
 * Dynamically loads Kazuhiko Arase's qrcode-generator from CDN
 */

(function () {
  var QR_CDN_URL = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js";

  // Shared bootstrap error helper for the QR extension.
  // Keeps all console output in one place for easy logger swapping.
  function _qrWarn(message) {
    /* eslint-disable no-console */
    if (typeof console !== "undefined" && typeof console.warn === "function") {
      console.warn("[SocialShareButton QR] " + message);
    }
    /* eslint-enable no-console */
  }

  function isValidQRUrl(url) {
    if (typeof url !== "string") return false;
    var trimmed = url.trim();
    if (!trimmed) return false;
    try {
      var parsed = new URL(trimmed);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch (_err) {
      return false;
    }
  }

  function emitQRError(instance, message) {
    _qrWarn(message);
    if (!instance || instance.isDestroyed) return;
    if (typeof instance._emit === "function") {
      instance._emit("social_share_error", "error", {
        platform: "qrcode",
        errorMessage: message,
      });
    }
  }

  // Cached Promise and active load state for the qrcode-generator CDN script.
  // Guarantees concurrent callers share one <script> tag while failed loads reset cleanly.
  var _generatorPromise = null;
  var _isLoadingGenerator = false;

  // Returns a Promise that resolves once window.qrcode is a callable function.
  // Resolves immediately if self-hosted. Concurrent calls share the active Promise.
  function getQRCodeGenerator() {
    if (_isLoadingGenerator && _generatorPromise) {
      return _generatorPromise;
    }

    if (typeof window !== "undefined" && typeof window.qrcode === "function") {
      if (!_generatorPromise) {
        _generatorPromise = Promise.resolve();
      }
      return _generatorPromise;
    }

    // Clear stale resolved promise if window.qrcode is no longer available
    _generatorPromise = null;

    if (typeof document === "undefined") {
      return Promise.reject(new Error("Document is unavailable for QR CDN loading"));
    }

    var head = document.head || document.documentElement;
    if (!head) {
      return Promise.reject(new Error("Document head is unavailable for QR CDN loading"));
    }

    _isLoadingGenerator = true;
    _generatorPromise = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = QR_CDN_URL;

      function detachHandlers() {
        script.onload = null;
        script.onerror = null;
      }

      function removeScript() {
        detachHandlers();
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
      }

      script.onload = function () {
        _isLoadingGenerator = false;
        if (typeof window !== "undefined" && typeof window.qrcode === "function") {
          detachHandlers();
          resolve();
        } else {
          removeScript();
          _generatorPromise = null;
          _qrWarn("qrcode-generator script loaded from CDN, but window.qrcode is not a function.");
          reject(new Error("qrcode-generator loaded without defining window.qrcode"));
        }
      };

      script.onerror = function () {
        _isLoadingGenerator = false;
        removeScript();
        _generatorPromise = null;
        _qrWarn(
          "Failed to load qrcode-generator from CDN (https://cdn.jsdelivr.net). " +
            "Check your network connection or Content Security Policy. " +
            "To self-host, load qrcode.min.js before social-share-button-qr.js."
        );
        reject(new Error("qrcode-generator CDN load failed"));
      };

      try {
        head.appendChild(script);
      } catch (err) {
        _isLoadingGenerator = false;
        removeScript();
        _generatorPromise = null;
        reject(err);
      }
    });

    return _generatorPromise;
  }

  function applyQRPatch() {
    if (typeof window === "undefined" || !window.SocialShareButton) {
      _qrWarn("SocialShareButton core must be loaded before the QR extension.");
      return;
    }

    // Guard against double-patching
    if (window.SocialShareButton._qrPatched) return;
    window.SocialShareButton._qrPatched = true;
    window.SocialShareButton._getQRCodeGenerator = getQRCodeGenerator;

    var proto = window.SocialShareButton.prototype;
    var originalShare = proto.share;
    var originalCloseModal = proto.closeModal;
    var originalUpdateOptions = proto.updateOptions;
    var originalDestroy = proto.destroy;

    proto._resetQRButtonState = function () {
      if (!this.modal) return;
      var qrBtn = this.modal.querySelector('[data-platform="qrcode"]');
      if (qrBtn) {
        qrBtn.disabled = false;
        qrBtn.removeAttribute("aria-busy");
      }
    };

    proto._cleanupQRPanel = function () {
      if (this._qrDownloadBtn && this._qrDownloadHandler) {
        this._qrDownloadBtn.removeEventListener("click", this._qrDownloadHandler);
        if (Array.isArray(this.listeners)) {
          var handlerRef = this._qrDownloadHandler;
          this.listeners = this.listeners.filter(function (l) {
            return l.handler !== handlerRef;
          });
        }
      }
      this._qrDownloadBtn = null;
      this._qrDownloadHandler = null;

      if (this._qrPanel && this._qrPanel.parentNode) {
        this._qrPanel.parentNode.removeChild(this._qrPanel);
      }
      if (this.modal) {
        var leftoverPanels = this.modal.querySelectorAll(".social-share-qr-panel");
        for (var i = 0; i < leftoverPanels.length; i++) {
          if (leftoverPanels[i].parentNode) {
            leftoverPanels[i].parentNode.removeChild(leftoverPanels[i]);
          }
        }
      }
      this._qrPanel = null;
      this._qrRenderedUrl = null;
    };

    proto.share = function (platform) {
      if (this.isDestroyed) return;

      if (platform === "qrcode") {
        var self = this;
        this._qrRenderRequestId = (this._qrRenderRequestId || 0) + 1;
        var requestToken = this._qrRenderRequestId;

        this._emit("social_share_click", "share", { platform: platform });

        // Show a pending/disabled state on the QR button while the library loads
        var qrBtn = this.modal ? this.modal.querySelector('[data-platform="qrcode"]') : null;
        if (qrBtn) {
          qrBtn.disabled = true;
          qrBtn.setAttribute("aria-busy", "true");
        }

        getQRCodeGenerator()
          .then(function () {
            // Abort if destroyed, modal closed, or superseded by a newer click
            if (self.isDestroyed || self._qrRenderRequestId !== requestToken || !self.modal) {
              return;
            }

            var rendered = self.renderQRPanel();
            // Only emit success and invoke callback after rendering succeeds for the rendered URL
            if (
              rendered === true &&
              !self.isDestroyed &&
              self._qrRenderRequestId === requestToken
            ) {
              self._emit("social_share_success", "share", { platform: platform });
              if (typeof self.options.onShare === "function") {
                self.options.onShare(platform, self._qrRenderedUrl);
              }
            }
          })
          .catch(function (err) {
            if (self.isDestroyed || self._qrRenderRequestId !== requestToken || !self.modal) {
              return;
            }
            // Ensure no stale QR panel remains visible when CDN loading fails
            self._cleanupQRPanel();
            var message = err && err.message ? err.message : "Failed to load QR code generator";
            emitQRError(self, message);
          })
          .then(function () {
            // Restore button only if instance is alive and this is still the active request
            if (!self.isDestroyed && self._qrRenderRequestId === requestToken && qrBtn) {
              qrBtn.disabled = false;
              qrBtn.removeAttribute("aria-busy");
            }
          });

        return;
      }

      // Delegate all other platforms to the original handler
      return originalShare.call(this, platform);
    };

    proto.renderQRPanel = function () {
      if (this.isDestroyed || !this.modal) return false;

      var rawUrl = this.options && typeof this.options.url === "string" ? this.options.url : "";
      var existingPanel = this.modal.querySelector(".social-share-qr-panel");

      // Avoid recreating the panel unnecessarily when nothing relevant changed
      if (existingPanel && this._qrPanel === existingPanel && this._qrRenderedUrl === rawUrl) {
        if (typeof this._applyLabels === "function") {
          this._applyLabels();
        }
        return true;
      }

      // Remove any existing/stale QR panel and listener before generating the new QR code
      this._cleanupQRPanel();

      if (!isValidQRUrl(rawUrl)) {
        emitQRError(this, "Invalid or empty URL for QR code generation");
        return false;
      }

      if (typeof window === "undefined" || typeof window.qrcode !== "function") {
        emitQRError(this, "qrcode-generator is not available. The QR panel cannot be rendered.");
        return false;
      }

      var size;
      var canvas;
      try {
        // --- Generate QR data ---
        var typeNumber = 0; // 0 = auto-detect
        var errorCorrectionLevel = "M";
        var qr = window.qrcode(typeNumber, errorCorrectionLevel);
        if (
          !qr ||
          typeof qr.addData !== "function" ||
          typeof qr.make !== "function" ||
          typeof qr.getModuleCount !== "function" ||
          typeof qr.isDark !== "function"
        ) {
          throw new Error("Invalid QR code generator object");
        }

        qr.addData(rawUrl.trim());
        qr.make();

        var moduleCount = qr.getModuleCount();
        if (typeof moduleCount !== "number" || !isFinite(moduleCount) || moduleCount <= 0) {
          throw new Error("Invalid QR module count");
        }

        var cellSize = Math.max(3, Math.floor(180 / moduleCount));
        var margin = 4;
        size = moduleCount * cellSize + margin * 2 * cellSize;

        canvas = document.createElement("canvas");
        canvas.className = "social-share-qr-canvas";
        canvas.width = size;
        canvas.height = size;

        var ctx = typeof canvas.getContext === "function" ? canvas.getContext("2d") : null;
        if (!ctx) {
          throw new Error("Canvas 2D context is unavailable");
        }

        // White background
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, size, size);

        // Dark modules
        ctx.fillStyle = "#000000";
        for (var row = 0; row < moduleCount; row++) {
          for (var col = 0; col < moduleCount; col++) {
            if (qr.isDark(row, col)) {
              ctx.fillRect(
                (col + margin) * cellSize,
                (row + margin) * cellSize,
                cellSize,
                cellSize
              );
            }
          }
        }
      } catch (err) {
        var message = err && err.message ? err.message : "Failed to render QR code";
        emitQRError(this, message);
        return false;
      }

      // --- Build DOM (only after QR data + canvas rendering succeed) ---
      var qrPanel = document.createElement("div");
      qrPanel.className = "social-share-qr-panel";

      var title = document.createElement("h4");
      var titleText = (this.options.labels && this.options.labels.qrScanTitle) || "Scan QR Code";
      title.textContent = titleText;

      var downloadBtn = document.createElement("button");
      downloadBtn.type = "button";
      downloadBtn.className = "social-share-qr-download";
      var downloadText = (this.options.labels && this.options.labels.qrDownload) || "Download QR";
      downloadBtn.textContent = downloadText;

      var self = this;
      var downloadHandler = function () {
        if (self.isDestroyed) return;
        var dataUrl = canvas.toDataURL("image/png");
        var a = document.createElement("a");
        a.href = dataUrl;
        a.download = "share-qrcode.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      };

      // Register only via the library's central listener list so destroy() cleans it up without duplicates
      this.addEventListener(downloadBtn, "click", downloadHandler);

      this._qrDownloadHandler = downloadHandler;
      this._qrDownloadBtn = downloadBtn;
      this._qrPanel = qrPanel;
      this._qrRenderedUrl = rawUrl;

      qrPanel.appendChild(title);
      qrPanel.appendChild(canvas);
      qrPanel.appendChild(downloadBtn);

      // Insert right after the platforms row
      var platformsContainer = this.modal.querySelector(".social-share-platforms");
      if (platformsContainer && platformsContainer.parentNode) {
        platformsContainer.parentNode.insertBefore(qrPanel, platformsContainer.nextSibling);
      } else {
        var content = this.modal.querySelector(".social-share-modal-content");
        if (content) content.appendChild(qrPanel);
      }

      return true;
    };

    proto.updateOptions = function (options, isInternalRefresh) {
      if (this.isDestroyed) return;
      var result = originalUpdateOptions.call(this, options, isInternalRefresh);

      if (!this.isDestroyed && this.modal) {
        var openPanel = this._qrPanel || this.modal.querySelector(".social-share-qr-panel");
        if (openPanel && this.options.url !== this._qrRenderedUrl) {
          this.renderQRPanel();
        }
      }

      return result;
    };

    proto.closeModal = function () {
      // Invalidate any pending QR renders
      this._qrRenderRequestId = (this._qrRenderRequestId || 0) + 1;
      this._resetQRButtonState();
      this._cleanupQRPanel();
      return originalCloseModal.call(this);
    };

    proto.destroy = function () {
      // Invalidate any pending async QR renders and prevent post-destroy callbacks
      this._qrRenderRequestId = (this._qrRenderRequestId || 0) + 1;
      this._cleanupQRPanel();
      return originalDestroy.call(this);
    };
  } // end applyQRPatch

  // Patch prototype immediately — CDN load is deferred to first QR click.
  // Guard against SSR environments (Next.js, Nuxt, etc.) where window/document
  // are undefined at import time.
  if (typeof window !== "undefined" && typeof document !== "undefined") {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", applyQRPatch);
    } else {
      applyQRPatch();
    }
  }
})();
