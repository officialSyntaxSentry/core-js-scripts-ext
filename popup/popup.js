// // popup/popup.js

// document.addEventListener('DOMContentLoaded', function() {
//     // Get references to UI elements
//     const statusDiv = document.getElementById('status');
//     const sessionInfoDiv = document.getElementById('sessionInfo');
//     const statisticsDiv = document.getElementById('statistics');
//     const dashboardButton = document.getElementById('dashboardBtn');
//     const sessionInfoContainer = document.getElementById('sessionInfoContainer');
//     const messageBox = document.getElementById('messageBox');
//     const trackingIndicator = document.getElementById('trackingIndicator');
//     // Hide toggle button for simplicity for now
//     const toggleButton = document.getElementById('toggleTracking');
//     if(toggleButton) toggleButton.style.display = 'none';


//     // --- Target Site Matching ---
//     // Define supported URL patterns here
//     const targetPatterns = [
//         /leetcode\.com\/problems\//,
//         /hackerrank\.com\/challenges\//,
//         /codeforces\.com\/problemset\/problem\//,
//         /codeforces\.com\/contest\/\d+\/problem\//
//         // Add more patterns for other sites if needed
//     ];

//     function isTargetPage(url) {
//         if (!url) return false;
//         return targetPatterns.some(pattern => pattern.test(url));
//     }

//     // --- Update Popup UI ---
//     async function updateStatus() {
//         try {
//             // Get current tab info
//             const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

//             if (!tab || !tab.url) {
//                  // Handle cases where tab info isn't available (e.g., focus on DevTools)
//                  statusDiv.textContent = 'Cannot determine tab status';
//                  statusDiv.className = 'status-box status-inactive';
//                  sessionInfoContainer.classList.add('hidden');
//                  messageBox.classList.remove('hidden');
//                  messageBox.textContent = 'Could not get active tab information.';
//                  trackingIndicator.classList.add('hidden');
//                  return;
//             }

//             const onTargetPage = isTargetPage(tab.url);

//             // Get session data stored by SessionManager and potential stats
//             chrome.storage.local.get(['syntaxSentrySessionInfo', 'syntaxSentryStats'], function(data) {
//                 const error = chrome.runtime.lastError;
//                 if (error) {
//                     console.error("Popup: Error getting data from storage:", error);
//                     statusDiv.textContent = 'Error Reading Status';
//                     statusDiv.className = 'status-box status-inactive';
//                     messageBox.textContent = 'Could not read extension storage.';
//                     sessionInfoContainer.classList.add('hidden');
//                     messageBox.classList.remove('hidden');
//                     trackingIndicator.classList.add('hidden');
//                     return;
//                 }

//                 const session = data.syntaxSentrySessionInfo; // Session data from SessionManager
//                 const stats = data.syntaxSentryStats;     // Optional stats data

//                 // --- Update UI based on state ---
//                 if (onTargetPage && session) {
//                     // Active tracking on a supported page with a session
//                     statusDiv.textContent = 'Tracking Active';
//                     statusDiv.className = 'status-box status-active';
//                     sessionInfoContainer.classList.remove('hidden');
//                     messageBox.classList.add('hidden');
//                     trackingIndicator.classList.remove('hidden');

//                     // Display session details
//                     const problemDisplay = session.problemTitle || session.problemSlug || 'Loading...';
//                     const userDisplay = session.username || 'Loading...';
//                     const sessionDisplay = session.sessionId ? `...${session.sessionId.substring(session.sessionId.length - 12)}` : 'N/A'; // Show last part
//                     const lastActivityDate = session.lastActivity ? new Date(session.lastActivity).toLocaleTimeString() : 'N/A';

//                     sessionInfoDiv.innerHTML = `
//                         <p><strong>Problem:</strong> ${problemDisplay}</p>
//                         <p><strong>User:</strong> ${userDisplay}</p>
//                         <p style="font-size: 0.8em; word-break: break-all;"><strong>Session:</strong> ${sessionDisplay}</p>
//                         <p style="font-size: 0.8em;"><strong>Last Activity:</strong> ${lastActivityDate}</p>
//                     `;

//                 } else {
//                     // Either not on a target page, or no active session from SessionManager
//                     sessionInfoContainer.classList.add('hidden');
//                     messageBox.classList.remove('hidden');
//                     trackingIndicator.classList.add('hidden');

//                     if (onTargetPage) {
//                         // On target page, but no session data found in storage
//                         statusDiv.textContent = 'Inactive (No Session)';
//                         statusDiv.className = 'status-box status-inactive';
//                         messageBox.textContent = 'Waiting for tracking session to start on this page...';
//                     } else {
//                         // Not on a target page
//                         statusDiv.textContent = 'Inactive Page';
//                         statusDiv.className = 'status-box status-inactive';
//                         messageBox.textContent = 'Navigate to a supported problem page (LeetCode, HackerRank, etc.) to start tracking.';
//                     }
//                     sessionInfoDiv.innerHTML = ''; // Clear session details
//                 }

//                 // Display stats if available (independent of session)
//                 if (stats) {
//                     const lastStatUpdate = stats.lastActive ? new Date(stats.lastActive).toLocaleString() : 'N/A';
//                     statisticsDiv.innerHTML = `
//                         <p><strong>Events Tracked:</strong> ${stats.eventsTracked || 0}</p>
//                         <p><strong>Sessions Started:</strong> ${stats.sessionsCreated || 0}</p>
//                         <p><small>Stats Last Updated: ${lastStatUpdate}</small></p>
//                     `;
//                 } else {
//                     statisticsDiv.textContent = 'No overall statistics available yet.';
//                 }
//             });

//         } catch (error) {
//             console.error('Popup: Error updating status:', error);
//             statusDiv.textContent = 'Error Updating Status';
//             statusDiv.className = 'status-box status-inactive';
//             messageBox.textContent = 'An error occurred while updating the popup.';
//             sessionInfoContainer.classList.add('hidden');
//             messageBox.classList.remove('hidden');
//             trackingIndicator.classList.add('hidden');
//         }
//     }

//     // --- Event Listeners ---

//     // Dashboard button
//     if (dashboardButton) {
//         dashboardButton.addEventListener('click', function() {
//             // Use the URL from the config if possible, otherwise default
//             const dashboardUrl = window.syntaxSentryConfig?.api?.baseUrl
//                                ? `${window.syntaxSentryConfig.api.baseUrl}/dashboard`
//                                : 'https://extension-web-mu.vercel.app/dashboard'; // Fallback URL
//             chrome.tabs.create({ url: dashboardUrl });
//         });
//     } else {
//         console.error("Popup: Dashboard button not found.");
//     }

//     // --- Initialization ---

//     // Initial status update when popup opens
//     updateStatus();

//     // Optional: Update status periodically if popup stays open
//     const updateInterval = setInterval(updateStatus, 5000); // Update every 5 seconds

//     // Optional: Clear interval when popup closes (might not always work reliably)
//     // window.addEventListener('unload', () => {
//     //     if (updateInterval) clearInterval(updateInterval);
//     // });

// });





// popup/popup.js

document.addEventListener('DOMContentLoaded', function() {
    // Get references to UI elements
    const statusDiv = document.getElementById('status');
    const sessionInfoDiv = document.getElementById('sessionInfo');
    const statisticsDiv = document.getElementById('statistics');
    const dashboardButton = document.getElementById('dashboardBtn');
    const sessionInfoContainer = document.getElementById('sessionInfoContainer');
    const messageBox = document.getElementById('messageBox');
    const trackingIndicator = document.getElementById('trackingIndicator');
    // Hide toggle button for simplicity for now
    const toggleButton = document.getElementById('toggleTracking');
    if(toggleButton) toggleButton.style.display = 'none';


    // --- Target Site Matching ---
    // Define supported URL patterns here
    const targetPatterns = [
        /leetcode\.com\/problems\//,
        /hackerrank\.com\/challenges\//,
        /codeforces\.com\/problemset\/problem\//,
        /codeforces\.com\/contest\/\d+\/problem\//
        // Add more patterns for other sites if needed
    ];

    function isTargetPage(url) {
        if (!url) return false;
        return targetPatterns.some(pattern => pattern.test(url));
    }

    // --- Update Popup UI ---
    async function updateStatus() {
        try {
            // Get current tab info
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

            if (!tab || !tab.url) {
                 // Handle cases where tab info isn't available
                 statusDiv.textContent = 'Cannot determine tab status';
                 statusDiv.className = 'status-box status-inactive';
                 sessionInfoContainer.classList.add('hidden');
                 messageBox.classList.remove('hidden');
                 messageBox.textContent = 'Could not get active tab information.';
                 trackingIndicator.classList.add('hidden');
                 return;
            }

            const onTargetPage = isTargetPage(tab.url);

            // Get session data stored by SessionManager and potential stats
            chrome.storage.local.get(['syntaxSentrySessionInfo', 'syntaxSentryStats'], function(data) {
                const error = chrome.runtime.lastError;
                if (error) {
                    console.error("Popup: Error getting data from storage:", error);
                    statusDiv.textContent = 'Error Reading Status';
                    statusDiv.className = 'status-box status-inactive';
                    messageBox.textContent = 'Could not read extension storage.';
                    sessionInfoContainer.classList.add('hidden');
                    messageBox.classList.remove('hidden');
                    trackingIndicator.classList.add('hidden');
                    return;
                }

                const session = data.syntaxSentrySessionInfo; // Session data from SessionManager
                const stats = data.syntaxSentryStats;     // Optional stats data

                // --- Update UI based on state ---
                if (onTargetPage && session) {
                    // Active tracking on a supported page with a session
                    statusDiv.textContent = 'Tracking Active';
                    statusDiv.className = 'status-box status-active';
                    sessionInfoContainer.classList.remove('hidden');
                    messageBox.classList.add('hidden');
                    trackingIndicator.classList.remove('hidden');

                    // Display session details
                    // Using problemTitle primarily, falling back to problemName/problemId if needed
                    const problemDisplay = session.problemTitle || session.problemName || session.problemId || 'Loading...';
                    const userDisplay = session.username || 'Loading...';
                    const sessionDisplay = session.sessionId ? `...${session.sessionId.substring(session.sessionId.length - 12)}` : 'N/A'; // Show last part
                    const lastActivityDate = session.lastActivity ? new Date(session.lastActivity).toLocaleTimeString() : 'N/A';

                    sessionInfoDiv.innerHTML = `
                        <p><strong>Problem:</strong> ${problemDisplay}</p>
                        <p><strong>User:</strong> ${userDisplay}</p>
                        <p style="font-size: 0.8em; word-break: break-all;"><strong>Session:</strong> ${sessionDisplay}</p>
                        <p style="font-size: 0.8em;"><strong>Last Activity:</strong> ${lastActivityDate}</p>
                    `;

                } else {
                    // Either not on a target page, or no active session from SessionManager
                    sessionInfoContainer.classList.add('hidden');
                    messageBox.classList.remove('hidden');
                    trackingIndicator.classList.add('hidden');

                    if (onTargetPage) {
                        // On target page, but no session data found in storage
                        statusDiv.textContent = 'Inactive (No Session)';
                        statusDiv.className = 'status-box status-inactive';
                        messageBox.textContent = 'Waiting for tracking session to start on this page...';
                    } else {
                        // Not on a target page
                        statusDiv.textContent = 'Inactive Page';
                        statusDiv.className = 'status-box status-inactive';
                        messageBox.textContent = 'Navigate to a supported problem page (LeetCode, HackerRank, etc.) to start tracking.';
                    }
                    sessionInfoDiv.innerHTML = ''; // Clear session details
                }

                // Display stats if available (independent of session)
                if (stats) {
                    const lastStatUpdate = stats.lastActive ? new Date(stats.lastActive).toLocaleString() : 'N/A';
                    statisticsDiv.innerHTML = `
                        <p><strong>Events Tracked:</strong> ${stats.eventsTracked || 0}</p>
                        <p><strong>Sessions Started:</strong> ${stats.sessionsCreated || 0}</p>
                        <p><small>Stats Last Updated: ${lastStatUpdate}</small></p>
                    `;
                } else {
                    statisticsDiv.textContent = 'No overall statistics available yet.';
                }
            });

        } catch (error) {
            console.error('Popup: Error updating status:', error);
            statusDiv.textContent = 'Error Updating Status';
            statusDiv.className = 'status-box status-inactive';
            messageBox.textContent = 'An error occurred while updating the popup.';
            sessionInfoContainer.classList.add('hidden');
            messageBox.classList.remove('hidden');
            trackingIndicator.classList.add('hidden');
        }
    }

    // --- Event Listeners ---

    // Dashboard button
    if (dashboardButton) {
        dashboardButton.addEventListener('click', function() {
            // Attempt to read config from storage if content script isn't directly accessible
            chrome.storage.local.get('syntaxSentryConfig', (result) => {
                const storedConfig = result.syntaxSentryConfig;
                const baseUrl = storedConfig?.api?.baseUrl || 'https://extension-web-mu.vercel.app'; // Default fallback
                const dashboardUrl = `${baseUrl}/dashboard`;
                chrome.tabs.create({ url: dashboardUrl });
            });
        });
    } else {
        console.error("Popup: Dashboard button not found.");
    }

    // --- Initialization ---

    // Initial status update when popup opens
    updateStatus();

    // Optional: Update status periodically if popup stays open
    const updateInterval = setInterval(updateStatus, 5000); // Update every 5 seconds

});