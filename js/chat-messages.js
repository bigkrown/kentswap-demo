// /**
//  * Sets up contact click handlers and message functions
//  */
// function setupContactEvents() {
//     // Directly handle the image selector button (with the correct ID)
//     const imageSelector = document.getElementById('image-selector');
//     if (imageSelector) {
//         // Remove any existing click listeners
//         const oldElement = imageSelector.cloneNode(true);
//         imageSelector.parentNode.replaceChild(oldElement, imageSelector);
        
//         // Add our controlled click handler
//         oldElement.addEventListener('click', function(event) {
//             const selectedContact = document.querySelector('.user-item.active');
//             if (!selectedContact) {
//                 event.preventDefault();
//                 event.stopPropagation();
//                 showError('Please select a contact before uploading an image.');
//                 return false;
//             }
            
//             // If contact is selected, manually trigger the file input
//             document.getElementById('image-input').click();
//         });
//     }

//     // Contact click handler 
//     document.querySelectorAll('.user-item').forEach(item => {
//         item.addEventListener('click', function() {
//             // Reset lastRenderedMessageId when changing contacts
//             lastRenderedMessageId = 0;
            
//             document.querySelectorAll('.user-item').forEach(el => {
//                 el.classList.remove('active');
//             });
            
//             this.classList.add('active');
            
//             const userId = this.dataset.userId;
//             loadChatHistory(userId);
//         });
//     });

//     // Set up send button handler
//     document.getElementById('send-button').addEventListener('click', handleSendMessage);
    
//     // Set up image upload handler
//     document.getElementById('image-input').addEventListener('change', handleImageUpload);
    
//     // Refresh messages periodically
//     setInterval(refreshActiveChat, 5000);
// }

// /**
//  * Refreshes the active chat periodically
//  */
// async function refreshActiveChat() {
//     const activeUserId = document.querySelector('.user-item.active')?.dataset.userId;
//     if (activeUserId) {
//         await loadChatHistory(activeUserId);
//     }
// }

// /**
//  * Loads message history for selected contact
//  */
// async function loadChatHistory(contactUserId) {
//     if (isLoadingChatHistory) return;
//     isLoadingChatHistory = true;

//     try {
//         const response = await fetch(`${window.baseUrl}/mykentswap/message/receive?recipient_id=${contactUserId}`, {
//             credentials: 'include',
//             headers: {
//                 'X-Requested-With': 'XMLHttpRequest'
//             }
//         });

//         if (!response.ok) {
//             throw new Error('Failed to load chat history');
//         }

//         const data = await response.json();
//         if (data.status === 'success') {
//             // Set active contact name if needed
//             if (!document.getElementById('active-user').textContent) {
//                 const contactEl = document.querySelector(`.user-item[data-user-id="${contactUserId}"]`);
//                 const userName = contactEl ? contactEl.querySelector('h5').textContent : contactUserId;
//                 document.getElementById('active-user').textContent = userName;
//                 document.getElementById('message-input').disabled = false;
//             }
            
//             // If this is the first load (empty container) or changing contacts, render all messages
//             const messagesContainer = document.getElementById('chat-messages');
//             const isFirstLoad = messagesContainer.innerHTML.includes('no-messages') || 
//                                messagesContainer.children.length === 0 ||
//                                lastRenderedMessageId === 0;
                
//             if (isFirstLoad) {
//                 // First-time load: render all messages and set lastRenderedMessageId
//                 renderChatMessages(data.messages);
                
//                 // Update the last rendered message ID if we have messages
//                 if (data.messages && data.messages.length > 0) {
//                     const messageIds = data.messages.map(msg => parseInt(msg.id));
//                     lastRenderedMessageId = Math.max(...messageIds);
//                 }
//             } else {
//                 // Find only new messages
//                 const newMessages = data.messages.filter(msg => 
//                     parseInt(msg.id) > lastRenderedMessageId
//                 );
                
//                 if (newMessages.length > 0) {
//                     appendNewMessages(newMessages);
                    
//                     // Update the last rendered message ID
//                     const messageIds = data.messages.map(msg => parseInt(msg.id));
//                     lastRenderedMessageId = Math.max(...messageIds);
//                 }
//             }
//         }
//     } catch (error) {
//         console.error('Error loading chat history:', error);
//     } finally {
//         isLoadingChatHistory = false;
//     }
// }

// /**
//  * Renders messages in the chat area
//  */
// function renderChatMessages(messages) {
//     const messagesContainer = document.getElementById('chat-messages');
//     messagesContainer.innerHTML = '';
    
//     if (!messages || messages.length === 0) {
//         messagesContainer.innerHTML = '<div class="no-messages">No messages yet. Start a conversation!</div>';
//         return;
//     }
    
//     messages.forEach(message => {
//         const messageElement = createMessageElement(message);
//         messagesContainer.appendChild(messageElement);
//     });
    
//     // Scroll to bottom
//     messagesContainer.scrollTop = messagesContainer.scrollHeight;
// }

// /**
//  * Appends only new messages to the chat 
//  */
// function appendNewMessages(newMessages) {
//     if (!newMessages || newMessages.length === 0) return;
    
//     const messagesContainer = document.getElementById('chat-messages');
    
//     // Remove "no messages" placeholder if it exists
//     const noMessagesEl = messagesContainer.querySelector('.no-messages');
//     if (noMessagesEl) {
//         noMessagesEl.remove();
//     }
    
//     // Render each new message
//     newMessages.forEach(message => {
//         const messageElement = createMessageElement(message);
//         messagesContainer.appendChild(messageElement);
//     });
    
//     // Scroll to bottom
//     messagesContainer.scrollTop = messagesContainer.scrollHeight;
// }

// /**
//  * Creates a message element from message data
//  */
// function createMessageElement(message) {
//     const messageElement = document.createElement('div');
//     const isCurrentUser = message.sender_id == window.currentUserId;
//     const time = formatTime(message.timestamp);
    
//     messageElement.className = isCurrentUser ? 'message current-user' : 'message';
    
//     // Create message HTML
//     if (isCurrentUser) {
//         messageElement.innerHTML = `
//             <div class="message-content">
//                 <div class="message-text">${message.message}</div>
//                 <div class="message-time">${time}</div>
//             </div>
//         `;
//     } else {
//         // Get sender name and profile picture from contact list
//         let senderName = 'User';
//         let profilePic = '/images/user-profile-default.png';
        
//         const contactEl = document.querySelector(`.user-item[data-user-id="${message.sender_id}"]`);
//         if (contactEl) {
//             senderName = contactEl.querySelector('h5').textContent;
//             const contactImg = contactEl.querySelector('img');
//             if (contactImg && contactImg.src) {
//                 profilePic = contactImg.src;
//             }
//         } else if (message.profile_picture) {
//             profilePic = imageExists(window.baseUrl + '/' + message.profile_picture) ? 
//                 window.baseUrl + '/' + message.profile_picture : 
//                 '/images/user-profile-default.png';
//         }
        
//         messageElement.innerHTML = `
//             <div class="profile-picture-container">
//                 <img src="${profilePic}" alt="${senderName}" class="profile-picture">
//                 <span class="user-status offline"></span>
//             </div>
//             <div class="message-content">
//                 <div class="user-name">${senderName}</div>
//                 <div class="message-text">${message.message}</div>
//                 <div class="message-time">${time}</div>
//             </div>
//         `;
//     }
    
//     // Add attachment if any
//     const attachment = message.attachment_url || message.attachment;
//     if (attachment) {
//         addAttachmentToMessage(messageElement, attachment);
//     }
    
//     return messageElement;
// }

// /**
//  * Adds an attachment to a message element
//  */
// function addAttachmentToMessage(messageElement, attachment) {
//     const imgContainer = messageElement.querySelector('.message-content');
    
//     // Create container for image
//     const attachmentDiv = document.createElement('div');
//     attachmentDiv.className = 'message-attachment';
    
//     // Create image with proper styling
//     const img = document.createElement('img');
    
//     // Format URL properly
//     let imgSrc = fixUrl(attachment);
    
//     img.src = imgSrc;
//     img.alt = "Attachment";
//     img.className = "message-image";
    
//     // Add click handler for full-size view
//     img.addEventListener('click', function() {
//         openImageFullscreen(this.src);
//     });
    
//     // Add error handling with fallbacks
//     setupImageFallbacks(img, imgSrc);
    
//     attachmentDiv.appendChild(img);
//     imgContainer.appendChild(attachmentDiv);
// }

// /**
//  * Sets up fallback handlers for images that fail to load
//  */
// function setupImageFallbacks(img, imgSrc) {
//     img.onerror = function() {
//         console.error('Failed to load image:', imgSrc);
        
//         // Extract just the filename from the URL
//         const urlParts = imgSrc.split('/');
//         const fileName = urlParts[urlParts.length - 1];
        
//         if (fileName) {
//             // First check if we're already using our image endpoint
//             if (!imgSrc.includes('mykentswap/message/image/')) {
//                 // Create URL with our image endpoint
//                 const imageEndpointUrl = fixUrl(`mykentswap/message/image/${fileName}`);
                
//                 this.src = imageEndpointUrl;
                
//                 // Add a second fallback if the first one fails
//                 this.onerror = function() {
//                     console.error('Primary fallback failed to load:', imageEndpointUrl);
                    
//                     // Try accessing the file directly from public/uploads as a last resort
//                     const directPublicUrl = fixUrl(`uploads/${fileName}`);
                    
//                     if (directPublicUrl !== imageEndpointUrl) {
//                         this.src = directPublicUrl;
                        
//                         // Final error handler if all fails
//                         this.onerror = function() {
//                             console.error('All fallbacks failed for:', fileName);
//                             this.src = '/images/broken-image.png';
//                             this.alt = 'Image not available';
//                             this.classList.add('broken-image');
//                             this.onerror = null; // Prevent infinite handlers
//                         };
                        
//                         return;
//                     }
                    
//                     // If we can't try another URL, show placeholder
//                     this.src = '/images/broken-image.png';
//                     this.alt = 'Image not available';
//                     this.classList.add('broken-image');
//                 };
                
//                 return; // Exit the first error handler
//             } else {
//                 // We're already using the image endpoint, try direct URL
//                 const directUrl = fixUrl(`uploads/${fileName}`);
                
//                 if (directUrl !== imgSrc) {
//                     this.src = directUrl;
                    
//                     // Final error handler
//                     this.onerror = function() {
//                         console.error('Direct URL fallback failed:', directUrl);
//                         this.src = '/images/broken-image.png';
//                         this.alt = 'Image not available';
//                         this.classList.add('broken-image');
//                         this.onerror = null;
//                     };
                    
//                     return;
//                 }
//             }
//         }
        
//         // If no fallback is possible or we've already tried all options
//         this.src = '/images/broken-image.png';
//         this.alt = 'Image not available';
//         this.classList.add('broken-image');
//     };
// }

// /**
//  * Handler for send button click
//  */
// async function handleSendMessage() {
//     const messageInput = document.getElementById('message-input');
//     const message = messageInput.value.trim();
//     const recipientId = document.querySelector('.user-item.active')?.dataset.userId;

//     if (!message || !recipientId) return;

//     try {
//         const response = await fetch(`${window.baseUrl}/mykentswap/message/send`, {
//             method: 'POST',
//             headers: {
//                 'Content-Type': 'application/json',
//                 'X-Requested-With': 'XMLHttpRequest'
//             },
//             body: JSON.stringify({
//                 receiver_id: recipientId,
//                 message: message
//             }),
//             credentials: 'include'
//         });

//         const data = await response.json();
//         if (data.status === 'success') {
//             messageInput.value = '';
//             loadChatHistory(recipientId);
//             updateContactLastMessage(recipientId, message);
//         }
//     } catch (error) {
//         console.error('Error sending message:', error);
//     }
// }

// /**
//  * Handler for image upload
//  */
// function handleImageUpload(event) {
//     // Check if a contact is selected first
//     const selectedContact = document.querySelector('.user-item.active');
//     if (!selectedContact) {
//         showError('Please select a contact before uploading an image.');
//         // Reset the file input
//         event.target.value = '';
//         return;
//     }
    
//     const file = event.target.files[0];
//     if (file) {
//         // Check file size (limit to 5MB)
//         const maxSize = 5 * 1024 * 1024; // 5MB
//         if (file.size > maxSize) {
//             showError('Image is too large. Maximum size is 5MB.');
//             return;
//         }
        
//         // Check file type
//         if (!file.type.match('image.*')) {
//             showError('Only image files are allowed.');
//             return;
//         }
        
//         // Create preview with loading indicator
//         createImageUploadPreview(file);
        
//         // Send the actual message with image
//         sendMessageWithImage(file);
//     }
// }

// /**
//  * Creates an image upload preview
//  */
// function createImageUploadPreview(file) {
//     const reader = new FileReader();
//     reader.onload = function(e) {
//         const previewContainer = document.createElement('div');
//         previewContainer.className = 'image-preview-container current-user';
//         previewContainer.id = 'current-upload-preview';
//         previewContainer.innerHTML = `
//             <div class="message-content">
//                 <div class="image-preview-wrapper">
//                     <img src="${e.target.result}" class="image-preview" alt="Uploading image...">
//                     <div class="upload-indicator" id="upload-status">Preparing upload...</div>
//                 </div>
//             </div>
//         `;
//         document.getElementById('chat-messages').appendChild(previewContainer);
        
//         // Scroll to show the preview
//         const messagesContainer = document.getElementById('chat-messages');
//         messagesContainer.scrollTop = messagesContainer.scrollHeight;
//     };
//     reader.readAsDataURL(file);
// }

// /**
//  * Sends message with image attachment
//  */
// async function sendMessageWithImage(file) {
//     const messageInput = document.getElementById('message-input');
//     const message = messageInput.value.trim();
//     const recipientId = document.querySelector('.user-item.active')?.dataset.userId;

//     if (!recipientId) {
//         updateUploadStatus('Error: No recipient selected', true);
//         return;
//     }

//     // Update status
//     updateUploadStatus('Uploading...');

//     const formData = new FormData();
//     formData.append('receiver_id', recipientId);
//     formData.append('message', message || '');  // Allow empty message with image
//     formData.append('attachment', file);

//     try {
//         // Fix URL by ensuring no double slashes
//         const uploadUrl = `${window.baseUrl}/mykentswap/message/send`.replace(/([^:]\/)\/+/g, "$1");
        
//         const response = await fetch(uploadUrl, {
//             method: 'POST',
//             body: formData,
//             credentials: 'include'
//         });

//         const responseText = await response.text();
        
//         // Try to parse as JSON
//         let data;
//         try {
//             data = JSON.parse(responseText);
//         } catch (e) {
//             console.error('Failed to parse response as JSON:', e);
//             updateUploadStatus('Server error: Invalid response format', true);
//             return;
//         }

//         if (data.status === 'success') {
//             messageInput.value = '';
            
//             // Remove temporary preview
//             const previewContainer = document.getElementById('current-upload-preview');
//             if (previewContainer) {
//                 previewContainer.remove();
//             }
            
//             // Load updated messages (will append only new ones)
//             loadChatHistory(recipientId);
            
//             // Update contact list without reloading everything
//             updateContactLastMessage(recipientId, data.attachment_url ? 'Sent an image' : message);
//         } else {
//             // Show error from server
//             updateUploadStatus(`Error: ${data.message || 'Upload failed'}`, true);
//         }
//     } catch (error) {
//         console.error('Error sending message with image:', error);
//         updateUploadStatus('Network error: Failed to upload image', true);
//     }
// }

// /**
//  * Updates the upload status indicator
//  */
// function updateUploadStatus(message, isError = false) {
//     const statusElement = document.getElementById('upload-status');
//     if (statusElement) {
//         statusElement.textContent = message;
//         if (isError) {
//             statusElement.style.backgroundColor = 'rgba(220,53,69,0.8)'; // Red background for errors
//         }
//     }
// }

// /**
//  * Opens an image in fullscreen modal
//  */
// function openImageFullscreen(imgSrc) {
//     // Create modal for fullscreen view
//     const modal = document.createElement('div');
//     modal.className = 'image-modal';
//     modal.innerHTML = `
//         <div class="image-modal-content">
//             <span class="close-modal">&times;</span>
//             <img src="${imgSrc}" alt="Fullsize image">
//         </div>
//     `;
    
//     // Add to body
//     document.body.appendChild(modal);
    
//     // Close on click
//     modal.addEventListener('click', function(e) {
//         if (e.target === modal || e.target.className === 'close-modal') {
//             modal.remove();
//         }
//     });
// }