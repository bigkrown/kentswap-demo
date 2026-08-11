// // Global variables and configuration
// let lastRenderedMessageId = 0;
// let isLoadingChatHistory = false;

// // Initialize chat when page loads
// document.addEventListener('DOMContentLoaded', function() {
//     // User ID detection logic
//     detectUserId();
//     initializeChat();
// });

// // Find user ID from various sources
// function detectUserId() {
//     if (!window.currentUserId) {
//         // Try to get user ID from page element
//         const userIdElement = document.getElementById('current-user-id');
//         if (userIdElement && userIdElement.value) {
//             window.currentUserId = userIdElement.value;
//         } else {
//             // Try extracting from profile link
//             const profileLink = document.querySelector('a[href*="mykentswap/profile"]');
//             if (profileLink) {
//                 const urlParts = profileLink.getAttribute('href').split('/');
//                 const potentialId = urlParts[urlParts.length - 1];
//                 if (!isNaN(potentialId)) {
//                     window.currentUserId = potentialId;
//                 }
//             }
//         }
//     }
// }

// // Main chat initialization function
// function initializeChat() {
//     // Check for stored contact info
//     handleStoredContactInfo();
    
//     // Try to get user ID from page if not available yet
//     if (!window.currentUserId) {
//         findUserIdFromPage();
//         return;
//     }
    
//     // Initialize chat with user ID
//     proceedWithChatInit();
// }

// // Handle any stored contact info from localStorage
// function handleStoredContactInfo() {
//     const storedContactInfoString = localStorage.getItem('kentswap_contact_info');
//     if (storedContactInfoString) {
//         try {
//             const storedContactInfo = JSON.parse(storedContactInfoString);
//             localStorage.removeItem('kentswap_contact_info');
            
//             if (window.currentUserId) {
//                 forceAddContact(storedContactInfo);
//                 return true;
//             } else {
//                 window.pendingContactInfo = storedContactInfo;
//             }
//         } catch (e) {
//             console.error("Error parsing stored contact info:", e);
//         }
//     }
//     return false;
// }

// // Try to extract user ID from page elements
// function findUserIdFromPage() {
//     const displayNameElements = document.querySelectorAll('h6');
//     let foundEmail = null;
    
//     displayNameElements.forEach(el => {
//         if (el.textContent.includes("Hello,")) {
//             const parent = el.parentElement;
//             if (parent) {
//                 const emailEl = parent.querySelector('p');
//                 if (emailEl && emailEl.textContent.includes('@')) {
//                     foundEmail = emailEl.textContent.trim();
//                 }
//             }
//         }
//     });
    
//     // Get user ID from email
//     if (foundEmail) {
//         fetchUserIdFromEmail(foundEmail);
//     } else {
//         showAuthError("No email found, cannot determine user ID");
//     }
// }

// // Get user ID from email via API
// function fetchUserIdFromEmail(email) {
//     fetch(`${window.baseUrl}/mykentswap/message/getUserId?email=${encodeURIComponent(email)}`)
//         .then(response => {
//             if (!response.ok) {
//                 throw new Error(`HTTP error! status: ${response.status}`);
//             }
//             return response.json();
//         })
//         .then(data => {
//             if (data.status === 'success') {
//                 window.currentUserId = data.user_id;
                
//                 if (window.pendingContactInfo) {
//                     forceAddContact(window.pendingContactInfo);
//                     window.pendingContactInfo = null;
//                 } else {
//                     proceedWithChatInit();
//                 }
//             } else {
//                 showAuthError("Could not determine your user ID. Please try refreshing the page or logging in again.");
//             }
//         })
//         .catch(error => {
//             console.error("Error getting user ID:", error);
//             showAuthError("Error connecting to server. Please try again later.");
//         });
// }

// // Show authentication error
// function showAuthError(message) {
//     document.getElementById('user-list-container').innerHTML = 
//         `<div class="auth-error">${message}</div>`;
//     document.getElementById('chat-messages').innerHTML = 
//         '<div class="no-messages">Unable to load messages - authentication issue</div>';
// }

// // Load specific contact or all contacts
// function proceedWithChatInit() {
//     const urlParams = new URLSearchParams(window.location.search);
//     const contactUserId = urlParams.get('contact_user_id');
    
//     if (contactUserId) {
//         loadContactUser(contactUserId);
//     } else {
//         loadAllContacts();
//     }
// }