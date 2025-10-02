// content/trackers/submissionTracker.js

class SubmissionTracker {
    constructor(config, apiService, sessionManager) {
      this.config = config.tracking.submission || { enabled: false };
      this.apiService = apiService;
      this.sessionManager = sessionManager;
      this.submissionObserver = null;
      this.isSubmitting = false; // Flag to avoid rapid multiple detections
      this.lastSentStatus = null; // Prevent sending duplicates for the same final status
  
      // Bind methods
      this.boundHandlePotentialSubmission = this.handlePotentialSubmission.bind(this);
      this.boundObserverCallback = this.observerCallback.bind(this);
  
      this.log("Instance created.");
    }
  
    log(...args) {
      if (window.syntaxSentryConfig?.debug) {
        console.log("[Syntax Sentry SubmissionTracker]", ...args);
      }
    }
    error(...args) {
      console.error("[Syntax Sentry SubmissionTracker Error]", ...args);
    }
  
  
    init() {
      if (!this.config.enabled) {
        this.log("Disabled via configuration.");
        return;
      }
      this.log("Initializing...");
      this.setupSubmissionTracking();
      this.log("Initialized.");
    }
  
    setupSubmissionTracking() {
      this.log("Setting up submission listeners and observer...");
  
      // 1. Listen for Submit Button Clicks (common patterns)
      // Use capture phase to potentially catch clicks earlier if needed
      document.addEventListener('click', this.boundHandlePotentialSubmission, true);
  
      // 2. Use MutationObserver to Watch for Result Changes
      // Observe body or a more specific container if possible (e.g., '#submission-app', '.result-container')
      const observerTargetNode = document.body;
      if (!observerTargetNode) {
          this.error("Cannot set up submission observer: Body element not found?");
          return;
      }
  
      this.submissionObserver = new MutationObserver(this.boundObserverCallback);
  
      this.log("Starting submission MutationObserver.");
      this.submissionObserver.observe(observerTargetNode, {
        childList: true, // Watch for nodes being added/removed (like result panels)
        subtree: true,   // Watch descendants
        characterData: true // Watch for text changes (like "Pending" -> "Accepted")
        // Consider adding attributes: true and attributeFilter: ['class', 'style'] if status changes via class/style
      });
  
      this.log("Submission tracking setup complete.");
    }
  
    // --- Event Handlers ---
  
    handlePotentialSubmission(event) {
        // Check common submit button attributes/text - ADD MORE SELECTORS FOR OTHER PLATFORMS
        const submitButtonSelectors = [
            '[data-cy="submit-code-btn"]', // LeetCode
            'button[type="submit"]',
            'button[class*="submit"]',
            'button:has(span > svg[viewBox="0 0 24 24"])', // LeetCode's run/submit icons sometimes
            // Add selectors for HackerRank, Codeforces etc.
            '.hr-monaco-submit-button', // HackerRank guess
            '.submit[value="Submit"]' // Codeforces guess
        ];
  
        const clickedButton = event.target.closest(submitButtonSelectors.join(', '));
  
        if (clickedButton) {
            // Basic check for button text if no specific attribute matches
            const buttonText = clickedButton.textContent?.toLowerCase() || "";
            if (buttonText.includes('submit') || buttonText.includes('run code') || buttonText.includes('run')) {
                this.log("Potential submission/run button clicked!");
                this.isSubmitting = true;
                this.lastSentStatus = null; // Reset last status on new submission attempt
                // Don't call handleSubmission directly. Observer should catch result.
                // Set a timeout as a fallback in case the observer misses the final state quickly
                setTimeout(() => {
                     if(this.isSubmitting) { // Only check if still considered submitting
                         this.log("Fallback check triggered after button click.");
                         this.checkForSubmissionResult();
                     }
                }, 5000); // Check after 5 seconds
            }
        }
    }
  
    observerCallback(mutations) {
        // Only check if we think a submission might be in progress
        if (!this.isSubmitting) {
            return;
        }
  
        let potentiallyRelevantChange = false;
        for (const mutation of mutations) {
             // If result-related nodes were added, or text changed significantly
             if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                 // Check if added nodes contain status keywords
                 for(const node of mutation.addedNodes) {
                     if(node.textContent?.match(/Accepted|Wrong Answer|Time Limit|Runtime Error|Compile Error|Memory Limit|Judging|Pending|Finished/i)) {
                         potentiallyRelevantChange = true;
                         break;
                     }
                 }
             }
             if (mutation.type === 'characterData') {
                  // Check if the text content itself looks like a status
                 if (mutation.target.textContent?.match(/Accepted|Wrong Answer|Time Limit|Runtime Error|Compile Error|Memory Limit|Judging|Pending|Finished/i)) {
                     potentiallyRelevantChange = true;
                 }
             }
            // Add checks for attribute mutations if needed
  
            if(potentiallyRelevantChange) break; // No need to check other mutations
        }
  
        if (potentiallyRelevantChange) {
            // Debounce slightly - wait a short moment for DOM to stabilize after change
            setTimeout(() => {
               if (this.isSubmitting) { // Double check flag
                   this.log("Potentially relevant DOM change detected, checking for result...");
                   this.checkForSubmissionResult();
               }
            }, 300); // 300ms debounce
        }
    }
  
    // --- Core Logic ---
  
    checkForSubmissionResult() {
      this.log("Checking for submission result...");
      try {
        // Look for submission result elements - ADD MORE SELECTORS PER PLATFORM
        const resultSelectors = [
            // LeetCode New/Common
            '[data-e2e-locator="submission-result"]',
            'span[class*="text-success"]', // Green text for Accepted
            'span[class*="text-danger"]', // Red text for errors
            'div[class*="success"]',      // Divs with success class
            'div[class*="error"]',       // Divs with error class
            // HackerRank (Guess)
            '.submission-status',
            // Codeforces (Guess)
            'span.verdict-accepted',
            'span.verdict-rejected',
            'span.verdict-waiting',
            // Generic
            '#submission_result',
            '[class*="submission-status"]',
            '[class*="verdict"]'
        ];
        let submissionResultElement = null;
        let statusText = null;
  
        for (const selector of resultSelectors) {
          submissionResultElement = document.querySelector(selector);
          if (submissionResultElement?.textContent) {
              statusText = submissionResultElement.textContent.trim();
              // Basic normalization
              if (statusText.toLowerCase().includes('accepted') || statusText.toLowerCase().includes('success')) statusText = 'Accepted';
              else if (statusText.toLowerCase().includes('wrong')) statusText = 'Wrong Answer';
              else if (statusText.toLowerCase().includes('time limit')) statusText = 'Time Limit Exceeded';
              else if (statusText.toLowerCase().includes('runtime error')) statusText = 'Runtime Error';
              else if (statusText.toLowerCase().includes('compile error')) statusText = 'Compile Error';
              else if (statusText.toLowerCase().includes('memory limit')) statusText = 'Memory Limit Exceeded';
              // Ignore intermediate states for sending event
              if (!statusText.match(/Judging|Pending|Running|Compiling|Queued|Submitting/i)) {
                   this.log(`Found potential final status "${statusText}" via selector "${selector}"`);
                   break; // Found a likely final status
              } else {
                   this.log(`Found intermediate status "${statusText}" via selector "${selector}". Waiting...`);
                   statusText = null; // Reset status if intermediate
              }
          }
        }
  
        if (!statusText) {
          this.log("No final submission status element found yet.");
          return; // Keep isSubmitting = true, wait for more changes or timeout
        }
  
        // Prevent sending duplicate final statuses for the same submission attempt
        if (statusText === this.lastSentStatus) {
             this.log(`Status "${statusText}" already sent for this submission attempt. Ignoring.`);
             this.isSubmitting = false; // We got a final status, stop checking until next click
             return;
        }
  
        this.log(`Final submission status detected: ${statusText}`);
        this.isSubmitting = false; // Submission attempt concluded
        this.lastSentStatus = statusText; // Record what we're sending
  
        const code = this.getEditorContent();
        const language = this.getSubmissionLanguage();
  
        this.log("Preparing submission event:", { status: statusText, language, codePreview: code ? code.substring(0, 50) + "..." : "N/A" });
  
        // Send the event
        try {
          const sessionData = this.sessionManager.getSessionData();
          if (!sessionData) {
              this.error("Failed to get session data for submission event.");
              return;
          }
          this.apiService.sendActivity({
              eventType: 'submission',
              code: code ?? "Unavailable", // Use nullish coalescing
              status: statusText,
              language: language || "unknown",
              url: window.location.href,
              // Add any other relevant details if parsable (execution time, memory)
              // executionTime: this.findExecutionTime(),
              // memoryUsage: this.findMemoryUsage()
              ...sessionData
          }).then(() => {
              this.log("Submission event sent successfully.");
          }).catch(err => {
              this.error("API Error sending submission event:", err);
              // If sending fails, should we reset lastSentStatus to allow retry on next DOM change?
              // this.lastSentStatus = null; // Maybe? Depends on desired retry behavior.
          });
        } catch(err) {
            this.error("Error preparing/sending submission event:", err);
        }
  
      } catch (err) {
        this.error("Error checking for submission result:", err);
        this.isSubmitting = false; // Reset flag on error
      }
    }
  
    // --- Helper Methods for Content/Language Extraction ---
  
    getEditorContent() {
      this.log("Attempting to get editor content...");
      try {
          // 1. Monaco Editor API (Most reliable if available)
          // Check if monaco exists and has the expected methods
          if (typeof window.monaco !== 'undefined' && typeof window.monaco.editor?.getModels === 'function') {
              const models = window.monaco.editor.getModels();
              if (models && models.length > 0) {
                  // Prefer the model associated with the visible editor if possible
                  const activeEditorElement = document.querySelector('.monaco-editor'); // Find the DOM element
                   let activeModel = models.find(m => m.uri.toString() === activeEditorElement?.dataset?.uri) || // Check URI association
                                    models.find(m => !m.isReadOnly()) || // Find first editable
                                    models[0]; // Fallback to first model
  
                  if (activeModel && typeof activeModel.getValue === 'function') {
                      this.log("Editor content found via Monaco API.");
                      return activeModel.getValue();
                  }
              }
          }
  
          // 2. CodeMirror Instance (Often attached to the DOM element)
          const codeMirrorElement = document.querySelector('.CodeMirror');
          if (codeMirrorElement && codeMirrorElement.CodeMirror && typeof codeMirrorElement.CodeMirror.getValue === 'function') {
              this.log("Editor content found via CodeMirror instance.");
              return codeMirrorElement.CodeMirror.getValue();
          }
  
          // 3. Ace Editor Instance (Requires Ace library on window)
          const aceEditorElement = document.querySelector('.ace_editor');
          if (aceEditorElement && typeof window.ace !== 'undefined') {
              try {
                  const editor = window.ace.edit(aceEditorElement);
                  if (editor && typeof editor.getValue === 'function') {
                       this.log("Editor content found via Ace Editor instance.");
                       return editor.getValue();
                  }
              } catch (aceErr) {
                  this.log("Ace editor element found, but failed to get instance/value:", aceErr.message);
              }
          }
  
          // 4. Fallback to common textarea selectors
          const textareaSelectors = [
              'textarea[class*="inputarea"]', // LeetCode common
              'textarea[aria-label*="editor"]',
              'textarea[aria-label*="code"]',
              'textarea.monaco-mouse-cursor-text' // Monaco internal textarea might hold content
          ];
          for (const selector of textareaSelectors) {
               const textarea = document.querySelector(selector);
               if (textarea?.value) {
                   this.log(`Editor content found via textarea selector: ${selector}`);
                   return textarea.value;
               }
          }
  
          // 5. Last resort: specific contenteditable divs (less reliable)
          // const contentEditable = document.querySelector('div[role="textbox"][contenteditable="true"]');
          // if(contentEditable?.textContent) return contentEditable.textContent;
  
  
          this.log("Could not find editor content via known methods.");
          return null; // Indicate failure to find content
      } catch (err) {
        this.error("Error getting editor content:", err);
        return null;
      }
    }
  
    getSubmissionLanguage() {
      this.log("Getting submission language...");
      try {
          // 1. LeetCode specific selectors (Inspect element to confirm)
          let langElement = document.querySelector('[data-cy="lang-select"] button > div > div') || // New UI?
                            document.querySelector('button[id^="headlessui-listbox-button"] > span'); // Another pattern
  
          if (langElement?.textContent) {
              this.log("Language found via LeetCode selector:", langElement.textContent.trim());
              return langElement.textContent.trim();
          }
  
          // 2. Common UI library selectors (Ant Design, Material UI etc.)
          // These need adjustment based on the specific library used by the site
          langElement = document.querySelector('.ant-select-selection-item[title]') || // Ant Design Select
                        document.querySelector('.Select-value-label'); // React-select?
  
          if (langElement?.textContent || langElement?.title) {
               const lang = (langElement.textContent || langElement.title).trim();
               if(lang) {
                   this.log("Language found via common UI selector:", lang);
                   return lang;
               }
          }
  
          // 3. Look for elements with "language" in their attributes
          langElement = document.querySelector('[class*="language-select"] .selected-value') ||
                        document.querySelector('div[class*="language"] > span'); // Generic spans
  
          if (langElement?.textContent) {
               const lang = langElement.textContent.trim();
               if(lang) {
                   this.log("Language found via class/attribute search:", lang);
                   return lang;
               }
          }
  
  
          // 4. Check CodeMirror/Ace mode if editor found
          const codeMirrorElement = document.querySelector('.CodeMirror');
          if (codeMirrorElement?.CodeMirror?.getMode()?.name) {
              const lang = codeMirrorElement.CodeMirror.getMode().name;
               this.log("Language found via CodeMirror mode:", lang);
              return lang;
          }
          // Add similar check for Ace mode if possible
  
          this.log("Submission language not found via common methods.");
          return null; // Return null if not found
      } catch (err) {
        this.error("Error getting submission language:", err);
        return null;
      }
    }
  
  
    // --- Cleanup ---
  
    cleanup() {
      this.log("Cleaning up...");
      document.removeEventListener('click', this.boundHandlePotentialSubmission, true);
      if (this.submissionObserver) {
        this.submissionObserver.disconnect();
        this.submissionObserver = null;
        this.log("Submission observer disconnected.");
      }
      this.log("Cleanup complete.");
    }
  
    // No specific stats to return usually, relies on event sending.
    // getStats() { return {}; }
  }
  
  console.log("SubmissionTracker class defined.");