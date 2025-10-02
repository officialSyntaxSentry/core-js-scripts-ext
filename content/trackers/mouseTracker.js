// content/trackers/mouseTracker.js

class MouseMovementTracker {
    constructor(config, apiService, sessionManager) {
      this.config = config.tracking.mouseMovement || { enabled: false };
      this.apiService = apiService;
      this.sessionManager = sessionManager;
  
      this.movementSinceLastSend = 0;
      this.totalDistanceSession = 0;
      this.lastX = null;
      this.lastY = null;
      this.moveCount = 0;
      this.boundTrackMovement = this.trackMovement.bind(this);
      this.log("Instance created.");
    }
  
    log(...args) {
      if (window.syntaxSentryConfig?.debug) {
        console.log("[Syntax Sentry MouseTracker]", ...args);
      }
    }
    error(...args) {
      console.error("[Syntax Sentry MouseTracker Error]", ...args);
    }
  
    init() {
      if (!this.config.enabled) {
        this.log("Disabled via configuration.");
        return;
      }
      this.log(`Initializing with threshold ${this.config.threshold}px, sample rate ${this.config.sampleRate}...`);
      document.addEventListener('mousemove', this.boundTrackMovement, { passive: true }); // Use passive for performance
      this.log("Initialized.");
    }
  
    trackMovement(event) {
      // Apply sampling
      this.moveCount++;
      if (this.moveCount % this.config.sampleRate !== 0) {
        return;
      }
  
      // Initialize first position or handle browser window focus loss/gain
      if (this.lastX === null || this.lastY === null || event.buttons !== 1) { // Also reset if mouse button isn't pressed? Or track all movement? Current: track all.
          this.lastX = event.clientX;
          this.lastY = event.clientY;
          return;
      }
  
      const currentX = event.clientX;
      const currentY = event.clientY;
  
      // Calculate distance moved since last tracked point
      const dx = currentX - this.lastX;
      const dy = currentY - this.lastY;
      const distance = Math.sqrt(dx * dx + dy * dy);
  
      // Update distances
      this.movementSinceLastSend += distance;
      this.totalDistanceSession += distance;
  
      // Update last known position
      this.lastX = currentX;
      this.lastY = currentY;
  
      // If threshold reached, send event
      if (this.movementSinceLastSend >= this.config.threshold) {
        this.log(`Threshold (${this.config.threshold}px) reached. Current movement: ${this.movementSinceLastSend.toFixed(0)}px`);
        const elementUnderCursor = document.elementFromPoint(currentX, currentY);
        this.sendMovementEvent({
          distance: this.movementSinceLastSend,
          totalDistance: this.totalDistanceSession,
          x: currentX,
          y: currentY,
          targetElementType: elementUnderCursor ? elementUnderCursor.tagName.toLowerCase() : 'unknown',
          targetElementId: elementUnderCursor ? elementUnderCursor.id || null : null,
          targetElementClass: elementUnderCursor ? elementUnderCursor.className || null : null,
          viewportWidth: window.innerWidth,
          viewportHeight: window.innerHeight
        });
        this.movementSinceLastSend = 0; // Reset counter for the next threshold
      }
    }
  
    sendMovementEvent(details) {
      this.log("Attempting to send mouse movement event...");
      try {
          const sessionData = this.sessionManager.getSessionData();
          if (!sessionData) {
              this.error("Failed to get session data for mouse event.");
              return;
          }
          this.apiService.sendActivity({
              eventType: "mouse_movement",
              details: details || {},
              url: window.location.href,
              ...sessionData
          }).then(() => {
              this.log("Mouse movement event sent.");
          }).catch(err => {
              this.error("API Error sending mouse movement event:", err);
          });
      } catch(err) {
           this.error("Error preparing/sending mouse movement event:", err);
      }
    }
  
    cleanup() {
      this.log("Cleaning up...");
      document.removeEventListener('mousemove', this.boundTrackMovement);
      // Send final accumulated distance if any significant movement occurred?
      // Or rely on session_ended event from orchestrator which includes total distance.
      this.log(`Cleanup complete. Total distance tracked: ${this.totalDistanceSession.toFixed(0)}px`);
    }
  
    getStats() {
      return { totalMouseDistance: this.totalDistanceSession };
    }
  }
  
  console.log("MouseMovementTracker class defined.");