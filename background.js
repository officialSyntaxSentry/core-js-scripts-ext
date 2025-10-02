// background.js

/**
 * Background service worker for Syntax Sentry Chrome Extension
 * Handles tab switching and messaging between components
 */

console.log("Loading background service worker...");

// Keep track of the last active tab
let lastActiveTabId = null;
let lastActiveTabUrl = null;
let lastActiveTabTitle = null;

console.log("Background: Initialized tab tracking variables");

// Initialize when the extension starts
chrome.runtime.onInstalled.addListener(() => {
    console.log("Syntax Sentry: Background service worker installed");
    console.log("Background: Starting tab tracking initialization");
    initializeTabTracking();
    console.log("Background: Tab tracking initialization requested");
});

// Initialize tab tracking
async function initializeTabTracking() {
    console.log("Background: Inside initializeTabTracking function");
    try {
        console.log("Background: Querying for active tab");
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
        console.log("Background: Active tab query result:", activeTab);
        
        if (activeTab) {
            lastActiveTabId = activeTab.id;
            lastActiveTabUrl = activeTab.url;
            lastActiveTabTitle = activeTab.title;
            console.log("Background: Initial tab tracking state set:", {
                id: lastActiveTabId,
                url: lastActiveTabUrl,
                title: lastActiveTabTitle
            });
        } else {
            console.warn("Background: No active tab found during initialization");
        }
    } catch (err) {
        console.error("Background: Error initializing tab tracking:", err);
        console.error("Background: Error details:", { message: err.message, stack: err.stack });
    }
    console.log("Background: Tab tracking initialization completed");
}

// Listen for tab activation changes
console.log("Background: Setting up tab activation listener");
chrome.tabs.onActivated.addListener(async (activeInfo) => {
    console.log("Background: Tab activated event received", activeInfo);
    try {
        console.log("Background: Getting tab details for tab ID:", activeInfo.tabId);
        const newTab = await chrome.tabs.get(activeInfo.tabId);
        console.log("Background: New active tab details:", { id: newTab.id, url: newTab.url, title: newTab.title });
        
        // If we have a previous tab, track the switch
        if (lastActiveTabId && lastActiveTabUrl) {
            console.log("Background: Previous tab data exists, tracking switch");
            // Create the tab switch data
            console.log("Background: Creating tab switch data");
            const switchData = {
                fromUrl: lastActiveTabUrl,
                fromTitle: lastActiveTabTitle,
                toUrl: newTab.url,
                toTitle: newTab.title,
                timestamp: Date.now()
            };
            console.log("Background: Tab switch data created:", switchData);

            // Send TAB_ACTIVATED event to the previous tab (tab switch out)
            console.log("Background: Sending TAB_DEACTIVATED to previous tab ID:", lastActiveTabId);
            try {
                await chrome.tabs.sendMessage(lastActiveTabId, {
                    type: 'TAB_DEACTIVATED',
                    data: switchData
                });
                console.log("Background: TAB_DEACTIVATED message sent successfully to previous tab");
            } catch (err) {
                // Ignore expected errors for tabs without content script
                if (!err.message.includes("receiving end does not exist")) {
                    console.error("Background: Error sending to previous tab:", err);
                    console.error("Background: Error details:", { message: err.message, stack: err.stack });
                } else {
                    console.log("Background: Previous tab has no content script, expected error");
                }
            }

            // Send TAB_ACTIVATED event to the new tab (tab switch in)
            console.log("Background: Sending TAB_ACTIVATED to new tab ID:", newTab.id);
            try {
                await chrome.tabs.sendMessage(newTab.id, {
                    type: 'TAB_ACTIVATED',
                    data: switchData
                });
                console.log("Background: TAB_ACTIVATED message sent successfully to new tab");
            } catch (err) {
                // Ignore expected errors for tabs without content script
                if (!err.message.includes("receiving end does not exist")) {
                    console.error("Background: Error sending to new tab:", err);
                    console.error("Background: Error details:", { message: err.message, stack: err.stack });
                } else {
                    console.log("Background: New tab has no content script, expected error");
                }
            }

            console.log("Background: Tab activation event complete:", {
                from: lastActiveTabUrl,
                to: newTab.url,
                fromTitle: lastActiveTabTitle,
                toTitle: newTab.title,
                timestamp: switchData.timestamp
            });
        } else {
            console.log("Background: No previous tab data, skipping switch tracking");
        }

        // Update last active tab info
        console.log("Background: Updating last active tab info");
        lastActiveTabId = newTab.id;
        lastActiveTabUrl = newTab.url;
        lastActiveTabTitle = newTab.title;
        console.log("Background: Last active tab info updated to:", {
            id: lastActiveTabId,
            url: lastActiveTabUrl,
            title: lastActiveTabTitle
        });

    } catch (err) {
        console.error("Background: Error handling tab activation:", err);
        console.error("Background: Error details:", { message: err.message, stack: err.stack });
    }
    console.log("Background: Tab activation handler completed");
});

// Listen for tab updates (URL changes within the same tab)
console.log("Background: Setting up tab update listener");
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
    console.log("Background: Tab updated event received", { tabId, changeInfo, tabUrl: tab.url });
    if (changeInfo.status === 'complete' && tab.url) {
        console.log("Background: Tab load complete with URL, processing URL change");
        // Track URL changes for any tab, not just the active one
        try {
            console.log("Background: Creating URL change data for tab ID:", tabId);
            // Create the URL change data
            const urlChangeData = {
                fromUrl: lastActiveTabUrl || 'unknown',
                fromTitle: lastActiveTabTitle || 'unknown',
                toUrl: tab.url,
                toTitle: tab.title,
                timestamp: Date.now()
            };
            console.log("Background: URL change data created:", urlChangeData);

            // Only send to the tab that had the URL change
            console.log("Background: Sending URL_CHANGED_IN_TAB to tab ID:", tabId);
            try {
                await chrome.tabs.sendMessage(tabId, {
                    type: 'URL_CHANGED_IN_TAB',
                    data: urlChangeData
                });
                console.log("Background: URL_CHANGED_IN_TAB message sent successfully");
            } catch (err) {
                if (!err.message.includes("receiving end does not exist")) {
                    console.error("Background: Error sending URL change to tab:", err);
                    console.error("Background: Error details:", { message: err.message, stack: err.stack });
                } else {
                    console.log("Background: Tab has no content script, expected error");
                }
            }

            console.log("Background: URL change event processed:", urlChangeData);

            // Update last active tab info if this is the active tab
            if (tabId === lastActiveTabId) {
                console.log("Background: Updated tab is the active tab, updating last active tab info");
                lastActiveTabUrl = tab.url;
                lastActiveTabTitle = tab.title;
                console.log("Background: Last active tab info updated to:", {
                    url: lastActiveTabUrl,
                    title: lastActiveTabTitle
                });
            } else {
                console.log("Background: Updated tab is not the active tab, no state change needed");
            }
        } catch (err) {
            console.error("Background: Error handling URL change:", err);
            console.error("Background: Error details:", { message: err.message, stack: err.stack });
        }
        console.log("Background: URL change handler completed");
    } else {
        console.log("Background: Tab update event ignored - not complete or no URL");
    }
});

// Window focus change handler
console.log("Background: Setting up window focus change listener");
chrome.windows.onFocusChanged.addListener(async (windowId) => {
    console.log("Background: Window focus changed event received, window ID:", windowId);
    if (windowId === chrome.windows.WINDOW_ID_NONE) {
        console.log("Background: Window lost focus (WINDOW_ID_NONE)");
        // Window lost focus - send WINDOW_BLURRED event
        if (lastActiveTabId && lastActiveTabUrl) {
            console.log("Background: Preparing WINDOW_BLURRED event for last active tab ID:", lastActiveTabId);
            const windowBlurData = {
                fromUrl: lastActiveTabUrl,
                fromTitle: lastActiveTabTitle,
                toUrl: 'external_application',
                toTitle: 'External Application',
                timestamp: Date.now()
            };
            console.log("Background: Window blur data created:", windowBlurData);

            // Send to last active tab
            console.log("Background: Sending WINDOW_BLURRED to last active tab ID:", lastActiveTabId);
            try {
                await chrome.tabs.sendMessage(lastActiveTabId, {
                    type: 'WINDOW_BLURRED',
                    data: windowBlurData
                });
                console.log("Background: WINDOW_BLURRED message sent successfully");
            } catch (err) {
                if (!err.message.includes("receiving end does not exist")) {
                    console.error("Background: Error sending window blur message:", err);
                    console.error("Background: Error details:", { message: err.message, stack: err.stack });
                } else {
                    console.log("Background: Last active tab has no content script, expected error");
                }
            }
            console.log("Background: Window blur event processing completed");
        }
    } else {
        // Window gained focus - send WINDOW_FOCUSED event
        console.log("Background: Window gained focus, window ID:", windowId);
        try {
            console.log("Background: Querying for active tab in window ID:", windowId);
            const [tab] = await chrome.tabs.query({ active: true, windowId });
            console.log("Background: Active tab query result:", tab ? { id: tab.id, url: tab.url, title: tab.title } : "No tab found");
            if (tab) {
                console.log("Background: Preparing WINDOW_FOCUSED event for tab ID:", tab.id);
                const windowFocusData = {
                    fromUrl: 'external_application',
                    fromTitle: 'External Application',
                    toUrl: tab.url,
                    toTitle: tab.title,
                    timestamp: Date.now()
                };
                console.log("Background: Window focus data created:", windowFocusData);

                // Send to the newly focused tab
                console.log("Background: Sending WINDOW_FOCUSED to tab ID:", tab.id);
                try {
                    await chrome.tabs.sendMessage(tab.id, {
                        type: 'WINDOW_FOCUSED',
                        data: windowFocusData
                    });
                    console.log("Background: WINDOW_FOCUSED message sent successfully");
                } catch (err) {
                    if (!err.message.includes("receiving end does not exist")) {
                        console.error("Background: Error sending window focus message:", err);
                        console.error("Background: Error details:", { message: err.message, stack: err.stack });
                    } else {
                        console.log("Background: Focused tab has no content script, expected error");
                    }
                }

                // Update last active tab info
                console.log("Background: Updating last active tab info after window focus");
                lastActiveTabId = tab.id;
                lastActiveTabUrl = tab.url;
                lastActiveTabTitle = tab.title;
                console.log("Background: Last active tab info updated to:", {
                    id: lastActiveTabId,
                    url: lastActiveTabUrl,
                    title: lastActiveTabTitle
                });
                console.log("Background: Window focus event processing completed");
            } else {
                console.warn("Background: No active tab found in focused window");
            }
        } catch (err) {
            console.error("Background: Error handling window focus:", err);
            console.error("Background: Error details:", { message: err.message, stack: err.stack });
        }
    }
    console.log("Background: Window focus change handler completed");
});