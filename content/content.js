// content/content.js

(function() {
    // Prevent running multiple times on HMR or script re-injection
    if (window.syntaxSentryOrchestratorInitialized) {
      console.log("[Syntax Sentry Orchestrator] Already initialized. Skipping.");
      return;
    }
    window.syntaxSentryOrchestratorInitialized = true;
  
    console.log("[Syntax Sentry Orchestrator] Initializing...");
  
    let config;
    let apiService;
    let sessionManager;
    const trackers = []; // Store initialized tracker instances
  
    // --- Logging Helpers ---
    function log(...args) {
      // Check config existence before accessing debug flag
      if (config?.debug) {
        console.log("[Syntax Sentry Orchestrator]", ...args);
      }
    }
    function error(...args) {
      console.error("[Syntax Sentry Orchestrator Error]", ...args);
    }
  
    // --- Initialization ---
    function initialize() {
      log("Starting initialization sequence...");
      try {
        // 1. Get Config (loaded globally by config.js)
        config = window.syntaxSentryConfig;
        if (!config) {
          // Config script might have failed or manifest order is wrong
          throw new Error("Configuration (window.syntaxSentryConfig) not found! Check manifest loading order and config.js execution.");
        }
        log("Configuration retrieved:", config);
  
        // 2. Instantiate Core Services (Classes are already defined by preceding scripts)
        log("Instantiating ApiService...");
        apiService = new ApiService(config);
        log("Instantiating SessionManager...");
        sessionManager = new SessionManager(config);
        log("Core services instantiated.");
  
        // 3. Instantiate and Initialize Trackers (Pass dependencies)
        log("Instantiating trackers...");
        // Check if tracker classes exist before instantiation
        if (typeof KeyLogger === 'function') trackers.push(new KeyLogger(config, apiService, sessionManager)); else error("KeyLogger class not defined!");
        if (typeof MouseMovementTracker === 'function') trackers.push(new MouseMovementTracker(config, apiService, sessionManager)); else error("MouseMovementTracker class not defined!");
        if (typeof CopyPasteTracker === 'function') trackers.push(new CopyPasteTracker(config, apiService, sessionManager)); else error("CopyPasteTracker class not defined!");
        if (typeof SubmissionTracker === 'function') trackers.push(new SubmissionTracker(config, apiService, sessionManager)); else error("SubmissionTracker class not defined!");
  
        log("Initializing trackers...");
        trackers.forEach(tracker => {
          // Check if the tracker instance has an init method before calling
          if (tracker && typeof tracker.init === 'function') {
            try {
                log(`Initializing ${tracker.constructor.name}...`);
                tracker.init(); // Call the tracker's init method
            } catch(initErr) {
                 error(`Error during ${tracker.constructor.name}.init():`, initErr);
            }
          } else {
            error(`Tracker ${tracker?.constructor?.name || 'Unknown'} is missing an init method or is invalid!`);
          }
        });
        log("Trackers initialization process completed.");
  
        // 4. Send Initial Events (Ensure session is ready first)
        log("Preparing initial page_view and session_started events...");
        const initialSession = sessionManager.getSessionData(); // Get validated/created session
        if (!initialSession || !initialSession.sessionId) {
          error("Failed to get valid initial session data. Cannot send startup events.");
        } else {
          log("Session data obtained, sending initial events for session:", initialSession.sessionId);
          apiService.sendActivity({
            eventType: 'page_view',
            title: document.title,
            referrer: document.referrer,
            url: window.location.href,
            ...initialSession
          }).catch(err => error("API Error sending page_view:", err));
  
          apiService.sendActivity({
            eventType: 'session_started',
            url: window.location.href,
            ...initialSession
          }).catch(err => error("API Error sending session_started:", err));
        }
  
        // 5. Setup Listeners for Background Script Messages
        log("Setting up listener for messages from background script...");
        chrome.runtime.onMessage.addListener(handleBackgroundMessage);
  
        // 6. Setup Cleanup Listener
        log("Setting up 'beforeunload' listener for cleanup...");
        window.addEventListener('beforeunload', cleanup);
  
        log("Syntax Sentry Orchestrator initialization completed successfully.");
  
      } catch (err) {
        error("CRITICAL INITIALIZATION FAILURE:", err);
        // Prevent further execution and cleanup attempts if core setup failed
        window.syntaxSentryOrchestratorInitialized = false; // Reset flag
        // Cleanup any partially initialized resources if possible
        cleanupPartialInit();
      }
    }
  
    // --- Message Handling ---
    function handleBackgroundMessage(message, sender, sendResponse) {
      log(`Message received from background: ${message?.type}`);
  
      // Ensure services are available before processing
      if (!apiService || !sessionManager) {
        error("Cannot handle background message - core services not initialized.");
        return false; // Indicate synchronous handling, message ignored
      }
  
      let eventType = '';
      switch (message.type) {
        case 'TAB_ACTIVATED': eventType = 'tab_activated'; break;
        case 'TAB_DEACTIVATED': eventType = 'tab_deactivated'; break;
        case 'URL_CHANGED_IN_TAB': // Note: SessionManager also checks URL, potential double handling? Fine for logging.
             eventType = 'url_changed';
             // Maybe force session manager to re-check URL immediately?
             // sessionManager.checkUrlChange();
             break;
        case 'WINDOW_FOCUSED': eventType = 'window_focused'; break;
        case 'WINDOW_BLURRED': eventType = 'window_blurred'; break;
        // Handle other potential messages like config updates from popup
        case 'TRACKING_TOGGLED':
          log(`Tracking toggled state received: ${message.enabled}. Implement state change logic if needed.`);
          // Example: reload config and re-init trackers based on flags
          return false; // No API event for this one usually
        default:
          log("Unknown message type received:", message.type);
          return false; // Indicate message not handled
      }
  
      log(`Processing background event: ${eventType}`);
      try {
        const sessionData = sessionManager.getSessionData(); // Get current context
        if (!sessionData || !sessionData.sessionId) {
          error(`Failed to get valid session data for background event: ${eventType}`);
          return false;
        }
        apiService.sendActivity({
          eventType,
          // Ensure message.data exists and is an object before spreading
          ...(typeof message.data === 'object' && message.data !== null ? message.data : {}),
          ...sessionData // Add current session context
        }).catch(err => error(`API Error sending background event ${eventType}:`, err));
  
      } catch (err) {
        error(`Error handling background message ${message.type}:`, err);
      }
  
      return false; // Indicate synchronous handling
    }
  
    // --- Cleanup ---
    function cleanup() {
      // Check the flag again in case cleanup is called manually or unexpectedly
      if (!window.syntaxSentryOrchestratorInitialized) {
           log("Cleanup called but initialization was not complete or already cleaned up. Skipping.");
           return;
      }
      log("Unload event triggered. Starting cleanup sequence...");
  
      // Remove listeners to prevent potential errors during unload
      window.removeEventListener('beforeunload', cleanup);
      try {
        // This might fail if the runtime connection is already closed
        if (chrome.runtime?.onMessage?.hasListener(handleBackgroundMessage)) {
           chrome.runtime.onMessage.removeListener(handleBackgroundMessage);
           log("Background message listener removed.");
        }
      } catch (e) {
         log("Could not remove background message listener (might be closed already).", e.message);
      }
  
      let finalStats = {};
  
      // Call cleanup on each tracker instance
      log("Cleaning up individual trackers...");
      trackers.forEach(tracker => {
        if (tracker && typeof tracker.cleanup === 'function') {
          try {
            log(`Cleaning up ${tracker.constructor.name}...`);
            tracker.cleanup();
            // Collect stats if the tracker provides them
            if (typeof tracker.getStats === 'function') {
              const stats = tracker.getStats();
              if (stats) {
                   finalStats = { ...finalStats, ...stats };
                   log(`Collected stats from ${tracker.constructor.name}:`, stats);
              }
            }
          } catch (err) {
            error(`Error during ${tracker.constructor.name}.cleanup():`, err);
          }
        }
      });
      log("Individual tracker cleanup completed.");
  
      // Send final session ended event (if services are still available)
      if (apiService && sessionManager) {
        log("Attempting to send final 'session_ended' event...");
        try {
          // Get the absolute final session state. Don't create new one if missing.
          const sessionData = sessionManager.getSession() || {}; // Get raw data, or empty object
          const createdAt = sessionData.createdAt || Date.now(); // Use creation time or now
          const sessionDuration = Date.now() - createdAt;
  
          // Use a sensible fallback if sessionData is incomplete
          const finalSessionContext = {
               sessionId: sessionData.sessionId || `unknown_ended_${Date.now()}`,
               username: sessionData.username || 'unknown',
               problemSlug: sessionData.problemSlug || 'unknown',
               platform: sessionData.platform || 'unknown',
               url: window.location.href // Final URL
          };
  
          log("Final stats payload:", finalStats);
          apiService.sendActivity({
            eventType: 'session_ended',
            sessionDuration,
            ...finalStats, // Include stats collected from trackers
            ...finalSessionContext
          }).then(() => log("Final 'session_ended' event sent successfully."))
            .catch(err => error("API Error sending final 'session_ended' event:", err));
        } catch (err) {
          error("Error preparing/sending final 'session_ended' event:", err);
        }
      } else {
         log("Core services unavailable during cleanup. Cannot send 'session_ended'.");
      }
  
      // Release resources
      trackers.length = 0; // Clear array
      if(sessionManager && typeof sessionManager.cleanup === 'function') {
          sessionManager.cleanup(); // Cleanup session manager intervals
      }
      apiService = null;
      sessionManager = null;
      config = null;
  
      window.syntaxSentryOrchestratorInitialized = false; // Reset flag
      log("Syntax Sentry Orchestrator cleanup finished.");
    }
  
    // Helper to attempt cleanup if initialization fails mid-way
    function cleanupPartialInit() {
        log("Attempting partial cleanup after initialization failure...");
        window.removeEventListener('beforeunload', cleanup);
        try {
           if (chrome.runtime?.onMessage?.hasListener(handleBackgroundMessage)) {
               chrome.runtime.onMessage.removeListener(handleBackgroundMessage);
           }
         } catch(e) {}
  
        trackers.forEach(tracker => {
           if (tracker && typeof tracker.cleanup === 'function') {
               try { tracker.cleanup(); } catch (err) { error(`Error during partial cleanup of ${tracker.constructor.name}:`, err); }
           }
        });
        trackers.length = 0;
        if(sessionManager && typeof sessionManager.cleanup === 'function') {
          sessionManager.cleanup(); // Cleanup session manager intervals
        }
        apiService = null;
        sessionManager = null;
        config = null;
        log("Partial cleanup finished.");
    }
  
  
    // --- Start Initialization ---
    // `run_at: document_idle` in manifest ensures DOM is mostly ready.
    initialize();
  
  })();