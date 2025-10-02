// // services/sessionManager.js

// class SessionManager {
//     constructor(config) {
//       if (!config || !config.session) {
//         console.error("[Syntax Sentry Session Error] Invalid configuration provided to SessionManager constructor.");
//         this.config = {
//             session: { expiryTime: 7200000, storageKey: "syntax_sentry_session_fallback" },
//             debug: true
//         };
//       } else {
//          this.config = config;
//       }
//       this.log("Initializing...");
//       this.currentUrl = window.location.href;
//       this.checkIntervalId = null;
//       this.urlCheckIntervalId = null;
//       this.popupUpdateIntervalId = null; // Interval ID for updating chrome.storage
//       this.init();
//     }
  
//     /** Log a message if debug mode is enabled */
//     log(...args) {
//       if (this.config.debug) {
//         console.log("[Syntax Sentry Session]", ...args);
//       }
//     }
  
//     /** Log an error */
//     error(...args) {
//       console.error("[Syntax Sentry Session Error]", ...args);
//     }
  
//     /** Initialize: check session, start intervals */
//     init() {
//       this.log("Checking initial session...");
//       this.checkSession(); // Ensures a session exists or is created on load
  
//       const urlCheckInterval = 1500; // ms
//       const sessionCheckInterval = 30000; // ms
//       const popupUpdateInterval = 5000; // ms - How often to update storage for popup
  
//       // Clear existing intervals if re-initializing
//       if (this.urlCheckIntervalId) clearInterval(this.urlCheckIntervalId);
//       if (this.checkIntervalId) clearInterval(this.checkIntervalId);
//       if (this.popupUpdateIntervalId) clearInterval(this.popupUpdateIntervalId);
  
//       this.log(`Setting up URL change detection interval (${urlCheckInterval}ms)`);
//       this.urlCheckIntervalId = setInterval(() => this.checkUrlChange(), urlCheckInterval);
  
//       this.log(`Setting up session validity check interval (${sessionCheckInterval}ms)`);
//       this.checkIntervalId = setInterval(() => this.checkSessionValidity(), sessionCheckInterval);
  
//       this.log(`Setting up popup storage update interval (${popupUpdateInterval}ms)`);
//       this.popupUpdateIntervalId = setInterval(() => this.updateStorageForPopup(), popupUpdateInterval);
  
//       // Update storage immediately on init
//       this.updateStorageForPopup();
  
//       this.log("Initialization complete.");
//     }
  
//     /** Cleans up intervals */
//     cleanup() {
//         this.log("Cleaning up intervals...");
//         if (this.urlCheckIntervalId) clearInterval(this.urlCheckIntervalId);
//         if (this.checkIntervalId) clearInterval(this.checkIntervalId);
//         if (this.popupUpdateIntervalId) clearInterval(this.popupUpdateIntervalId); // Clear popup interval too
//         this.urlCheckIntervalId = null;
//         this.checkIntervalId = null;
//         this.popupUpdateIntervalId = null;
//         // Clear storage on cleanup so popup shows inactive
//         this.clearStorageForPopup();
//         this.log("Intervals cleared and popup storage cleared.");
//     }
  
//     /** Check if URL has changed, potentially starting a new session */
//     checkUrlChange() {
//       if (this.currentUrl !== window.location.href) {
//         this.log(`URL change detected: ${this.currentUrl} -> ${window.location.href}`);
//         const oldUrl = this.currentUrl;
//         this.currentUrl = window.location.href;
  
//         const oldSession = this.getSession();
//         const newProblemSlug = this.getProblemSlug();
  
//         if (oldSession && oldSession.problemSlug !== newProblemSlug && newProblemSlug) {
//           this.log(`Problem change detected: ${oldSession.problemSlug} -> ${newProblemSlug}. Creating new session.`);
//           this.createNewSession(); // This will also trigger updateStorageForPopup
//         } else {
//             this.log("URL changed, but problem slug seems the same or invalid. Session not reset.");
//             // Update URL in existing session? Optional.
//             if(oldSession) {
//                 oldSession.url = this.currentUrl;
//                 this.saveSession(oldSession);
//                 // Update storage since URL changed even if session didn't reset
//                 this.updateStorageForPopup();
//             }
//         }
//       }
//     }
  
//     /** Generate a unique session ID */
//     generateSessionId(username, problemSlug) {
//       const safeUsername = String(username || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '');
//       const safeProblemSlug = String(problemSlug || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '');
//       const timestamp = Date.now();
//       const randomPart = Math.random().toString(36).substring(2, 8);
//       const sessionId = `${safeUsername}_${safeProblemSlug}_${timestamp}_${randomPart}`;
//       this.log(`Generated session ID: ${sessionId}`);
//       return sessionId;
//     }
  
//     /** Checks if the current session in storage is still valid (exists and not expired) */
//     checkSessionValidity() {
//         const session = this.getSession();
//         if (!session) {
//             // If no session exists, update popup storage to reflect that
//             this.clearStorageForPopup();
//             this.log("Validity Check: No session found.");
//             return false;
//         }
//         if (this.isSessionExpired(session)) {
//              // If session expired, clear from popup storage and local storage
//              this.clearStorageForPopup();
//              localStorage.removeItem(this.config.session.storageKey);
//              this.log("Validity Check: Session expired and removed.");
//              return false;
//         }
//         // If valid, ensure popup storage is up-to-date (in case periodic update missed it)
//         this.updateStorageForPopup();
//         this.log("Validity Check: Session is valid.");
//         return true;
//     }
  
//     /** Check if a session exists and is valid. If not, create a new one. */
//     checkSession() {
//       this.log("checkSession: Checking current session status...");
//       let session = this.getSession();
  
//       if (!session || this.isSessionExpired(session)) {
//           if (session) {
//               this.log("checkSession: Session expired, creating new one.");
//           } else {
//               this.log("checkSession: No session found, creating new one.");
//           }
//           session = this.createNewSession(); // This saves and updates popup storage
//       } else {
//           this.log("checkSession: Session exists and is valid.");
//           this.updateStorageForPopup(); // Ensure popup storage is current
//       }
//       return session;
//     }
  
//     /** Get the current session from localStorage */
//     getSession() {
//       // this.log("Getting session from storage..."); // Can be noisy
//       try {
//         const storageKey = this.config.session.storageKey;
//         const sessionData = localStorage.getItem(storageKey);
//         if (!sessionData) return null;
//         const parsedSession = JSON.parse(sessionData);
//         if (!parsedSession.sessionId || !parsedSession.createdAt) {
//             this.error("Stored session data is missing essential fields. Discarding.", parsedSession);
//             localStorage.removeItem(storageKey);
//             return null;
//         }
//         return parsedSession;
//       } catch (err) {
//         this.error("Error retrieving or parsing session from localStorage:", err);
//         try { localStorage.removeItem(this.config.session.storageKey); } catch (removeErr) { /* ignore */ }
//         return null;
//       }
//     }
  
//     /** Save session object to localStorage */
//     saveSession(session) {
//         if (!session || !session.sessionId) {
//             this.error("Attempted to save invalid session object:", session);
//             return;
//         }
//         try {
//             const storageKey = this.config.session.storageKey;
//             localStorage.setItem(storageKey, JSON.stringify(session));
//             // this.log("Session saved successfully to localStorage:", session.sessionId); // Can be noisy
//         } catch (err) {
//              this.error("Error saving session to localStorage:", err);
//         }
//     }
  
//     /** Check if the session has expired based on createdAt */
//     isSessionExpired(session) {
//       if (!session || !session.createdAt) return true;
//       const currentTime = Date.now();
//       const expiryTime = this.config.session.expiryTime || 7200000;
//       const expired = (currentTime - session.createdAt) >= expiryTime;
//       // if (expired) { this.log(`Session ${session.sessionId} expired.`); } // Can be noisy
//       return expired;
//     }
  
//     /** Create a new session, save it, update popup storage, and return it */
//     createNewSession() {
//       this.log("Creating new session...");
//       const username = this.getUsername();
//       const problemSlug = this.getProblemSlug() || `unknown_${Date.now()}`; // Ensure slug is never null/empty
//       const problemTitle = this.getProblemTitle();
//       const problemId = this.getProblemId();
//       const platform = this.getPlatform();
//       const timestamp = Date.now();
//       const sessionId = this.generateSessionId(username, problemSlug);
  
//       const newSession = {
//         sessionId,
//         username,
//         problemSlug,
//         problemTitle,
//         problemId,
//         platform,
//         createdAt: timestamp,
//         lastActivity: timestamp,
//         url: window.location.href
//       };
  
//       this.log("New session object created:", newSession);
//       this.saveSession(newSession);
//       this.updateStorageForPopup(); // Update chrome.storage immediately
//       this.log("New session started and popup storage updated:", newSession.sessionId);
//       return newSession;
//     }
  
//     /** Update the last activity timestamp for the current session */
//     updateLastActivityTimestamp(session = null) {
//       const currentSession = session || this.getSession();
//       if (currentSession && !this.isSessionExpired(currentSession)) {
//         const timestamp = Date.now();
//         currentSession.lastActivity = timestamp;
//         this.saveSession(currentSession);
//         this.updateStorageForPopup(); // Update popup storage when activity occurs
//         // this.log(`Updated last activity for session ${currentSession.sessionId}`); // Can be noisy
//         return true;
//       }
//       return false;
//     }
  
//     /** Update chrome.storage.local with current session info for the popup */
//     updateStorageForPopup() {
//       const session = this.getSession();
//       if (session && !this.isSessionExpired(session)) {
//         const popupData = {
//           sessionId: session.sessionId,
//           username: session.username,
//           problemTitle: session.problemTitle,
//           problemSlug: session.problemSlug,
//           platform: session.platform,
//           lastActivity: session.lastActivity,
//           createdAt: session.createdAt,
//           url: session.url || window.location.href // Include current URL
//         };
//         chrome.storage.local.set({ syntaxSentrySessionInfo: popupData }, () => {
//           const error = chrome.runtime.lastError;
//           if (error) {
//             this.error("Error updating chrome.storage.local for popup:", error);
//           } else {
//              // this.log("Popup storage updated."); // Can be noisy
//           }
//         });
//       } else {
//         // If no valid session, ensure the storage key is removed
//         this.clearStorageForPopup();
//       }
//     }
  
//     /** Remove session info from chrome.storage.local */
//     clearStorageForPopup() {
//         chrome.storage.local.remove('syntaxSentrySessionInfo', () => {
//              const error = chrome.runtime.lastError;
//              if (error) {
//                  this.error("Error clearing chrome.storage.local for popup:", error);
//              } else {
//                 // this.log("Popup storage cleared."); // Can be noisy
//              }
//         });
//     }
  
  
//     // --- Data Extraction Methods (Keep previous implementations) ---
//     getUsername() {
//         this.log("Attempting to get username...");
//         try {
//             // LeetCode (__NEXT_DATA__) - Prioritize this for accuracy
//             const nextDataScript = document.getElementById('__NEXT_DATA__');
//             if (nextDataScript?.textContent) {
//                 try {
//                     const nextData = JSON.parse(nextDataScript.textContent);
//                     // Adjust path based on inspection of __NEXT_DATA__
//                     const userStatus = nextData?.props?.pageProps?.userStatus;
//                     if (userStatus?.username && userStatus?.isSignedIn) {
//                         this.log("Username found in __NEXT_DATA__:", userStatus.username);
//                         return userStatus.username;
//                     }
//                     // Another possible path
//                     const queries = nextData?.props?.pageProps?.dehydratedState?.queries;
//                     if (Array.isArray(queries)) {
//                         const userQuery = queries.find(q => q?.state?.data?.userStatus?.username);
//                         if (userQuery?.state?.data?.userStatus?.username && userQuery?.state?.data?.userStatus?.isSignedIn) {
//                            this.log("Username found in dehydratedState queries:", userQuery.state.data.userStatus.username);
//                            return userQuery.state.data.userStatus.username;
//                         }
//                     }
//                 } catch (jsonError) {
//                     this.log("Failed to parse __NEXT_DATA__ or find username within, trying regex:", jsonError.message);
//                      const usernameMatch = nextDataScript.textContent.match(/"username"\s*:\s*"([^"]+)"\s*,\s*"isSignedIn"\s*:\s*true/);
//                      if (usernameMatch && usernameMatch[1]) {
//                          this.log("Username found via regex in __NEXT_DATA__ script:", usernameMatch[1]);
//                          return usernameMatch[1];
//                      }
//                 }
//             }
//             this.log("Username not found via common methods.");
//             return "unknown_user"; // Fallback
//         } catch (err) {
//             this.error("Error getting username:", err);
//             return "unknown_user_error";
//         }
//     }
  
//     getProblemSlug() {
//         this.log("Attempting to get problem slug...");
//         const path = window.location.pathname;
//         try {
//             // LeetCode (__NEXT_DATA__)
//             const nextDataScript = document.getElementById('__NEXT_DATA__');
//             if (window.location.hostname.includes('leetcode.com') && nextDataScript?.textContent) {
//                 try {
//                     const nextData = JSON.parse(nextDataScript.textContent);
//                     const questionData = nextData?.props?.pageProps?.question ||
//                                         nextData?.props?.pageProps?.dehydratedState?.queries?.find(q => q?.state?.data?.question?.titleSlug)?.state?.data?.question;
//                     if (questionData?.titleSlug) {
//                         this.log("Problem slug found in __NEXT_DATA__ (LeetCode):", questionData.titleSlug);
//                         return questionData.titleSlug;
//                     }
//                 } catch (jsonError) {
//                     this.log("Failed to parse __NEXT_DATA__ (LeetCode) or find problem slug within:", jsonError.message);
//                 }
//             }
  
//             // Fallback to URL parsing
//             let match;
//             if (window.location.hostname.includes('leetcode.com')) {
//                 match = path.match(/\/problems\/([^\/?]+)/); // More robust match
//             } else if (window.location.hostname.includes('hackerrank.com')) {
//                 match = path.match(/\/challenges\/([^\/?]+)/);
//             } else if (window.location.hostname.includes('codeforces.com')) {
//                 match = path.match(/\/problemset\/problem\/\d+\/([A-Z])(?:\/|$)/)
//                    || path.match(/\/contest\/\d+\/problem\/([A-Z])(?:\/|$)/);
//                    if (match && match[1]) {
//                        const contestMatch = path.match(/\/(?:problemset|contest)\/(\d+)/);
//                        const slug = (contestMatch && contestMatch[1]) ? `${contestMatch[1]}-${match[1]}` : match[1];
//                        this.log("Problem slug derived from Codeforces URL:", slug);
//                        return slug;
//                    }
//             } // Add other platforms here
  
//             if (match && match[1]) {
//                 this.log("Problem slug derived from URL:", match[1]);
//                 return match[1];
//             }
  
//             this.log("Problem slug not found via common methods.");
//             return null;
  
//         } catch (err) {
//             this.error("Error getting problem slug:", err);
//             return null;
//         }
//     }
  
//     getProblemId() {
//       // Keep previous implementation
//       this.log("Attempting to get problem ID (numeric)...");
//       try {
//           const nextDataScript = document.getElementById('__NEXT_DATA__');
//           if (nextDataScript?.textContent) {
//               try {
//                    const nextData = JSON.parse(nextDataScript.textContent);
//                    const questionData = nextData?.props?.pageProps?.question ||
//                                        nextData?.props?.pageProps?.dehydratedState?.queries?.find(q => q?.state?.data?.question?.questionId)?.state?.data?.question;
//                    if (questionData?.questionId) {
//                       const id = parseInt(questionData.questionId, 10);
//                       if (!isNaN(id)) { this.log("Problem ID found in __NEXT_DATA__:", id); return id; }
//                    }
//                    if (questionData?.questionFrontendId) {
//                       const id = parseInt(questionData.questionFrontendId, 10);
//                       if (!isNaN(id)) { this.log("Problem Frontend ID found in __NEXT_DATA__:", id); return id; }
//                    }
//               } catch (jsonError) { this.log("Failed to parse __NEXT_DATA__ or find ID within:", jsonError.message); }
//           }
//           this.log("Numeric Problem ID not found.");
//           return null;
//       } catch (err) { this.error("Error getting problem ID:", err); return null; }
//     }
  
//     getProblemTitle() {
//       // Keep previous implementation
//       this.log("Attempting to get problem title...");
//       try {
//           const nextDataScript = document.getElementById('__NEXT_DATA__');
//           if (nextDataScript?.textContent) {
//                try {
//                    const nextData = JSON.parse(nextDataScript.textContent);
//                    const questionData = nextData?.props?.pageProps?.question ||
//                                        nextData?.props?.pageProps?.dehydratedState?.queries?.find(q => q?.state?.data?.question?.title)?.state?.data?.question;
//                    if (questionData?.title) { this.log("Problem title found in __NEXT_DATA__:", questionData.title); return questionData.title; }
//                } catch (jsonError) { this.log("Failed to parse __NEXT_DATA__ or find title within:", jsonError.message); }
//           }
//           const titleSelectors = [ 'div[data-cy="question-title"]', '.problem-title', '.challenge-title', 'h1', 'h2', 'h3' ];
//           for (const selector of titleSelectors) {
//               const element = document.querySelector(selector);
//               if (element?.textContent) {
//                   let title = element.textContent.trim().replace(/^\d+\.\s*/, '');
//                   if (title) { this.log(`Problem title found via DOM selector "${selector}":`, title); return title; }
//               }
//           }
//           const slug = this.getProblemSlug();
//           if (slug && typeof slug === 'string') {
//                const title = slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
//                this.log("Problem title derived from slug:", title); return title;
//           }
//           this.log("Problem title not found."); return "Unknown Problem";
//       } catch (err) { this.error("Error getting problem title:", err); return "Unknown Problem"; }
//     }
  
//     getPlatform() {
//       // Keep previous implementation
//       const hostname = window.location.hostname;
//       if (hostname.includes('leetcode.com')) return 'leetcode';
//       if (hostname.includes('hackerrank.com')) return 'hackerrank';
//       if (hostname.includes('codeforces.com')) return 'codeforces';
//       this.log(`Platform detected: ${hostname}`);
//       return hostname.replace(/\./g, '_');
//     }
  
//     /** Get current, validated session data, updating last activity */
//     getSessionData() {
//       // this.log("getSessionData requested."); // Can be noisy
//       const session = this.checkSession(); // Ensure session is valid or created
//       if (session) {
//           this.updateLastActivityTimestamp(session); // Update activity time on retrieval
//       } else {
//           this.error("getSessionData failed to get or create a valid session.");
//           return { // Return placeholder
//                sessionId: `error_session_${Date.now()}`, username: "error_user",
//                problemSlug: "error_problem", platform: this.getPlatform(),
//                createdAt: Date.now(), lastActivity: Date.now(), url: window.location.href
//            };
//       }
//       // this.log("Returning session data:", session); // Can be noisy
//       return session;
//     }
//   }
  
//   console.log("SessionManager class defined.");


// services/sessionManager.js

class SessionManager {
    constructor(config) {
      if (!config || !config.session) {
        console.error("[Syntax Sentry Session Error] Invalid configuration provided to SessionManager constructor.");
        this.config = {
            session: { expiryTime: 7200000, storageKey: "syntax_sentry_session_fallback" },
            debug: true
        };
      } else {
         this.config = config;
      }
      this.log("Initializing...");
      this.currentUrl = window.location.href;
      this.checkIntervalId = null;
      this.urlCheckIntervalId = null;
      this.popupUpdateIntervalId = null; // Interval ID for updating chrome.storage
      this.init();
    }
  
    /** Log a message if debug mode is enabled */
    log(...args) {
      if (this.config.debug) {
        console.log("[Syntax Sentry Session]", ...args);
      }
    }
  
    /** Log an error */
    error(...args) {
      console.error("[Syntax Sentry Session Error]", ...args);
    }
  
    /** Initialize: check session, start intervals */
    init() {
      this.log("Checking initial session...");
      this.checkSession(); // Ensures a session exists or is created on load
  
      const urlCheckInterval = 1500; // ms
      const sessionCheckInterval = 30000; // ms
      const popupUpdateInterval = 5000; // ms - How often to update storage for popup
  
      // Clear existing intervals if re-initializing
      if (this.urlCheckIntervalId) clearInterval(this.urlCheckIntervalId);
      if (this.checkIntervalId) clearInterval(this.checkIntervalId);
      if (this.popupUpdateIntervalId) clearInterval(this.popupUpdateIntervalId);
  
      this.log(`Setting up URL change detection interval (${urlCheckInterval}ms)`);
      this.urlCheckIntervalId = setInterval(() => this.checkUrlChange(), urlCheckInterval);
  
      this.log(`Setting up session validity check interval (${sessionCheckInterval}ms)`);
      this.checkIntervalId = setInterval(() => this.checkSessionValidity(), sessionCheckInterval);
  
      this.log(`Setting up popup storage update interval (${popupUpdateInterval}ms)`);
      this.popupUpdateIntervalId = setInterval(() => this.updateStorageForPopup(), popupUpdateInterval);
  
      // Update storage immediately on init
      this.updateStorageForPopup();
  
      this.log("Initialization complete.");
    }
  
    /** Cleans up intervals */
    cleanup() {
        this.log("Cleaning up intervals...");
        if (this.urlCheckIntervalId) clearInterval(this.urlCheckIntervalId);
        if (this.checkIntervalId) clearInterval(this.checkIntervalId);
        if (this.popupUpdateIntervalId) clearInterval(this.popupUpdateIntervalId); // Clear popup interval too
        this.urlCheckIntervalId = null;
        this.checkIntervalId = null;
        this.popupUpdateIntervalId = null;
        // Clear storage on cleanup so popup shows inactive
        this.clearStorageForPopup();
        this.log("Intervals cleared and popup storage cleared.");
    }
  
    /** Check if URL has changed, potentially starting a new session */
    checkUrlChange() {
      if (this.currentUrl !== window.location.href) {
        this.log(`URL change detected: ${this.currentUrl} -> ${window.location.href}`);
        const oldUrl = this.currentUrl;
        this.currentUrl = window.location.href;
  
        const oldSession = this.getSession();
        // Get BOTH slug and ID based on the *new* URL
        const newProblemSlug = this.getProblemSlug();
        const newProblemId = this.getProblemIdAsString(); // Use the new string method
  
        // Decide if session should change based on PROBLEM ID primarily
        if (oldSession && oldSession.problemId !== newProblemId && newProblemId !== 'unknownID') {
          this.log(`Problem ID change detected: ${oldSession.problemId} -> ${newProblemId}. Creating new session.`);
          this.createNewSession(); // This will also trigger updateStorageForPopup
        } else {
            this.log("URL changed, but problem ID seems the same, invalid, or unchanged. Session not reset.");
            // Update URL in existing session? Optional.
            if(oldSession) {
                oldSession.url = this.currentUrl;
                // If slug changed but ID didn't, update slug?
                if(newProblemSlug && oldSession.problemSlug !== newProblemSlug) {
                    oldSession.problemSlug = newProblemSlug;
                }
                this.saveSession(oldSession);
                // Update storage since URL/slug might have changed even if session didn't reset
                this.updateStorageForPopup();
            }
        }
      }
    }
  
    /**
     * Generate a unique session ID using PROBLEM ID string
     * @param {string} username
     * @param {string} problemIdString - The problem ID as a string (or 'unknownID')
     */
    generateSessionId(username, problemIdString) {
      const safeUsername = String(username || 'unknown').replace(/[^a-zA-Z0-9_-]/g, '');
      // Use problemIdString directly, ensuring it's a string
      const safeProblemIdentifier = String(problemIdString || 'unknownID').replace(/[^a-zA-Z0-9_-]/g, '');
      const timestamp = Date.now();
      const randomPart = Math.random().toString(36).substring(2, 8);
      // *** CHANGED: Using safeProblemIdentifier (from problemId) instead of slug ***
      const sessionId = `${safeUsername}_${safeProblemIdentifier}_${timestamp}_${randomPart}`;
      this.log(`Generated session ID using Problem ID: ${sessionId}`);
      return sessionId;
    }
  
    /** Checks if the current session in storage is still valid */
    checkSessionValidity() {
        const session = this.getSession();
        if (!session) {
            this.clearStorageForPopup();
            this.log("Validity Check: No session found.");
            return false;
        }
        if (this.isSessionExpired(session)) {
             this.clearStorageForPopup();
             localStorage.removeItem(this.config.session.storageKey);
             this.log("Validity Check: Session expired and removed.");
             return false;
        }
        this.updateStorageForPopup(); // Update popup storage if valid
        this.log("Validity Check: Session is valid.");
        return true;
    }
  
    /** Check if a session exists and is valid. If not, create a new one. */
    checkSession() {
      this.log("checkSession: Checking current session status...");
      let session = this.getSession();
  
      if (!session || this.isSessionExpired(session)) {
          if (session) this.log("checkSession: Session expired, creating new one.");
          else this.log("checkSession: No session found, creating new one.");
          session = this.createNewSession();
      } else {
          this.log("checkSession: Session exists and is valid.");
          this.updateStorageForPopup(); // Ensure popup storage is current
      }
      return session;
    }
  
    /** Get the current session from localStorage */
    getSession() {
      try {
        const storageKey = this.config.session.storageKey;
        const sessionData = localStorage.getItem(storageKey);
        if (!sessionData) return null;
        const parsedSession = JSON.parse(sessionData);
        // *** Check NEW required fields ***
        if (!parsedSession.sessionId || !parsedSession.createdAt || !parsedSession.problemId || !parsedSession.problemName) {
            this.error("Stored session data is missing essential fields (sessionId, createdAt, problemId, problemName). Discarding.", parsedSession);
            localStorage.removeItem(storageKey);
            return null;
        }
         // Ensure problemId is string after loading (paranoid check)
        if(typeof parsedSession.problemId !== 'string') {
             parsedSession.problemId = String(parsedSession.problemId);
        }
        return parsedSession;
      } catch (err) {
        this.error("Error retrieving or parsing session from localStorage:", err);
        try { localStorage.removeItem(this.config.session.storageKey); } catch (removeErr) { /* ignore */ }
        return null;
      }
    }
  
    /** Save session object to localStorage */
    saveSession(session) {
        // *** Check NEW required fields before saving ***
        if (!session || !session.sessionId || !session.problemId || !session.problemName) {
            this.error("Attempted to save invalid session object (missing required fields):", session);
            return;
        }
         // Ensure problemId is string before saving
         session.problemId = String(session.problemId);
         session.problemName = String(session.problemName);
  
        try {
            const storageKey = this.config.session.storageKey;
            localStorage.setItem(storageKey, JSON.stringify(session));
        } catch (err) {
             this.error("Error saving session to localStorage:", err);
        }
    }
  
    /** Check if the session has expired based on createdAt */
    isSessionExpired(session) {
      if (!session || !session.createdAt) return true;
      const currentTime = Date.now();
      const expiryTime = this.config.session.expiryTime || 7200000;
      return (currentTime - session.createdAt) >= expiryTime;
    }
  
    /** Create a new session, save it, update popup storage, and return it */
    createNewSession() {
      this.log("Creating new session...");
  
      const username = this.getUsername();
      const problemSlug = this.getProblemSlug() || `unknown_slug_${Date.now()}`;
      const problemTitle = this.getProblemTitle();
      // *** Get problemId AS STRING using the dedicated method ***
      const problemIdStr = this.getProblemIdAsString();
      const platform = this.getPlatform();
      const timestamp = Date.now();
  
      // *** Generate session ID using the problem ID string ***
      const sessionId = this.generateSessionId(username, problemIdStr);
  
      const newSession = {
        sessionId,
        username,
        problemSlug, // Keep slug for potential descriptive use
        problemTitle,
        // *** Store problemId as string ***
        problemId: problemIdStr,
        // *** Add problemName (duplicate of string problemId) ***
        problemName: problemIdStr,
        platform,
        createdAt: timestamp,
        lastActivity: timestamp,
        url: window.location.href
      };
  
      this.log("New session object created:", newSession);
      this.saveSession(newSession);
      this.updateStorageForPopup(); // Update chrome.storage immediately
      this.log("New session started and popup storage updated:", newSession.sessionId);
      return newSession;
    }
  
    /** Update the last activity timestamp for the current session */
    updateLastActivityTimestamp(session = null) {
      const currentSession = session || this.getSession();
      if (currentSession && !this.isSessionExpired(currentSession)) {
        const timestamp = Date.now();
        currentSession.lastActivity = timestamp;
        this.saveSession(currentSession);
        this.updateStorageForPopup(); // Update popup storage when activity occurs
        return true;
      }
      return false;
    }
  
    /** Update chrome.storage.local with current session info for the popup */
    updateStorageForPopup() {
      const session = this.getSession();
      if (session && !this.isSessionExpired(session)) {
        const popupData = {
          sessionId: session.sessionId,
          username: session.username,
          problemTitle: session.problemTitle,
          problemSlug: session.problemSlug,
          platform: session.platform,
          lastActivity: session.lastActivity,
          createdAt: session.createdAt,
          url: session.url || window.location.href,
          // *** Include string problemId and problemName for popup if needed ***
          problemId: session.problemId,
          problemName: session.problemName
        };
        chrome.storage.local.set({ syntaxSentrySessionInfo: popupData }, () => {
          const error = chrome.runtime.lastError;
          if (error) this.error("Error updating chrome.storage.local for popup:", error);
        });
      } else {
        this.clearStorageForPopup();
      }
    }
  
    /** Remove session info from chrome.storage.local */
    clearStorageForPopup() {
        chrome.storage.local.remove('syntaxSentrySessionInfo', () => {
             const error = chrome.runtime.lastError;
             if (error) this.error("Error clearing chrome.storage.local for popup:", error);
        });
    }
  
  
    // --- Data Extraction Methods ---
  
    getUsername() {
        console.log("[DEBUG] Starting getUsername function...");
        this.log("Attempting to get username from __NEXT_DATA__ script...");
        
        try {
            // Get the __NEXT_DATA__ script element
            console.log("[DEBUG] Looking for __NEXT_DATA__ script element...");
            const nextDataScript = document.getElementById('__NEXT_DATA__');
            
            if (!nextDataScript) {
                console.log("[DEBUG] __NEXT_DATA__ script element not found in DOM");
                this.log("__NEXT_DATA__ script not found");
                return "unknown_user";
            }
            
            console.log("[DEBUG] Found __NEXT_DATA__ script element");
            
            if (!nextDataScript.textContent) {
                console.log("[DEBUG] __NEXT_DATA__ script element has no textContent");
                this.log("__NEXT_DATA__ script has no content");
                return "unknown_user";
            }

            let scriptContent = nextDataScript.textContent.trim();
            console.log("[DEBUG] Script content length:", scriptContent.length);
            console.log("[DEBUG] Script content preview (first 500 chars):", scriptContent.substring(0, 500));
            
            try {
                // First attempt: Parse the complete JSON
                console.log("[DEBUG] Attempting to parse JSON...");
                const nextData = JSON.parse(scriptContent);
                console.log("[DEBUG] JSON parsed successfully, object keys:", Object.keys(nextData));
                
                const username = this.extractUsernameFromObject(nextData);
                if (username) {
                    console.log("[DEBUG] Username found via JSON parsing:", username);
                    this.log("Username found via JSON parsing:", username);
                    return username;
                } else {
                    console.log("[DEBUG] No username found in parsed JSON object");
                }
            } catch (jsonError) {
                console.log("[DEBUG] JSON parsing failed:", jsonError.message);
                this.log("Failed to parse complete JSON, trying regex extraction:", jsonError.message);
            }

            // Second attempt: Regex-based extraction for cases where JSON parsing fails
            console.log("[DEBUG] Attempting regex extraction...");
            const username = this.extractUsernameWithRegex(scriptContent);
            if (username) {
                console.log("[DEBUG] Username found via regex:", username);
                this.log("Username found via regex:", username);
                return username;
            } else {
                console.log("[DEBUG] No username found via regex");
            }

            // Third attempt: Character-by-character parsing for malformed JSON
            console.log("[DEBUG] Attempting character-by-character parsing...");
            const usernameCharParse = this.extractUsernameCharByChar(scriptContent);
            if (usernameCharParse) {
                console.log("[DEBUG] Username found via character parsing:", usernameCharParse);
                this.log("Username found via character parsing:", usernameCharParse);
                return usernameCharParse;
            } else {
                console.log("[DEBUG] No username found via character parsing");
            }

            console.log("[DEBUG] All extraction methods failed");
            this.log("Username not found in __NEXT_DATA__");
            return "unknown_user";
            
        } catch (err) {
            console.error("[DEBUG] Error in getUsername:", err);
            this.error("Error extracting username:", err);
            return "unknown_user_error";
        }
    }

    /**
     * Recursively search for username in any nested object/array structure
     * @param {any} obj - The object to search in
     * @param {Set} visited - Set to track visited objects to avoid circular references
     * @param {number} depth - Current recursion depth for logging
     * @returns {string|null} - The username if found, null otherwise
     */
    extractUsernameFromObject(obj, visited = new Set(), depth = 0) {
        const indent = "  ".repeat(depth);
        console.log(`[DEBUG] ${indent}Searching object at depth ${depth}, type:`, typeof obj);
        
        // Prevent infinite recursion with circular references
        if (visited.has(obj)) {
            console.log(`[DEBUG] ${indent}Circular reference detected, skipping`);
            return null;
        }

        // Handle null, undefined, or primitive types
        if (obj === null || obj === undefined || typeof obj !== 'object') {
            console.log(`[DEBUG] ${indent}Skipping non-object:`, typeof obj);
            return null;
        }

        visited.add(obj);

        try {
            // Check if current object has username property
            if (obj.hasOwnProperty('username')) {
                console.log(`[DEBUG] ${indent}Found username property:`, obj.username, "type:", typeof obj.username);
                
                if (typeof obj.username === 'string' && obj.username.trim()) {
                    const username = obj.username.trim();
                    console.log(`[DEBUG] ${indent}Validating username:`, username);
                    
                    // Additional validation: check if this looks like a valid username
                    if (this.isValidUsername(username)) {
                        console.log(`[DEBUG] ${indent}Username passed validation`);
                        
                        // Extra validation: check if this user appears to be signed in
                        const isSignedIn = this.isUserSignedIn(obj);
                        console.log(`[DEBUG] ${indent}User signed in status:`, isSignedIn);
                        console.log(`[DEBUG] ${indent}Object context:`, JSON.stringify(obj, null, 2).substring(0, 300));
                        
                        if (isSignedIn) {
                            console.log(`[DEBUG] ${indent}Returning signed-in username:`, username);
                            return username;
                        }
                        // If no sign-in status found, still consider it valid if it looks like a real username
                        if (username.length >= 3 && username.length <= 50) {
                            console.log(`[DEBUG] ${indent}Returning valid-looking username:`, username);
                            return username;
                        }
                    } else {
                        console.log(`[DEBUG] ${indent}Username failed validation:`, username);
                    }
                } else {
                    console.log(`[DEBUG] ${indent}Username is not a valid string`);
                }
            }

            // Handle arrays
            if (Array.isArray(obj)) {
                console.log(`[DEBUG] ${indent}Processing array with ${obj.length} items`);
                for (let i = 0; i < obj.length; i++) {
                    console.log(`[DEBUG] ${indent}Processing array item ${i}`);
                    const result = this.extractUsernameFromObject(obj[i], visited, depth + 1);
                    if (result) {
                        return result;
                    }
                }
            } else {
                // Handle objects - search all properties
                const keys = Object.keys(obj);
                console.log(`[DEBUG] ${indent}Processing object with keys:`, keys.slice(0, 10)); // Log first 10 keys
                
                for (const key in obj) {
                    if (obj.hasOwnProperty(key)) {
                        console.log(`[DEBUG] ${indent}Processing property: ${key}`);
                        const result = this.extractUsernameFromObject(obj[key], visited, depth + 1);
                        if (result) {
                            return result;
                        }
                    }
                }
            }
        } catch (err) {
            // Continue searching even if there's an error with this object
            console.log(`[DEBUG] ${indent}Error processing object:`, err.message);
            this.log("Error processing object during username extraction:", err.message);
        }

        visited.delete(obj);
        return null;
    }

    /**
     * Check if user appears to be signed in based on the object context
     * @param {Object} obj - Object that contains the username
     * @returns {boolean} - True if user appears to be signed in
     */
    isUserSignedIn(obj) {
        console.log("[DEBUG] Checking sign-in status for object:", Object.keys(obj));
        
        if (!obj || typeof obj !== 'object') {
            console.log("[DEBUG] Object is not valid for sign-in check");
            return false;
        }
        
        // Check for common sign-in indicators
        if (obj.isSignedIn === true) {
            console.log("[DEBUG] Found isSignedIn: true");
            return true;
        }
        if (obj.signedIn === true) {
            console.log("[DEBUG] Found signedIn: true");
            return true;
        }
        if (obj.authenticated === true) {
            console.log("[DEBUG] Found authenticated: true");
            return true;
        }
        if (obj.loggedIn === true) {
            console.log("[DEBUG] Found loggedIn: true");
            return true;
        }
        
        // Check for user ID or other indicators
        if (obj.userId && (typeof obj.userId === 'number' || typeof obj.userId === 'string')) {
            console.log("[DEBUG] Found userId:", obj.userId);
            return true;
        }
        if (obj.id && (typeof obj.id === 'number' || typeof obj.id === 'string')) {
            console.log("[DEBUG] Found id:", obj.id);
            return true;
        }
        
        console.log("[DEBUG] No sign-in indicators found");
        return false;
    }

    /**
     * Extract username using regex patterns when JSON parsing fails
     * @param {string} content - The script content
     * @returns {string|null} - Username if found
     */
    extractUsernameWithRegex(content) {
        console.log("[DEBUG] Starting regex extraction...");
        
        // Multiple regex patterns to catch different JSON structures
        const patterns = [
            // Standard patterns with isSignedIn validation
            /"username"\s*:\s*"([^"]+)"\s*[,}][\s\S]*?"isSignedIn"\s*:\s*true/,
            /"isSignedIn"\s*:\s*true[\s\S]*?"username"\s*:\s*"([^"]+)"/,
            
            // Patterns within userStatus object
            /"userStatus"\s*:\s*{[^{}]*"username"\s*:\s*"([^"]+)"[^{}]*"isSignedIn"\s*:\s*true[^{}]*}/,
            /"userStatus"\s*:\s*{[^{}]*"isSignedIn"\s*:\s*true[^{}]*"username"\s*:\s*"([^"]+)"[^{}]*}/,
            
            // More flexible patterns
            /"username"\s*:\s*"([^"]+)"[\s\S]{0,500}?"isSignedIn"\s*:\s*true/,
            /"isSignedIn"\s*:\s*true[\s\S]{0,500}?"username"\s*:\s*"([^"]+)"/,
            
            // Patterns with userId as sign-in indicator
            /"username"\s*:\s*"([^"]+)"\s*[,}][\s\S]*?"userId"\s*:\s*\d+/,
            /"userId"\s*:\s*\d+[\s\S]*?"username"\s*:\s*"([^"]+)"/,
            
            // Fallback patterns (less strict)
            /"username"\s*:\s*"([^"]+)"/
        ];

        for (let i = 0; i < patterns.length; i++) {
            console.log(`[DEBUG] Trying regex pattern ${i + 1}/${patterns.length}`);
            try {
                const match = content.match(patterns[i]);
                if (match && match[1]) {
                    const username = match[1].trim();
                    console.log(`[DEBUG] Regex pattern ${i + 1} found potential username:`, username);
                    if (this.isValidUsername(username)) {
                        console.log(`[DEBUG] Regex username passed validation:`, username);
                        return username;
                    } else {
                        console.log(`[DEBUG] Regex username failed validation:`, username);
                    }
                }
            } catch (regexError) {
                console.log(`[DEBUG] Regex pattern ${i + 1} failed:`, regexError.message);
                continue;
            }
        }

        console.log("[DEBUG] No regex patterns matched");
        return null;
    }

    /**
     * Character-by-character parsing for severely malformed JSON
     * @param {string} content - The script content
     * @returns {string|null} - Username if found
     */
    extractUsernameCharByChar(content) {
        console.log("[DEBUG] Starting character-by-character parsing...");
        
        try {
            let usernameIndex = -1;
            let searchStart = 0;
            let attemptCount = 0;
            
            // Find all occurrences of "username"
            while ((usernameIndex = content.indexOf('"username"', searchStart)) !== -1 && attemptCount < 10) {
                attemptCount++;
                console.log(`[DEBUG] Found "username" at position ${usernameIndex} (attempt ${attemptCount})`);
                
                // Look for the value after the colon
                let colonIndex = content.indexOf(':', usernameIndex);
                if (colonIndex === -1) {
                    console.log(`[DEBUG] No colon found after username at position ${usernameIndex}`);
                    searchStart = usernameIndex + 1;
                    continue;
                }
                
                // Skip whitespace after colon
                let valueStart = colonIndex + 1;
                while (valueStart < content.length && /\s/.test(content[valueStart])) {
                    valueStart++;
                }
                
                // Check if value starts with quote
                if (content[valueStart] === '"') {
                    let valueEnd = valueStart + 1;
                    let escaped = false;
                    
                    // Find the end quote, handling escapes
                    while (valueEnd < content.length) {
                        if (escaped) {
                            escaped = false;
                        } else if (content[valueEnd] === '\\') {
                            escaped = true;
                        } else if (content[valueEnd] === '"') {
                            break;
                        }
                        valueEnd++;
                    }
                    
                    if (valueEnd < content.length) {
                        const username = content.substring(valueStart + 1, valueEnd);
                        console.log(`[DEBUG] Extracted potential username: "${username}"`);
                        
                        if (this.isValidUsername(username)) {
                            console.log(`[DEBUG] Username passed validation: "${username}"`);
                            
                            // Check if there's sign-in context nearby
                            const contextStart = Math.max(0, usernameIndex - 1000);
                            const contextEnd = Math.min(content.length, usernameIndex + 1000);
                            const context = content.substring(contextStart, contextEnd);
                            
                            console.log(`[DEBUG] Checking context for sign-in indicators...`);
                            if (context.includes('"isSignedIn":true') || 
                                context.includes('"userId":') ||
                                context.includes('"signedIn":true')) {
                                console.log(`[DEBUG] Found sign-in context, returning username: "${username}"`);
                                return username;
                            } else {
                                console.log(`[DEBUG] No sign-in context found for username: "${username}"`);
                            }
                        } else {
                            console.log(`[DEBUG] Username failed validation: "${username}"`);
                        }
                    }
                } else {
                    console.log(`[DEBUG] Value at position ${valueStart} doesn't start with quote:`, content[valueStart]);
                }
                
                searchStart = usernameIndex + 1;
            }
            
            console.log(`[DEBUG] Character parsing completed, checked ${attemptCount} occurrences`);
        } catch (err) {
            console.log("[DEBUG] Character-by-character parsing failed:", err.message);
            this.log("Character-by-character parsing failed:", err.message);
        }
        
        return null;
    }

    /**
     * Validate if a string looks like a legitimate username
     * @param {string} username - The username to validate
     * @returns {boolean} - True if valid
     */
    isValidUsername(username) {
        console.log("[DEBUG] Validating username:", username);
        
        if (!username || typeof username !== 'string') {
            console.log("[DEBUG] Username is not a string or is empty");
            return false;
        }
        if (username.length < 1 || username.length > 100) {
            console.log("[DEBUG] Username length invalid:", username.length);
            return false;
        }
        
        // Should contain reasonable characters
        if (!/^[a-zA-Z0-9_.-]+$/.test(username)) {
            console.log("[DEBUG] Username contains invalid characters");
            return false;
        }
        
        // Shouldn't be common error strings or placeholder values
        const invalidNames = [
            'null', 'undefined', 'error', 'unknown', 'admin', 'test', 
            'user', 'guest', 'anonymous', 'default', 'example',
            'placeholder', 'sample', 'demo', 'temp'
        ];
        
        if (invalidNames.includes(username.toLowerCase())) {
            console.log("[DEBUG] Username is in invalid names list");
            return false;
        }
        
        console.log("[DEBUG] Username passed all validation checks");
        return true;
    }

    getProblemSlug() {
        this.log("Attempting to get problem slug...");
        const path = window.location.pathname;
        try {
            // LeetCode (__NEXT_DATA__)
            const nextDataScript = document.getElementById('__NEXT_DATA__');
            if (window.location.hostname.includes('leetcode.com') && nextDataScript?.textContent) {
                try {
                    const nextData = JSON.parse(nextDataScript.textContent);
                    const questionData = nextData?.props?.pageProps?.question ||
                                        nextData?.props?.pageProps?.dehydratedState?.queries?.find(q => q?.state?.data?.question?.titleSlug)?.state?.data?.question;
                    if (questionData?.titleSlug) {
                        this.log("Problem slug found in __NEXT_DATA__ (LeetCode):", questionData.titleSlug);
                        return questionData.titleSlug;
                    }
                } catch (jsonError) {
                    this.log("Failed to parse __NEXT_DATA__ (LeetCode) or find problem slug within:", jsonError.message);
                }
            }
  
            // Fallback to URL parsing
            let match;
            if (window.location.hostname.includes('leetcode.com')) {
                match = path.match(/\/problems\/([^\/?]+)/); // More robust match
            } else if (window.location.hostname.includes('hackerrank.com')) {
                match = path.match(/\/challenges\/([^\/?]+)/);
            } else if (window.location.hostname.includes('codeforces.com')) {
                match = path.match(/\/problemset\/problem\/\d+\/([A-Z])(?:\/|$)/)
                   || path.match(/\/contest\/\d+\/problem\/([A-Z])(?:\/|$)/);
                   if (match && match[1]) {
                       const contestMatch = path.match(/\/(?:problemset|contest)\/(\d+)/);
                       const slug = (contestMatch && contestMatch[1]) ? `${contestMatch[1]}-${match[1]}` : match[1];
                       this.log("Problem slug derived from Codeforces URL:", slug);
                       return slug;
                   }
            } // Add other platforms here
  
            if (match && match[1]) {
                this.log("Problem slug derived from URL:", match[1]);
                return match[1];
            }
  
            this.log("Problem slug not found via common methods.");
            return null;
  
        } catch (err) {
            this.error("Error getting problem slug:", err);
            return null;
        }
    }
  
    /**
     * Get the problem ID (numeric or string) and return it *as a string*, or 'unknownID'.
     * @returns {string} Problem ID as string or 'unknownID'
     */
    getProblemIdAsString() {
      this.log("Attempting to get problem ID as string...");
      try {
          const nextDataScript = document.getElementById('__NEXT_DATA__');
          if (nextDataScript?.textContent) {
              try {
                   const nextData = JSON.parse(nextDataScript.textContent);
                   const questionData = nextData?.props?.pageProps?.question ||
                                       nextData?.props?.pageProps?.dehydratedState?.queries?.find(q => q?.state?.data?.question?.questionId || q?.state?.data?.question?.questionFrontendId)?.state?.data?.question;
  
                   // Prefer questionId, fallback to questionFrontendId
                   const idValue = questionData?.questionId || questionData?.questionFrontendId;
  
                   if (idValue !== null && idValue !== undefined) {
                      const idStr = String(idValue); // Explicitly convert to string
                      this.log("Problem ID found and converted to string:", idStr);
                      return idStr;
                   }
              } catch (jsonError) {
                   this.log("Failed to parse __NEXT_DATA__ or find ID within:", jsonError.message);
              }
          }
          this.log("Problem ID not found in __NEXT_DATA__.");
          // Add fallback logic here if needed (e.g., scraping from URL or DOM)
          // const urlMatch = window.location.href.match(/problemId=(\d+)/);
          // if (urlMatch && urlMatch[1]) return urlMatch[1];
  
          this.log("Returning 'unknownID' as fallback.");
          return 'unknownID'; // Consistent fallback string
      } catch (err) {
          this.error("Error getting problem ID:", err);
          return 'unknownID'; // Fallback on error
      }
    }
  
  
    getProblemTitle() {
      this.log("Attempting to get problem title...");
      try {
          const nextDataScript = document.getElementById('__NEXT_DATA__');
          if (nextDataScript?.textContent) {
               try {
                   const nextData = JSON.parse(nextDataScript.textContent);
                   const questionData = nextData?.props?.pageProps?.question ||
                                       nextData?.props?.pageProps?.dehydratedState?.queries?.find(q => q?.state?.data?.question?.title)?.state?.data?.question;
                   if (questionData?.title) return questionData.title;
               } catch (jsonError) { /* ignore */ }
          }
          const titleSelectors = [ 'div[data-cy="question-title"]', '.problem-title', '.challenge-title', 'h1', 'h2', 'h3' ];
          for (const selector of titleSelectors) {
              const element = document.querySelector(selector);
              if (element?.textContent) {
                  let title = element.textContent.trim().replace(/^\d+\.\s*/, '');
                  if (title) return title;
              }
          }
          const slug = this.getProblemSlug();
          if (slug && typeof slug === 'string') {
               return slug.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
          }
          return "Unknown Problem";
      } catch (err) { this.error("Error getting problem title:", err); return "Unknown Problem"; }
    }
  
    getPlatform() {
      const hostname = window.location.hostname;
      if (hostname.includes('leetcode.com')) return 'leetcode';
      if (hostname.includes('hackerrank.com')) return 'hackerrank';
      if (hostname.includes('codeforces.com')) return 'codeforces';
      this.log(`Platform detected: ${hostname}`);
      return hostname.replace(/\./g, '_');
    }
  
    /** Get current, validated session data, updating last activity */
    getSessionData() {
      const session = this.checkSession(); // Ensure session is valid or created
      if (session) {
          this.updateLastActivityTimestamp(session); // Update activity time on retrieval
          // *** Final check: ensure problemId and problemName are strings ***
          session.problemId = String(session.problemId || 'unknownID');
          session.problemName = String(session.problemName || 'unknownID');
          return session;
      } else {
          this.error("getSessionData failed to get or create a valid session.");
          // Return placeholder with string ID/Name
          const timestamp = Date.now();
          return {
               sessionId: `error_session_${timestamp}`, username: "error_user",
               problemSlug: "error_problem", platform: this.getPlatform(),
               createdAt: timestamp, lastActivity: timestamp, url: window.location.href,
               problemId: 'unknownID', problemName: 'unknownID' // Add required fields as strings
           };
      }
    }
  }
  
  console.log("SessionManager class defined.");
