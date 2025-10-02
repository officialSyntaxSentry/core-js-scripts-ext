// services/apiService.js

class ApiService {
    constructor(config) {
      if (!config || !config.api) {
        console.error("[Syntax Sentry API Error] Invalid configuration provided to ApiService constructor.");
        // Use minimal defaults to prevent immediate crashes, but log the error
        this.config = {
            api: {
                baseUrl: "https://extension-web-mu.vercel.app",
                endpoints: { activity: "/api/activity" },
                request: { maxRetries: 1, retryDelay: 1000, timeout: 10000 }
            },
            debug: true // Enable debug logging if config is missing
        };
      } else {
        this.config = config;
      }
      this.log("Initializing...");
    }
  
    /**
     * Log a message if debug mode is enabled
     */
    log(...args) {
      if (this.config.debug) {
        console.log("[Syntax Sentry API]", ...args);
      }
    }
  
    /**
     * Log an error
     */
    error(...args) {
      console.error("[Syntax Sentry API Error]", ...args);
    }
  
    /**
     * Send data to the specified endpoint
     * @param {object} data - Data to send (should include eventType, session info, etc.)
     * @returns {Promise} - Promise that resolves when the request is complete
     */
    async sendActivity(data) {
      this.log("sendActivity called with data:", data);
      if (!data || typeof data !== 'object') {
          this.error("sendActivity called with invalid data:", data);
          return Promise.reject(new Error("Invalid data provided to sendActivity"));
      }
       if (!data.eventType || !data.sessionId) {
          this.error("sendActivity data missing required fields (eventType or sessionId):", data);
          // Don't reject, but log warning. Backend might handle it.
          // return Promise.reject(new Error("Missing eventType or sessionId in activity data"));
       }
  
  
      try {
        this.log("Sanitizing data");
        const sanitizedData = this.sanitizeData(data);
        this.log("Data sanitized", sanitizedData);
  
        const endpoint = this.config.api.endpoints.activity || "/api/activity";
        this.log("Using endpoint:", endpoint);
  
        this.log("Sending request to endpoint");
        const result = await this.sendRequest(endpoint, sanitizedData);
        this.log("Request completed successfully", result);
        return result;
      } catch (err) {
        this.error("Error in sendActivity:", err);
        // Simply log the error and rethrow it - no queueing
        throw err;
      }
    }
  
    /**
     * Sanitize data to prevent common issues like oversized payloads or problematic keys
     * @param {object} data - Data to sanitize
     * @returns {object} - Sanitized data
     */
    sanitizeData(data) {
      this.log("sanitizeData called");
      try {
          // Basic check for non-objects
          if (typeof data !== 'object' || data === null) {
              return data;
          }
  
        // Create a deep copy to avoid modifying the original
        const sanitized = JSON.parse(JSON.stringify(data));
  
        // Truncate long strings recursively
        const maxStringLength = 5000; // Reduced max length slightly
        const truncateStrings = (obj) => {
          if (!obj || typeof obj !== 'object') return;
  
          Object.keys(obj).forEach(key => {
            if (typeof obj[key] === 'string' && obj[key].length > maxStringLength) {
              this.log(`Truncating string for key '${key}' from ${obj[key].length} characters`);
              obj[key] = obj[key].substring(0, maxStringLength) + '... [truncated]';
            } else if (typeof obj[key] === 'object') {
              // Recurse only if it's a plain object or array to avoid complex objects
              if (Object.prototype.toString.call(obj[key]) === '[object Object]' || Array.isArray(obj[key])) {
                   truncateStrings(obj[key]);
              } else {
                  // Convert other object types to string representation if needed
                  // obj[key] = '[Complex Object]'; // Or handle specific types
              }
            }
          });
        };
  
        this.log("Truncating long strings...");
        truncateStrings(sanitized);
        this.log("String truncation complete.");
  
        // Remove any potentially problematic fields recursively
        const removeProblematicFields = (obj) => {
          if (!obj || typeof obj !== 'object') return;
  
          const problematicFields = ['__proto__', 'constructor', 'prototype'];
          problematicFields.forEach(field => {
            if (field in obj) {
              this.log(`Removing problematic field '${field}'`);
              delete obj[field];
            }
          });
  
          Object.keys(obj).forEach(key => {
            if (typeof obj[key] === 'object') {
                if (Object.prototype.toString.call(obj[key]) === '[object Object]' || Array.isArray(obj[key])) {
                    removeProblematicFields(obj[key]);
                }
            }
          });
        };
  
        this.log("Removing problematic fields...");
        removeProblematicFields(sanitized);
        this.log("Problematic field removal complete.");
  
        this.log("Data sanitization completed successfully");
        return sanitized;
      } catch (err) {
        this.error("Error sanitizing data:", err);
        this.log("Returning original unsanitized data due to sanitization error");
        return data; // Return original if sanitization fails catastrophically
      }
    }
  
    /**
     * Send a request to the API with retry logic
     * @param {string} endpoint - API endpoint relative path (e.g., /api/activity)
     * @param {object} data - Data to send
     * @param {number} [retryCount=0] - Current retry count
     * @returns {Promise} - Promise that resolves with the response JSON
     */
    async sendRequest(endpoint, data, retryCount = 0) {
      const requestId = data._requestId || `req_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
      if (!data._requestId) data._requestId = requestId; // Add request ID if not present
  
      this.log(`[${requestId}] sendRequest: Attempt ${retryCount + 1} for ${endpoint}`);
      const url = `${this.config.api.baseUrl}${endpoint}`;
      this.log(`[${requestId}] Full URL: ${url}`);
  
      const controller = new AbortController();
      const timeout = this.config.api.request.timeout || 10000;
      const timeoutId = setTimeout(() => {
          this.log(`[${requestId}] Request timeout (${timeout}ms) reached. Aborting.`);
          controller.abort();
      }, timeout);
  
      try {
        this.log(`[${requestId}] Sending POST request to ${url}`); // Removed data log for brevity, logged in sendActivity
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Syntax-Sentry-Version": "1.1.0" // Match manifest version
          },
          body: JSON.stringify(data),
          signal: controller.signal,
          // mode: 'cors', // Usually default, but can be explicit
          // keepalive: true // Consider for 'beforeunload' events, but can be complex
        });
  
        clearTimeout(timeoutId);
        this.log(`[${requestId}] Received response: Status ${response.status}`);
  
        if (!response.ok) {
          const errorText = await response.text().catch(() => "Failed to read error response body");
          this.error(`[${requestId}] Server error: ${response.status} ${response.statusText}. URL: ${url}. Response: ${errorText.substring(0, 500)}`);
  
          // Retry logic
          const maxRetries = this.config.api.request.maxRetries ?? 3;
          if (retryCount < maxRetries && (response.status === 500 || response.status === 503 || response.status === 429)) { // Retry on server errors or rate limits
            const delay = (this.config.api.request.retryDelay || 1000) * Math.pow(2, retryCount);
            this.log(`[${requestId}] Retrying after ${delay}ms (Attempt ${retryCount + 2}/${maxRetries + 1})...`);
            await new Promise(resolve => setTimeout(resolve, delay));
            // Pass the *original* data, not potentially modified one unless intended
            return this.sendRequest(endpoint, data, retryCount + 1);
          } else {
             throw new Error(`Server responded with ${response.status}: ${errorText}`);
          }
        }
  
        const result = await response.json();
        this.log(`[${requestId}] Request successful.`);
        return result;
  
      } catch (err) {
        clearTimeout(timeoutId); // Ensure timeout is cleared on error too
        const errName = err?.name || 'UnknownError';
        const errMsg = err?.message || String(err);
        this.error(`[${requestId}] Error during sendRequest (Attempt ${retryCount + 1}): ${errName} - ${errMsg}`);
  
        // Handle AbortError (Timeout)
        if (errName === 'AbortError') {
            this.error(`[${requestId}] Request timed out after ${timeout}ms.`);
            // Optionally retry timeouts? Depends on strategy. Here we don't retry timeout by default.
            throw new Error(`Request timed out (${requestId})`);
        }
  
        // Handle Network Errors (TypeError: Failed to fetch)
        const maxRetries = this.config.api.request.maxRetries ?? 3;
        if (errName === 'TypeError' && errMsg.includes('fetch') && retryCount < maxRetries) {
           const delay = (this.config.api.request.retryDelay || 1000) * Math.pow(2, retryCount);
           this.log(`[${requestId}] Network error detected. Retrying after ${delay}ms (Attempt ${retryCount + 2}/${maxRetries + 1})...`);
           await new Promise(resolve => setTimeout(resolve, delay));
           return this.sendRequest(endpoint, data, retryCount + 1);
        }
  
        this.error(`[${requestId}] Request failed permanently after ${retryCount + 1} attempts.`);
        throw err; // Re-throw the error after handling/logging/retries
      }
    }
  }
  
  console.log("ApiService class defined.");