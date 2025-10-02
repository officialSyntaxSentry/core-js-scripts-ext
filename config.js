// config.js

const config = {
    // API configuration
    api: {
      baseUrl: "https://extension-web-mu.vercel.app", // Your backend URL
      endpoints: {
        activity: "/api/activity"
      },
      request: {
        maxRetries: 3,
        retryDelay: 1000, // ms
        timeout: 15000 // ms (increased timeout slightly)
      }
    },
  
    // Session configuration
    session: {
      expiryTime: 2 * 60 * 60 * 1000, // 2 hours in milliseconds
      storageKey: "syntax_sentry_session"
    },
  
    // Tracking configuration - Added 'enabled' flags per tracker
    tracking: {
      keyLogging: {
        enabled: true, // Master switch for this tracker
        sendInterval: 15000, // 15 seconds
        batchSize: 50, // Smaller batch size for more frequent updates
        ignoreKeys: ['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab', 'Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Backspace', 'Delete', 'Home', 'End', 'PageUp', 'PageDown', 'Insert']
      },
      mouseMovement: {
        enabled: true,
        threshold: 500, // Pixels - Send data more frequently based on movement
        sampleRate: 10 // Check position every 10 moves
      },
      copyPaste: {
        enabled: true,
        maxContentLength: 5000,
        truncateMessage: "... [content truncated]"
      },
      submission: {
        enabled: true,
        // Add selectors if needed, or keep logic internal to tracker
      }
    },
  
    // Debug mode (set to false in production)
    debug: true
  };
  
  // Make it globally accessible in the content script context
  // This script runs first as defined in manifest.json
  window.syntaxSentryConfig = config;
  console.log("[Syntax Sentry Config] Configuration loaded into window.syntaxSentryConfig");