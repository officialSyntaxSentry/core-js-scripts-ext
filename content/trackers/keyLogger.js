// content/trackers/keyLogger.js

class KeyLogger {
    constructor(config, apiService, sessionManager) {
      this.config = config.tracking.keyLogging || { enabled: false }; // Safety default
      this.apiService = apiService;
      this.sessionManager = sessionManager;
      this.keyLogs = [];
      this.totalKeyPresses = 0;
      this.sendIntervalId = null;
      // Bind 'this' for event listener and interval removal
      this.boundHandleKeyDown = this.handleKeyDown.bind(this);
      this.boundSendBufferedKeyLogs = this.sendBufferedKeyLogs.bind(this);
  
      this.log("Instance created.");
    }
  
    log(...args) {
      // Access debug flag from the main config object passed to constructor
      if (window.syntaxSentryConfig?.debug) { // Check global config
        console.log("[Syntax Sentry KeyLogger]", ...args);
      }
    }
     error(...args) {
       console.error("[Syntax Sentry KeyLogger Error]", ...args);
     }
  
    init() {
      if (!this.config.enabled) {
        this.log("Disabled via configuration.");
        return;
      }
      this.log(`Initializing with interval ${this.config.sendInterval}ms, batch size ${this.config.batchSize}...`);
      document.addEventListener('keydown', this.boundHandleKeyDown);
      // Clear previous interval just in case init is called multiple times (shouldn't happen now)
      if (this.sendIntervalId) clearInterval(this.sendIntervalId);
      this.sendIntervalId = setInterval(this.boundSendBufferedKeyLogs, this.config.sendInterval);
      this.log("Initialized.");
    }
  
    handleKeyDown(event) {
      // Ignore keys specified in config
      if (this.config.ignoreKeys && this.config.ignoreKeys.includes(event.key)) {
          // this.log("Ignoring key:", event.key); // Can be noisy
          return;
      }
  
      // Only log key presses in specific elements like textareas, inputs, contenteditable
      const target = event.target;
      const loggableTags = ['textarea', 'input', 'div', 'body', 'pre']; // Added pre for some editors
      const isLoggable = target &&
                         (loggableTags.includes(target.tagName.toLowerCase()) ||
                          target.isContentEditable ||
                          target.closest('.monaco-editor, .CodeMirror, .ace_editor')); // Check common editor parents
  
      if (!isLoggable) {
           // this.log("Ignoring key press outside loggable element:", target?.tagName);
           return;
      }
  
  
      const activeElement = document.activeElement; // Keep this for context info
      this.totalKeyPresses++;
      this.keyLogs.push({
        key: event.key, // Consider masking sensitive keys if needed
        // code: event.code, // Might be more specific sometimes
        timestamp: Date.now(),
        elementType: activeElement ? activeElement.tagName.toLowerCase() : 'unknown',
        elementId: activeElement ? activeElement.id || null : null, // Use null if no ID
        elementClass: activeElement ? activeElement.className || null : null
      });
       // this.log(`Key logged: ${event.key}. Buffer: ${keyLogs.length}`); // Can be noisy
  
      if (this.keyLogs.length >= this.config.batchSize) {
        this.log(`Keylog batch size reached (${this.keyLogs.length}), sending.`);
        this.sendBufferedKeyLogs();
      }
    }
  
    sendBufferedKeyLogs() {
      if (this.keyLogs.length === 0) return;
  
      const logsToSend = [...this.keyLogs];
      this.keyLogs = []; // Clear buffer immediately
  
      this.log(`Attempting to send ${logsToSend.length} key logs.`);
      try {
        const sessionData = this.sessionManager.getSessionData(); // Get current session context
        if (!sessionData) {
          this.error("Failed to get session data for sending key logs. Logs discarded.");
          // Consider re-queueing? `this.keyLogs.unshift(...logsToSend);` but risks infinite loop/memory leak if session never recovers.
          return;
        }
  
        this.apiService.sendActivity({
          eventType: 'key_press',
          keyLogs: logsToSend,
          numberOfKeys: logsToSend.length,
          totalKeyPressesSession: this.totalKeyPresses, // Count for this session instance
          url: window.location.href, // Add current URL context
          ...sessionData // Spread session data (sessionId, username, etc.)
        }).then(() => {
            this.log(`${logsToSend.length} key logs sent successfully.`);
        }).catch(err => {
            this.error("API Error sending key logs:", err);
            // Failed to send - logs are already cleared. Consider logging failure count?
        });
      } catch (err) {
        this.error("Error preparing/sending key logs:", err);
        // Logs are already cleared.
      }
    }
  
    cleanup() {
      this.log("Cleaning up...");
      if (this.sendIntervalId) {
        clearInterval(this.sendIntervalId);
        this.sendIntervalId = null;
      }
      document.removeEventListener('keydown', this.boundHandleKeyDown);
      this.log(`Sending final ${this.keyLogs.length} buffered key logs...`);
      this.sendBufferedKeyLogs(); // Send any remaining logs
      this.log("Cleanup complete.");
    }
  
    // Optional: Method for orchestrator to get final stats
    getStats() {
      return { keyPressCount: this.totalKeyPresses };
    }
  }
  
  console.log("KeyLogger class defined.");