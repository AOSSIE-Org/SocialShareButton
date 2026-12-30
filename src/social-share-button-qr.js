/**
 * SocialShareButton QR Code Extension
 * Dynamically loads Kazuhiko Arase's qrcode-generator from CDN
 */

(function () {
  // Shared bootstrap error helper for the QR extension.
  // Keeps all console output in one place for easy logger swapping.
  function _qrWarn(message) {
    /* eslint-disable no-console */
    if (typeof console !== "undefined" && typeof console.warn === "function") {
      console.warn("[SocialShareButton QR] " + message);
    }
    /* eslint-enable no-console */
  }

  // Cached in-flight Promise for the qrcode-generator CDN load.
  // Guarantees only one <script> tag is injected at a time.
  var _generatorPromise = null;

  // Returns a Promise that resolves once window.qrcode is available as a function.
  // Resolves immediately if self-hosted. Concurrent calls share the same in-flight Promise.
  function getQRCodeGenerator() {
    if (typeof window.qrcode === "function") {
      _generatorPromise = null;
      return Promise.resolve();
    }

    if (_generatorPromise) return _generatorPromise;

    _generatorPromise = new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js";

      var handleLoadFailure = function (reason, warningMessage) {
        // Reset and remove failed tag so subsequent retries can load cleanly
        _generatorPromise = null;
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
        _qrWarn(warningMessage);
        reject(new Error(reason));
      };

      script.onload = function () {
        if (typeof window.qrcode !== "function") {
          handleLoadFailure(
            "qrcode-generator script loaded without defining window.qrcode",
            "qrcode-generator script loaded from CDN, but window.qrcode is unavailable."
          );
          return;
        }
        _generatorPromise = null;
        resolve();
      };

      script.onerror = function () {
        handleLoadFailure(
          "qrcode-generator CDN load failed",
          "Failed to load qrcode-generator from CDN (https://cdn.jsdelivr.net). " +
            "Check your network connection or Content Security Policy. " +
            "To self-host, load qrcode.min.js before social-share-button-qr.js."
        );
      };

      document.head.appendChild(script);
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

    var originalShare = window.SocialShareButton.prototype.share;
    var originalCloseModal = window.SocialShareButton.prototype.closeModal;
    var originalUpdateOptions = window.SocialShareButton.prototype.updateOptions;
    var originalDestroy = window.SocialShareButton.prototype.destroy;

    window.SocialShareButton.prototype._removeQRPanel = function () {
      if (this._qrDownloadBtn && this._qrDownloadHandler) {
        this._qrDownloadBtn.removeEventListener("click", this._qrDownloadHandler);
        if (Array.isArray(this.listeners)) {
          this.listeners = this.listeners.filter(function (l) {
            return l.handler !== this._qrDownloadHandler;
          }, this);
        }
      }
      this._qrDownloadBtn = null;
      this._qrDownloadHandler = null;

      if (this.modal) {
        var qrPanel = this.modal.querySelector(".social-share-qr-panel");
        if (qrPanel) {
          qrPanel.remove();
        }
      }

      this._qrRenderedUrl = null;
    };

    window.SocialShareButton.prototype._syncQRPanelLabels = function (qrPanel) {
      if (!qrPanel) return;
      var titleEl = qrPanel.querySelector("h4");
      if (titleEl) {
        titleEl.textContent =
          (this.options.labels && this.options.labels.qrScanTitle) || "Scan QR Code";
      }
      var downloadEl = qrPanel.querySelector(".social-share-qr-download");
      if (downloadEl) {
        downloadEl.textContent =
          (this.options.labels && this.options.labels.qrDownload) || "Download QR";
      }
    };

    window.SocialShareButton.prototype.share = function (platform) {
      if (platform === "qrcode") {
        if (this.isDestroyed || !this.modal) return;

        var self = this;
        this._qrRenderRequestId = (this._qrRenderRequestId || 0) + 1;
        var requestToken = this._qrRenderRequestId;

        this._emit("social_share_click", "share", { platform: platform });

        // _emit runs onAnalytics synchronously; abort if a listener destroyed or closed the modal
        if (this.isDestroyed || this._qrRenderRequestId !== requestToken || !this.modal) {
          return;
        }

        // Show a pending/disabled state on the QR button while the library loads
        var qrBtn = this.modal.querySelector('[data-platform="qrcode"]');
        if (qrBtn) {
          qrBtn.disabled = true;
          qrBtn.setAttribute("aria-busy", "true");
        }

        getQRCodeGenerator()
          .then(
            function () {
              // Abort if the instance was destroyed, modal closed, or a newer click started
              if (self.isDestroyed || self._qrRenderRequestId !== requestToken || !self.modal) {
                return;
              }

              var rendered = self.renderQRPanel();
              if (rendered === true) {
                self._emit("social_share_success", "share", { platform: platform });
                if (typeof self.options.onShare === "function") {
                  try {
                    self.options.onShare(platform, self.options.url);
                  } catch (callbackErr) {
                    _qrWarn(
                      "onShare callback threw an error: " +
                        ((callbackErr && callbackErr.message) || String(callbackErr))
                    );
                  }
                }
              } else {
                self._emit("social_share_error", "error", {
                  platform: platform,
                  errorMessage: "Failed to render QR code",
                });
              }
            },
            function (err) {
              if (self.isDestroyed || self._qrRenderRequestId !== requestToken || !self.modal) {
                return;
              }
              self._emit("social_share_error", "error", {
                platform: platform,
                errorMessage: (err && err.message) || "Failed to load qrcode-generator",
              });
            }
          )
          .then(function () {
            // Restore button only if this instance is still alive and this is the active request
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

    window.SocialShareButton.prototype.renderQRPanel = function () {
      if (this.isDestroyed || !this.modal) return false;

      var shareUrl = typeof this.options.url === "string" ? this.options.url.trim() : "";
      if (!shareUrl) {
        this._removeQRPanel();
        _qrWarn("Share URL is empty. The QR panel cannot be rendered.");
        return false;
      }

      var existingPanel = this.modal.querySelector(".social-share-qr-panel");
      if (existingPanel) {
        if (this._qrRenderedUrl === shareUrl) {
          this._syncQRPanelLabels(existingPanel);
          return true;
        }
        // URL changed since last render — tear down stale QR panel and listener first
        this._removeQRPanel();
      }

      if (typeof window.qrcode !== "function") {
        _qrWarn("qrcode-generator is not available. The QR panel cannot be rendered.");
        return false;
      }

      // --- Generate QR data ---
      var typeNumber = 0; // 0 = auto-detect
      var errorCorrectionLevel = "M";
      var qr;
      try {
        qr = window.qrcode(typeNumber, errorCorrectionLevel);
        qr.addData(shareUrl);
        qr.make();
      } catch (err) {
        _qrWarn("Failed to generate QR code: " + ((err && err.message) || String(err)));
        return false;
      }

      var moduleCount = qr.getModuleCount();
      var cellSize = Math.max(3, Math.floor(180 / moduleCount));
      var margin = 4;
      var size = moduleCount * cellSize + margin * 2 * cellSize;

      // --- Build DOM ---
      var qrPanel = document.createElement("div");
      qrPanel.className = "social-share-qr-panel";

      var title = document.createElement("h4");
      var titleText = (this.options.labels && this.options.labels.qrScanTitle) || "Scan QR Code";
      title.textContent = titleText;

      var canvas = document.createElement("canvas");
      canvas.className = "social-share-qr-canvas";
      canvas.width = size;
      canvas.height = size;

      var ctx = canvas.getContext("2d");
      if (!ctx) {
        _qrWarn("Canvas 2D context is unavailable. The QR panel cannot be rendered.");
        return false;
      }

      // White background
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, size, size);

      // Dark modules
      ctx.fillStyle = "#000000";
      for (var row = 0; row < moduleCount; row++) {
        for (var col = 0; col < moduleCount; col++) {
          if (qr.isDark(row, col)) {
            ctx.fillRect((col + margin) * cellSize, (row + margin) * cellSize, cellSize, cellSize);
          }
        }
      }

      var downloadBtn = document.createElement("button");
      downloadBtn.type = "button";
      downloadBtn.className = "social-share-qr-download";
      var downloadText = (this.options.labels && this.options.labels.qrDownload) || "Download QR";
      downloadBtn.textContent = downloadText;

      var downloadHandler = function () {
        var dataUrl = canvas.toDataURL("image/png");
        var a = document.createElement("a");
        a.href = dataUrl;
        a.download = "share-qrcode.png";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      };

      // Register once in central listener list (addEventListener attaches to the DOM too)
      this.addEventListener(downloadBtn, "click", downloadHandler);

      this._qrDownloadHandler = downloadHandler;
      this._qrDownloadBtn = downloadBtn;
      this._qrRenderedUrl = shareUrl;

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

    window.SocialShareButton.prototype.updateOptions = function (options, isInternalRefresh) {
      var result = originalUpdateOptions.call(this, options, isInternalRefresh);

      if (!this.isDestroyed && this.modal) {
        var qrPanel = this.modal.querySelector(".social-share-qr-panel");
        if (qrPanel) {
          var nextUrl = typeof this.options.url === "string" ? this.options.url.trim() : "";
          if (!nextUrl) {
            this._removeQRPanel();
          } else if (nextUrl !== this._qrRenderedUrl) {
            if (typeof window.qrcode === "function") {
              var refreshed = this.renderQRPanel();
              if (refreshed !== true && !this.isDestroyed) {
                this._emit("social_share_error", "error", {
                  platform: "qrcode",
                  errorMessage: "Failed to render QR code",
                });
              }
            } else {
              this._removeQRPanel();
            }
          } else if (options && options.labels) {
            this._syncQRPanelLabels(qrPanel);
          }
        }
      }

      return result;
    };

    window.SocialShareButton.prototype.closeModal = function () {
      // Invalidate any pending QR renders and clear loading state on the QR button
      this._qrRenderRequestId = (this._qrRenderRequestId || 0) + 1;
      if (this.modal) {
        var qrBtn = this.modal.querySelector('[data-platform="qrcode"]');
        if (qrBtn) {
          qrBtn.disabled = false;
          qrBtn.removeAttribute("aria-busy");
        }
      }
      this._removeQRPanel();
      return originalCloseModal.call(this);
    };

    window.SocialShareButton.prototype.destroy = function () {
      // Invalidate any pending QR renders and clear QR panel references
      this._qrRenderRequestId = (this._qrRenderRequestId || 0) + 1;
      this._removeQRPanel();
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
