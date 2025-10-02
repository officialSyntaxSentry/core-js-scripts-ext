// content/trackers/copyPasteTracker.js

class CopyPasteTracker {
    constructor(config, apiService, sessionManager) {
      this.config = config.tracking.copyPaste || { enabled: false };
      this.apiService = apiService;
      this.sessionManager = sessionManager;
      this.copyCount = 0;
      this.pasteCount = 0;
  
      this.boundHandleCopy = this.handleCopy.bind(this);
      this.boundHandlePaste = this.handlePaste.bind(this);
      this.log("Instance created.");
    }
  
    log(...args) {
      if (window.syntaxSentryConfig?.debug) {
        console.log("[Syntax Sentry CopyPasteTracker]", ...args);
      }
    }
    error(...args) {
      console.error("[Syntax Sentry CopyPasteTracker Error]", ...args);
    }
  
    init() {
      if (!this.config.enabled) {
        this.log("Disabled via configuration.");
        return;
      }
      this.log("Initializing...");
      document.addEventListener("copy", this.boundHandleCopy);
      document.addEventListener("paste", this.boundHandlePaste);
      this.log("Initialized.");
    }
  
    truncateContent(content) {
      if (!content || typeof content !== 'string') return "";
      const maxLength = this.config.maxContentLength || 5000;
      if (content.length <= maxLength) return content;
      const truncateMsg = this.config.truncateMessage || "... [truncated]";
      return content.substring(0, maxLength) + truncateMsg;
    }
  
    handleCopy(event) {
      this.log("Copy event triggered.");
      try {
        const selectedText = window.getSelection()?.toString();
        if (!selectedText || !selectedText.trim()) {
          this.log("Ignoring copy event: No text selected or only whitespace.");
          return; // Ignore if nothing is selected
        }
  
        this.copyCount++;
        const activeElement = document.activeElement;
        const truncatedData = this.truncateContent(selectedText);
  
        const eventData = {
          eventType: "copy",
          data: truncatedData,
          contentLength: selectedText.length, // Report original length
          copyCountSession: this.copyCount,
          pasteCountSession: this.pasteCount, // Include both counts
          sourceElementType: activeElement ? activeElement.tagName.toLowerCase() : 'unknown',
          sourceElementId: activeElement ? activeElement.id || null : null,
          sourceElementClass: activeElement ? activeElement.className || null : null,
          url: window.location.href
        };
  
        this.sendEvent(eventData);
      } catch (err) {
        this.error("Error handling copy event:", err);
      }
    }
  
    handlePaste(event) {
      this.log("Paste event triggered.");
      try {
          // Check if clipboardData is available and has getData method
          if (!event.clipboardData || typeof event.clipboardData.getData !== 'function') {
              this.log("Cannot access clipboard data for paste event.");
              return;
          }
        const pastedText = event.clipboardData.getData("text/plain"); // Be specific about format
        if (!pastedText || !pastedText.trim()) {
            this.log("Ignoring paste event: No text pasted or only whitespace.");
            return; // Ignore empty pastes
        }
  
        this.pasteCount++;
        const activeElement = document.activeElement;
        const truncatedData = this.truncateContent(pastedText);
  
        const eventData = {
          eventType: "paste",
          data: truncatedData, // Send potentially truncated data
          contentLength: pastedText.length, // Report original length
          copyCountSession: this.copyCount,
          pasteCountSession: this.pasteCount,
          targetElementType: activeElement ? activeElement.tagName.toLowerCase() : 'unknown',
          targetElementId: activeElement ? activeElement.id || null : null,
          targetElementClass: activeElement ? activeElement.className || null : null,
          url: window.location.href
        };
  
        this.sendEvent(eventData);
      } catch (err) {
        this.error("Error handling paste event:", err);
      }
    }
  
    sendEvent(eventData) {
       this.log(`Attempting to send ${eventData.eventType} event...`);
      try {
          const sessionData = this.sessionManager.getSessionData();
          if (!sessionData) {
              this.error(`Failed to get session data for ${eventData.eventType} event.`);
              return;
          }
          this.apiService.sendActivity({
              ...eventData, // Event specific data first
              ...sessionData // Then session data
          }).then(() => {
              this.log(`${eventData.eventType} event sent.`);
          }).catch(err => {
              this.error(`API Error sending ${eventData.eventType} event:`, err);
          });
      } catch(err) {
          this.error(`Error preparing/sending ${eventData.eventType} event:`, err);
      }
    }
  
    cleanup() {
      this.log("Cleaning up...");
      document.removeEventListener("copy", this.boundHandleCopy);
      document.removeEventListener("paste", this.boundHandlePaste);
      // Send final summary stats via session_ended? Or send a specific copy_paste_summary?
      // The orchestrator's session_ended seems sufficient if it includes counts.
      this.log(`Cleanup complete. Copies: ${this.copyCount}, Pastes: ${this.pasteCount}`);
    }
  
    getStats() {
      return { copyPasteCount: this.copyCount + this.pasteCount };
    }
  }
  
  console.log("CopyPasteTracker class defined.");