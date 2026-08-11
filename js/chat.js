// Global variables and configuration
let lastRenderedMessageIds = {};
let isLoadingChatHistory = false;

/**
 * Initialize chat when page loads
 */
document.addEventListener('DOMContentLoaded', function() {
    // User ID detection logic
    detectUserId();
    initializeChat();
});

/**
 * Find user ID from various sources
 */
function detectUserId() {
    if (!window.currentUserId) {
        // Try to get user ID from page element
        const userIdElement = document.getElementById('current-user-id');
        if (userIdElement && userIdElement.value) {
            window.currentUserId = userIdElement.value;
        } else {
            // Try extracting from profile link
            const profileLink = document.querySelector('a[href*="mykentswap/profile"]');
            if (profileLink) {
                const urlParts = profileLink.getAttribute('href').split('/');
                const potentialId = urlParts[urlParts.length - 1];
                if (!isNaN(potentialId)) {
                    window.currentUserId = potentialId;
                }
            }
        }
    }
}

/**
 * Main chat initialization function
 */
function initializeChat() {
    // Check for stored contact info
    handleStoredContactInfo();
    
    // Try to get user ID from page if not available yet
    if (!window.currentUserId) {
        findUserIdFromPage();
        return;
    }
    
    // Initialize chat with user ID
    proceedWithChatInit();
}

/**
 * Handle any stored contact info from localStorage
 */
function handleStoredContactInfo() {
    const storedContactInfoString = localStorage.getItem('kentswap_contact_info');
    if (storedContactInfoString) {
        try {
            const storedContactInfo = JSON.parse(storedContactInfoString);
            localStorage.removeItem('kentswap_contact_info');
            
            if (window.currentUserId) {
                forceAddContact(storedContactInfo);
                return true;
            } else {
                window.pendingContactInfo = storedContactInfo;
            }
        } catch (e) {
            console.error("Error parsing stored contact info:", e);
        }
    }
    return false;
}

/**
 * Try to extract user ID from page elements
 */
function findUserIdFromPage() {
    const displayNameElements = document.querySelectorAll('h6');
    let foundEmail = null;
    
    displayNameElements.forEach(el => {
        if (el.textContent.includes("Hello,")) {
            const parent = el.parentElement;
            if (parent) {
                const emailEl = parent.querySelector('p');
                if (emailEl && emailEl.textContent.includes('@')) {
                    foundEmail = emailEl.textContent.trim();
                }
            }
        }
    });
    
    // Get user ID from email
    if (foundEmail) {
        fetchUserIdFromEmail(foundEmail);
    } else {
        showAuthError("No email found, cannot determine user ID");
    }
}

/**
 * Get user ID from email via API
 */
function fetchUserIdFromEmail(email) {
    fetch(`${window.baseUrl}/mykentswap/message/getUserId?email=${encodeURIComponent(email)}`)
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            if (data.status === 'success') {
                window.currentUserId = data.user_id;
                
                if (window.pendingContactInfo) {
                    forceAddContact(window.pendingContactInfo);
                    window.pendingContactInfo = null;
                } else {
                    proceedWithChatInit();
                }
            } else {
                showAuthError("Could not determine your user ID. Please try refreshing the page or logging in again.");
            }
        })
        .catch(error => {
            console.error("Error getting user ID:", error);
            showAuthError("Error connecting to server. Please try again later.");
        });
}

/**
 * Show authentication error
 */
function showAuthError(message) {
    document.getElementById('user-list-container').innerHTML = 
        `<div class="auth-error">${message}</div>`;
    document.getElementById('chat-messages').innerHTML = 
        '<div class="no-messages">Unable to load messages - authentication issue</div>';
}

/**
 * Load specific contact or all contacts
 */
function proceedWithChatInit() {
    const urlParams = new URLSearchParams(window.location.search);
    const contactUserId = urlParams.get('contact_user_id');
    
    if (contactUserId) {
        loadContactUser(contactUserId);
    } else {
        loadAllContacts();
    }
}

/**
 * Controls loading indicator
 */
function showLoading(show) {
    const loader = document.getElementById('loading-indicator');
    if (loader) {
        loader.style.display = show ? 'block' : 'none';
    }
}

/**
 * Shows error message
 */
function showError(message) {
    // Create or update error notification
    let errorEl = document.getElementById('error-notification');
    
    if (!errorEl) {
        errorEl = document.createElement('div');
        errorEl.id = 'error-notification';
        errorEl.className = 'error-notification';
        document.body.appendChild(errorEl);
    }
    
    errorEl.textContent = message;
    errorEl.style.display = 'block';
    
    // Auto-hide after 5 seconds
    setTimeout(() => {
        errorEl.style.display = 'none';
    }, 5000);
}

/**
 * Formats timestamp to readable format
 */
function formatTime(timestamp) {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleString();
}

/**
 * Fix URL path and provide fallback paths
 */
function fixUrl(url) {
    if (!url) return '';
    
    // If it's already a full URL
    if (url.startsWith('http')) {
        // Just fix any double slashes in the path portion
        let cleanUrl = url.replace(/([^:]\/)\/+/g, "$1");
        return cleanUrl;
    }
    
    // For relative URLs
    // 1. Remove any leading slashes
    let cleanUrl = url.replace(/^\/+/, '');
    
    // 2. If it's an uploads URL, convert to our image endpoint
    if (!cleanUrl.startsWith('mykentswap/message/image/') && 
        (cleanUrl.startsWith('uploads/') || cleanUrl.includes('/uploads/'))) {
        const fileName = cleanUrl.split('/').pop();
        if (fileName) {
            cleanUrl = 'mykentswap/message/image/' + fileName;
        }
    }
    
    // 3. Combine with base URL - ensure no double slashes
    let baseUrl = (window.baseUrl || '').replace(/\/+$/, ''); // Remove trailing slashes
    let fullUrl = baseUrl ? `${baseUrl}/${cleanUrl}` : `/${cleanUrl}`;
    
    // 4. Fix any double slashes
    return fullUrl.replace(/([^:]\/)\/+/g, "$1");
}

/**
 * Checks if an image exists at the specified URL
 */
function imageExists(url) {
    try {
        const http = new XMLHttpRequest();
        http.open('HEAD', url, false);
        http.send();
        return http.status != 404;
    } catch(e) {
        return false;
    }
}

/**
 * Sets up contact click handlers and message functions
 */
function setupContactEvents() {
    // Directly handle the image selector button
    const imageSelector = document.getElementById('image-selector');
    if (imageSelector) {
        // Clone and replace to remove old event listeners
        const oldElement = imageSelector.cloneNode(true);
        imageSelector.parentNode.replaceChild(oldElement, imageSelector);
        
        // Add new click handler
        oldElement.addEventListener('click', function(event) {
            const selectedContact = document.querySelector('.user-item.active');
            if (!selectedContact) {
                event.preventDefault();
                event.stopPropagation();
                showError('Please select a contact before uploading an image.');
                return false;
            }
            
            // If contact is selected, manually trigger the file input
            document.getElementById('image-input').click();
        });
    }

    // Contact click handler - IMPROVED VERSION
    const contactItems = document.querySelectorAll('.user-item');
    contactItems.forEach(item => {
        // Clone and replace to remove old event listeners
        const newItem = item.cloneNode(true);
        item.parentNode.replaceChild(newItem, item);
        
        newItem.addEventListener('click', function() {
            // Get user ID and display name
            const userId = this.dataset.userId;
            const userName = this.querySelector('h5').textContent || 'Contact';
            
            // IMMEDIATELY enable message input
            const messageInput = document.getElementById('message-input');
            if (messageInput) {
                messageInput.disabled = false;
                messageInput.placeholder = `Type a message to ${userName}...`;
                // Focus the input after a short delay to ensure DOM is updated
                setTimeout(() => messageInput.focus(), 100);
            }
            
            // IMMEDIATELY update active user name
            const activeUserEl = document.getElementById('active-user');
            if (activeUserEl) {
                activeUserEl.textContent = userName;
            }
            
            // Reset message ID tracker for this contact
            lastRenderedMessageIds[userId] = 0;
            
            // Update active state
            document.querySelectorAll('.user-item').forEach(el => {
                el.classList.remove('active');
            });
            this.classList.add('active');
            
            // Load chat history AFTER enabling input
            loadChatHistory(userId);
        });
    });

    // Set up send button handler - clone and replace
    const sendButton = document.getElementById('send-button');
    if (sendButton) {
        const newSendButton = sendButton.cloneNode(true);
        sendButton.parentNode.replaceChild(newSendButton, sendButton);
        newSendButton.addEventListener('click', handleSendMessage);
    }
    
    // Set up image input handler - clone and replace
    const imageInput = document.getElementById('image-input');
    if (imageInput) {
        const newImageInput = imageInput.cloneNode(true);
        imageInput.parentNode.replaceChild(newImageInput, imageInput);
        newImageInput.addEventListener('change', handleImageUpload);
    }
    
    // Only set up the refresh interval once
    if (!window.refreshIntervalId) {
        window.refreshIntervalId = setInterval(refreshActiveChat, 10000);
    }
}

/**
 * Refreshes the active chat periodically
 */
async function refreshActiveChat() {
    const activeUserId = document.querySelector('.user-item.active')?.dataset.userId;
    if (activeUserId) {
        await loadChatHistory(activeUserId);
    }
}

/**
 * Loads message history for selected contact
 */
async function loadChatHistory(contactUserId) {
    if (isLoadingChatHistory) return;
    isLoadingChatHistory = true;

    try {
        // ALWAYS ensure the message input is enabled regardless of API response
        const messageInput = document.getElementById('message-input');
        if (messageInput) {
            messageInput.disabled = false;
        }
        
        // ALWAYS update active user name
        const activeUserEl = document.getElementById('active-user');
        if (activeUserEl) {
            const contactEl = document.querySelector(`.user-item[data-user-id="${contactUserId}"]`);
            const userName = contactEl ? contactEl.querySelector('h5').textContent : 'Contact';
            activeUserEl.textContent = userName;
        }

        const response = await fetch(`${window.baseUrl}/mykentswap/message/receive?recipient_id=${contactUserId}`, {
            credentials: 'include',
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to load chat history');
        }

        const data = await response.json();
        if (data.status === 'success') {
            // If this is the first load for this contact or changing contacts
            const messagesContainer = document.getElementById('chat-messages');
            const isFirstLoad = messagesContainer.innerHTML.includes('no-messages') || 
                               messagesContainer.children.length === 0 ||
                               !lastRenderedMessageIds[contactUserId];
                
            if (isFirstLoad) {
                // First-time load: render all messages
                renderChatMessages(data.messages);
                
                // Update the last rendered message ID if we have messages
                if (data.messages && data.messages.length > 0) {
                    const messageIds = data.messages.map(msg => parseInt(msg.id));
                    lastRenderedMessageIds[contactUserId] = Math.max(...messageIds);
                }
            } else {
                // Find only new messages
                const newMessages = data.messages.filter(msg => 
                    parseInt(msg.id) > lastRenderedMessageIds[contactUserId]
                );
                
                if (newMessages.length > 0) {
                    appendNewMessages(newMessages);
                    
                    // Update the last rendered message ID
                    const messageIds = data.messages.map(msg => parseInt(msg.id));
                    lastRenderedMessageIds[contactUserId] = Math.max(...messageIds);
                }
            }
        }
    } catch (error) {
        console.error('Error loading chat history:', error);
        
        // Even if there's an error loading messages, still show empty state
        const messagesContainer = document.getElementById('chat-messages');
        if (messagesContainer && messagesContainer.children.length === 0) {
            messagesContainer.innerHTML = '<div class="no-messages">No messages yet. Start a conversation!</div>';
        }
    } finally {
        isLoadingChatHistory = false;
    }
}

/**
 * Renders messages in the chat area
 */
function renderChatMessages(messages) {
    const messagesContainer = document.getElementById('chat-messages');
    messagesContainer.innerHTML = '';
    
    if (!messages || messages.length === 0) {
        messagesContainer.innerHTML = '<div class="no-messages">No messages yet. Start a conversation!</div>';
        return;
    }
    
    messages.forEach(message => {
        const messageElement = createMessageElement(message);
        messagesContainer.appendChild(messageElement);
    });
    
    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

/**
 * Appends only new messages to the chat 
 */
function appendNewMessages(newMessages) {
    if (!newMessages || newMessages.length === 0) return;
    
    const messagesContainer = document.getElementById('chat-messages');
    
    // Remove "no messages" placeholder if it exists
    const noMessagesEl = messagesContainer.querySelector('.no-messages');
    if (noMessagesEl) {
        noMessagesEl.remove();
    }
    
    // Render each new message
    newMessages.forEach(message => {
        const messageElement = createMessageElement(message);
        messagesContainer.appendChild(messageElement);
    });
    
    // Scroll to bottom
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

/**
 * Creates a message element from message data
 */
function createMessageElement(message) {
    const messageElement = document.createElement('div');
    const isCurrentUser = message.sender_id == window.currentUserId;
    const time = formatTime(message.timestamp);
    
    messageElement.className = isCurrentUser ? 'message current-user' : 'message';
    
    // Create message HTML
    if (isCurrentUser) {
        messageElement.innerHTML = `
            <div class="message-content">
                <div class="message-text">${message.message}</div>
                <div class="message-time">${time}</div>
            </div>
        `;
    } else {
        // Get sender name and profile picture from contact list
        let senderName = 'User';
        let profilePic = '/images/user-profile-default.png';
        
        const contactEl = document.querySelector(`.user-item[data-user-id="${message.sender_id}"]`);
        if (contactEl) {
            senderName = contactEl.querySelector('h5').textContent;
            const contactImg = contactEl.querySelector('img');
            if (contactImg && contactImg.src) {
                profilePic = contactImg.src;
            }
        } else if (message.profile_picture) {
            profilePic = imageExists(window.baseUrl + '/' + message.profile_picture) ? 
                window.baseUrl + '/' + message.profile_picture : 
                '/images/user-profile-default.png';
        }
        
        messageElement.innerHTML = `
            <div class="profile-picture-container">
                <img src="${profilePic}" alt="${senderName}" class="profile-picture">
                <span class="user-status offline"></span>
            </div>
            <div class="message-content">
                <div class="user-name">${senderName}</div>
                <div class="message-text">${message.message}</div>
                <div class="message-time">${time}</div>
            </div>
        `;
    }
    
    // Add attachment if any
    const attachment = message.attachment_url || message.attachment;
    if (attachment) {
        addAttachmentToMessage(messageElement, attachment);
    }
    
    return messageElement;
}

/**
 * Adds an attachment to a message element
 */
function addAttachmentToMessage(messageElement, attachment) {
    const imgContainer = messageElement.querySelector('.message-content');
    
    // Create container for image
    const attachmentDiv = document.createElement('div');
    attachmentDiv.className = 'message-attachment';
    
    // Create image with proper styling
    const img = document.createElement('img');
    
    // Format URL properly
    let imgSrc = fixUrl(attachment);
    
    img.src = imgSrc;
    img.alt = "Attachment";
    img.className = "message-image";
    
    // Add explicit size constraints
    img.style.maxWidth = "250px";
    img.style.maxHeight = "200px";
    img.style.objectFit = "contain";
    
    // Add click handler for full-size view
    img.addEventListener('click', function() {
        openImageFullscreen(this.src);
    });
    
    // Add error handling with fallbacks
    setupImageFallbacks(img, imgSrc);
    
    attachmentDiv.appendChild(img);
    imgContainer.appendChild(attachmentDiv);
}

/**
 * Sets up fallback handlers for images that fail to load
 */
function setupImageFallbacks(img, imgSrc) {
    img.onerror = function() {
        console.error('Failed to load image:', imgSrc);
        
        // Extract just the filename from the URL
        const urlParts = imgSrc.split('/');
        const fileName = urlParts[urlParts.length - 1];
        
        if (fileName) {
            // First check if we're already using our image endpoint
            if (!imgSrc.includes('mykentswap/message/image/')) {
                // Create URL with our image endpoint
                const imageEndpointUrl = fixUrl(`mykentswap/message/image/${fileName}`);
                
                this.src = imageEndpointUrl;
                
                // Add a second fallback if the first one fails
                this.onerror = function() {
                    console.error('Primary fallback failed to load:', imageEndpointUrl);
                    
                    // Try accessing the file directly from public/uploads as a last resort
                    const directPublicUrl = fixUrl(`uploads/${fileName}`);
                    
                    if (directPublicUrl !== imageEndpointUrl) {
                        this.src = directPublicUrl;
                        
                        // Final error handler if all fails
                        this.onerror = function() {
                            console.error('All fallbacks failed for:', fileName);
                            this.src = '/images/broken-image.png';
                            this.alt = 'Image not available';
                            this.classList.add('broken-image');
                            this.onerror = null; // Prevent infinite handlers
                        };
                        
                        return;
                    }
                    
                    // If we can't try another URL, show placeholder
                    this.src = '/images/broken-image.png';
                    this.alt = 'Image not available';
                    this.classList.add('broken-image');
                };
                
                return; // Exit the first error handler
            } else {
                // We're already using the image endpoint, try direct URL
                const directUrl = fixUrl(`uploads/${fileName}`);
                
                if (directUrl !== imgSrc) {
                    this.src = directUrl;
                    
                    // Final error handler
                    this.onerror = function() {
                        console.error('Direct URL fallback failed:', directUrl);
                        this.src = '/images/broken-image.png';
                        this.alt = 'Image not available';
                        this.classList.add('broken-image');
                        this.onerror = null;
                    };
                    
                    return;
                }
            }
        }
        
        // If no fallback is possible or we've already tried all options
        this.src = '/images/broken-image.png';
        this.alt = 'Image not available';
        this.classList.add('broken-image');
    };
}

/**
 * Handler for send button click
 */
async function handleSendMessage() {
    const messageInput = document.getElementById('message-input');
    const message = messageInput.value.trim();
    const recipientId = document.querySelector('.user-item.active')?.dataset.userId;

    if (!message || !recipientId) return;

    try {
        const response = await fetch(`${window.baseUrl}/mykentswap/message/send`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
            },
            body: JSON.stringify({
                receiver_id: recipientId,
                message: message
            }),
            credentials: 'include'
        });

        const data = await response.json();
        if (data.status === 'success') {
            messageInput.value = '';
            loadChatHistory(recipientId);
            updateContactLastMessage(recipientId, message);
        }
    } catch (error) {
        console.error('Error sending message:', error);
    }
}

/**
 * Handler for image upload
 */
function handleImageUpload(event) {
    const file = event.target.files[0];
    if (file) {
        // Check file size (limit to 5MB)
        const maxSize = 5 * 1024 * 1024; // 5MB
        if (file.size > maxSize) {
            showError('Image is too large. Maximum size is 5MB.');
            return;
        }
        
        // Check file type
        if (!file.type.match('image.*')) {
            showError('Only image files are allowed.');
            return;
        }
        
        // Create preview with loading indicator
        createImageUploadPreview(file);
        
        // Send the actual message with image
        sendMessageWithImage(file);
    }
}

/**
 * Creates an image upload preview
 */
function createImageUploadPreview(file) {
    const reader = new FileReader();
    reader.onload = function(e) {
        const previewContainer = document.createElement('div');
        previewContainer.className = 'image-preview-container current-user';
        previewContainer.id = 'current-upload-preview';
        previewContainer.innerHTML = `
            <div class="message-content">
                <div class="image-preview-wrapper">
                    <img src="${e.target.result}" class="image-preview" alt="Uploading image...">
                    <div class="upload-indicator" id="upload-status">Preparing upload...</div>
                </div>
            </div>
        `;
        document.getElementById('chat-messages').appendChild(previewContainer);
        
        // Scroll to show the preview
        const messagesContainer = document.getElementById('chat-messages');
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    };
    reader.readAsDataURL(file);
}

/**
 * Sends message with image attachment
 */
async function sendMessageWithImage(file) {
    const messageInput = document.getElementById('message-input');
    const message = messageInput.value.trim();
    const recipientId = document.querySelector('.user-item.active')?.dataset.userId;

    if (!recipientId) {
        updateUploadStatus('Error: No recipient selected', true);
        return;
    }

    // Update status
    updateUploadStatus('Uploading...');

    const formData = new FormData();
    formData.append('receiver_id', recipientId);
    formData.append('message', message || '');  // Allow empty message with image
    formData.append('attachment', file);

    try {
        // Fix URL by ensuring no double slashes
        const uploadUrl = `${window.baseUrl}/mykentswap/message/send`.replace(/([^:]\/)\/+/g, "$1");
        
        const response = await fetch(uploadUrl, {
            method: 'POST',
            body: formData,
            credentials: 'include'
        });

        const responseText = await response.text();
        
        // Try to parse as JSON
        let data;
        try {
            data = JSON.parse(responseText);
        } catch (e) {
            console.error('Failed to parse response as JSON:', e);
            updateUploadStatus('Server error: Invalid response format', true);
            return;
        }

        if (data.status === 'success') {
            messageInput.value = '';
            
            // Remove temporary preview
            const previewContainer = document.getElementById('current-upload-preview');
            if (previewContainer) {
                previewContainer.remove();
            }
            
            // Load updated messages (will append only new ones)
            loadChatHistory(recipientId);
            
            // Update contact list without reloading everything
            updateContactLastMessage(recipientId, data.attachment_url ? 'Sent an image' : message);
        } else {
            // Show error from server
            updateUploadStatus(`Error: ${data.message || 'Upload failed'}`, true);
        }
    } catch (error) {
        console.error('Error sending message with image:', error);
        updateUploadStatus('Network error: Failed to upload image', true);
    }
}

/**
 * Updates the upload status indicator
 */
function updateUploadStatus(message, isError = false) {
    const statusElement = document.getElementById('upload-status');
    if (statusElement) {
        statusElement.textContent = message;
        if (isError) {
            statusElement.style.backgroundColor = 'rgba(220,53,69,0.8)'; // Red background for errors
        }
    }
}

/**
 * Opens an image in fullscreen modal
 */
function openImageFullscreen(imgSrc) {
    // Create modal for fullscreen view
    const modal = document.createElement('div');
    modal.className = 'image-modal';
    modal.innerHTML = `
        <div class="image-modal-content">
            <span class="close-modal">&times;</span>
            <img src="${imgSrc}" alt="Fullsize image">
        </div>
    `;
    
    // Add to body
    document.body.appendChild(modal);
    
    // Close on click
    modal.addEventListener('click', function(e) {
        if (e.target === modal || e.target.className === 'close-modal') {
            modal.remove();
        }
    });
}

/**
 * Loads specific contact data
 */
async function loadContactUser(contactUserId) {
    try {
        showLoading(true);
        
        // Get user data
        const response = await fetch(`${window.baseUrl}/mykentswap/message/users?contact_user_id=${contactUserId}&user_id=${window.currentUserId}`, {
            credentials: 'include',
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        
        // Handle auth errors
        if (data.status === 'auth_error') {
            window.location.href = data.redirect || '/login';
            return;
        }

        // Display users if available
        if (data.status === 'success') {
            if (data.users && data.users.length > 0) {
                renderUserList(data.users, contactUserId);
            } else {
                console.error("No users returned from server");
                
                // Try direct user details lookup
                try {
                    const userData = await fetchUserDetails(contactUserId);
                    if (userData) {
                        forceAddContact(userData);
                        return;
                    }
                } catch (userError) {
                    console.error("Error fetching user details:", userError);
                }
                
                // Show error if all attempts fail
                document.getElementById('user-list-container').innerHTML = 
                    '<div class="no-contacts">User not found</div>';
            }
        }
    } catch (error) {
        console.error('Error:', error);
        showError('Failed to load messages. Please try again.');
    } finally {
        showLoading(false);
    }
}

/**
 * Fetch user details
 */
async function fetchUserDetails(userId) {
    const userResponse = await fetch(`${window.baseUrl}/mykentswap/message/getUserDetails?user_id=${userId}`, {
        credentials: 'include',
        headers: {
            'X-Requested-With': 'XMLHttpRequest'
        }
    });
    
    if (userResponse.ok) {
        const userData = await userResponse.json();
        if (userData.status === 'success') {
            return {
                id: userData.user.id,
                display_name: userData.user.display_name,
                profile_picture: userData.user.profile_picture || '/images/user-profile-default.png'
            };
        }
    }
    return null;
}

/**
 * Loads all contacts/conversations
 */
async function loadAllContacts() {
    try {
        showLoading(true);
        
        // Handle pending contact
        if (window.pendingContactInfo && window.currentUserId) {
            const pendingContact = window.pendingContactInfo;
            window.pendingContactInfo = null;
            setTimeout(() => forceAddContact(pendingContact), 100);
        }
        
        // Use ID from page element if available
        const userIdElement = document.getElementById('current-user-id');
        if (userIdElement && userIdElement.value && !window.currentUserId) {
            window.currentUserId = userIdElement.value;
        }
        
        // Check for user ID
        if (!window.currentUserId) {
            document.getElementById('user-list-container').innerHTML = 
                '<div class="auth-error">Cannot load contacts. Please refresh the page or try logging in again.</div>';
            document.getElementById('chat-messages').innerHTML = 
                '<div class="no-messages">Please log in to view messages</div>';
            showLoading(false);
            return Promise.resolve();
        }
        
        // Fetch contacts
        const response = await fetch(`${window.baseUrl}/mykentswap/message/users?user_id=${window.currentUserId}`, {
            credentials: 'include',
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        
        if (data.status === 'success') {
            renderUserList(data.users);
            document.getElementById('chat-messages').innerHTML = 
                '<div class="no-messages">Select a contact to view messages</div>';
        }
        
        return Promise.resolve();
    } catch (error) {
        console.error('Error loading contacts:', error);
        showError('Failed to load contacts. Please try again.');
        return Promise.reject(error);
    } finally {
        showLoading(false);
    }
}

/**
 * Adds a contact to conversation list even if no previous messages
 */
function forceAddContact(contactInfo) {
    loadAllContacts().then(() => {
        // Check if already in list
        const existingContact = document.querySelector(`.user-item[data-user-id="${contactInfo.id}"]`);
        if (existingContact) {
            existingContact.click();
            return;
        }
        
        // Add contact to the list
        const container = document.getElementById('user-list-container');
        if (!container) return;
        
        // Create contact element
        const contactElement = document.createElement('div');
        contactElement.className = 'user-item active';
        contactElement.dataset.userId = contactInfo.id;
        contactElement.innerHTML = `
            <img src="${contactInfo.profile_picture}" alt="${contactInfo.display_name}">
            <div class="user-info">
                <h5>${contactInfo.display_name}</h5>
                <p class="new-contact">New contact</p>
            </div>
        `;
        
        // Add to top of list
        if (container.firstChild) {
            container.insertBefore(contactElement, container.firstChild);
        } else {
            container.appendChild(contactElement);
        }
        
        // Set up click handler
        contactElement.addEventListener('click', function() {
            document.querySelectorAll('.user-item').forEach(item => {
                item.classList.remove('active');
            });
            this.classList.add('active');
            
            // IMMEDIATELY set up chat and enable input
            document.getElementById('active-user').textContent = contactInfo.display_name;
            document.getElementById('chat-messages').innerHTML = '<div class="no-messages">No messages yet. Start a conversation!</div>';
            
            const messageInput = document.getElementById('message-input');
            if (messageInput) {
                messageInput.disabled = false;
                messageInput.placeholder = `Type a message to ${contactInfo.display_name}...`;
                setTimeout(() => messageInput.focus(), 100);
            }
            
            // Update URL
            const newUrl = `${window.baseUrl}/mykentswap/message?contact_user_id=${contactInfo.id}`;
            history.pushState({}, '', newUrl);
        });
        
        // Select this contact
        contactElement.click();
        
        // Extra check to ensure input is enabled
        setTimeout(() => {
            const messageInput = document.getElementById('message-input');
            if (messageInput && messageInput.disabled) {
                messageInput.disabled = false;
            }
        }, 500);
    });
}

/**
 * Displays the list of contacts/conversations
 */
function renderUserList(users, activeContactId) {
    const container = document.getElementById('user-list-container');
    if (!container) return;
    
    // Show empty state if needed
    if (users.length === 0) {
        container.innerHTML = '<div class="no-contacts">No contacts found</div>';
        return;
    }
    
    // Create user list HTML
    let html = '';
    users.forEach(user => {
        profile_picture = imageExists(window.baseUrl+'/'+user.profile_picture)?window.baseUrl+'/'+user.profile_picture: '/images/user-profile-default.png';
        html += `
        <div class="user-item ${user.id == activeContactId ? 'active' : ''}" 
             data-user-id="${user.id}">
            <img src="${profile_picture}" alt="${user.display_name}">
            <div class="user-info">
                <h5>${user.display_name}</h5>
                ${user.lastMessage ? `
                <p class="last-message">${user.lastMessage}</p>
                <small>${formatTime(user.lastMessageTime)}</small>
                ` : `
                <p class="new-contact">New contact</p>
                `}
            </div>
        </div>`;
    });
    
    container.innerHTML = html;
    setupContactEvents();
}

/**
 * Updates a contact's last message without reloading the whole contact list
 */
function updateContactLastMessage(contactId, messageText) {
    const contactEl = document.querySelector(`.user-item[data-user-id="${contactId}"]`);
    if (contactEl) {
        // Update last message text
        const lastMessageEl = contactEl.querySelector('.last-message');
        if (lastMessageEl) {
            lastMessageEl.textContent = messageText;
        } else {
            // If no last message element exists, create one
            const userInfo = contactEl.querySelector('.user-info');
            if (userInfo) {
                // Replace "New contact" with last message
                const newContactEl = userInfo.querySelector('.new-contact');
                if (newContactEl) {
                    newContactEl.remove();
                }
                
                const lastMessageP = document.createElement('p');
                lastMessageP.className = 'last-message';
                lastMessageP.textContent = messageText;
                
                const timeEl = document.createElement('small');
                timeEl.textContent = formatTime(new Date());
                
                userInfo.appendChild(lastMessageP);
                userInfo.appendChild(timeEl);
            }
        }
        
        // Update time
        const timeEl = contactEl.querySelector('small');
        if (timeEl) {
            timeEl.textContent = formatTime(new Date());
        }
        
        // Move contact to top of list
        const container = contactEl.parentElement;
        if (container && container.firstChild !== contactEl) {
            container.insertBefore(contactEl, container.firstChild);
        }
    }
}
