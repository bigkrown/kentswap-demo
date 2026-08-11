// /**
//  * Loads specific contact data
//  */
// async function loadContactUser(contactUserId) {
//     try {
//         showLoading(true);
        
//         // Get user data
//         const response = await fetch(`${window.baseUrl}/mykentswap/message/users?contact_user_id=${contactUserId}&user_id=${window.currentUserId}`, {
//             credentials: 'include',
//             headers: {
//                 'X-Requested-With': 'XMLHttpRequest'
//             }
//         });

//         if (!response.ok) {
//             throw new Error(`HTTP error! status: ${response.status}`);
//         }

//         const data = await response.json();
        
//         // Handle auth errors
//         if (data.status === 'auth_error') {
//             window.location.href = data.redirect || '/login';
//             return;
//         }

//         // Display users if available
//         if (data.status === 'success') {
//             if (data.users && data.users.length > 0) {
//                 renderUserList(data.users, contactUserId);
//             } else {
//                 console.error("No users returned from server");
                
//                 // Try direct user details lookup
//                 try {
//                     const userData = await fetchUserDetails(contactUserId);
//                     if (userData) {
//                         forceAddContact(userData);
//                         return;
//                     }
//                 } catch (userError) {
//                     console.error("Error fetching user details:", userError);
//                 }
                
//                 // Show error if all attempts fail
//                 document.getElementById('user-list-container').innerHTML = 
//                     '<div class="no-contacts">User not found</div>';
//             }
//         }
//     } catch (error) {
//         console.error('Error:', error);
//         showError('Failed to load messages. Please try again.');
//     } finally {
//         showLoading(false);
//     }
// }

// /**
//  * Fetch user details
//  */
// async function fetchUserDetails(userId) {
//     const userResponse = await fetch(`${window.baseUrl}/mykentswap/message/getUserDetails?user_id=${userId}`, {
//         credentials: 'include',
//         headers: {
//             'X-Requested-With': 'XMLHttpRequest'
//         }
//     });
    
//     if (userResponse.ok) {
//         const userData = await userResponse.json();
//         if (userData.status === 'success') {
//             return {
//                 id: userData.user.id,
//                 display_name: userData.user.display_name,
//                 profile_picture: userData.user.profile_picture || '/images/user-profile-default.png'
//             };
//         }
//     }
//     return null;
// }

// /**
//  * Loads all contacts/conversations
//  */
// async function loadAllContacts() {
//     try {
//         showLoading(true);
        
//         // Handle pending contact
//         if (window.pendingContactInfo && window.currentUserId) {
//             const pendingContact = window.pendingContactInfo;
//             window.pendingContactInfo = null;
//             setTimeout(() => forceAddContact(pendingContact), 100);
//         }
        
//         // Use ID from page element if available
//         const userIdElement = document.getElementById('current-user-id');
//         if (userIdElement && userIdElement.value && !window.currentUserId) {
//             window.currentUserId = userIdElement.value;
//         }
        
//         // Check for user ID
//         if (!window.currentUserId) {
//             document.getElementById('user-list-container').innerHTML = 
//                 '<div class="auth-error">Cannot load contacts. Please refresh the page or try logging in again.</div>';
//             document.getElementById('chat-messages').innerHTML = 
//                 '<div class="no-messages">Please log in to view messages</div>';
//             showLoading(false);
//             return Promise.resolve();
//         }
        
//         // Fetch contacts
//         const response = await fetch(`${window.baseUrl}/mykentswap/message/users?user_id=${window.currentUserId}`, {
//             credentials: 'include',
//             headers: {
//                 'X-Requested-With': 'XMLHttpRequest'
//             }
//         });

//         if (!response.ok) {
//             throw new Error(`HTTP error! status: ${response.status}`);
//         }

//         const data = await response.json();
        
//         if (data.status === 'success') {
//             renderUserList(data.users);
//             document.getElementById('chat-messages').innerHTML = 
//                 '<div class="no-messages">Select a contact to view messages</div>';
//         }
        
//         return Promise.resolve();
//     } catch (error) {
//         console.error('Error loading contacts:', error);
//         showError('Failed to load contacts. Please try again.');
//         return Promise.reject(error);
//     } finally {
//         showLoading(false);
//     }
// }

// /**
//  * Adds a contact to conversation list even if no previous messages
//  */
// function forceAddContact(contactInfo) {
//     loadAllContacts().then(() => {
//         // Check if already in list
//         const existingContact = document.querySelector(`.user-item[data-user-id="${contactInfo.id}"]`);
//         if (existingContact) {
//             existingContact.click();
//             return;
//         }
        
//         // Add contact to the list
//         const container = document.getElementById('user-list-container');
//         if (!container) return;
        
//         // Create contact element
//         const contactElement = document.createElement('div');
//         contactElement.className = 'user-item active';
//         contactElement.dataset.userId = contactInfo.id;
//         contactElement.innerHTML = `
//             <img src="${contactInfo.profile_picture}" alt="${contactInfo.display_name}">
//             <div class="user-info">
//                 <h5>${contactInfo.display_name}</h5>
//                 <p class="new-contact">New contact</p>
//             </div>
//         `;
        
//         // Add to top of list
//         if (container.firstChild) {
//             container.insertBefore(contactElement, container.firstChild);
//         } else {
//             container.appendChild(contactElement);
//         }
        
//         // Set up click handler
//         contactElement.addEventListener('click', function() {
//             document.querySelectorAll('.user-item').forEach(item => {
//                 item.classList.remove('active');
//             });
//             this.classList.add('active');
            
//             // Set up empty chat
//             document.getElementById('active-user').textContent = contactInfo.display_name;
//             document.getElementById('chat-messages').innerHTML = '<div class="no-messages">No messages yet. Start a conversation!</div>';
//             document.getElementById('message-input').disabled = false;
            
//             // Update URL
//             const newUrl = `${window.baseUrl}/mykentswap/message?contact_user_id=${contactInfo.id}`;
//             history.pushState({}, '', newUrl);
//         });
        
//         // Select this contact
//         contactElement.click();
//     });
// }

// /**
//  * Displays the list of contacts/conversations
//  */
// function renderUserList(users, activeContactId) {
//     const container = document.getElementById('user-list-container');
//     if (!container) return;
    
//     // Show empty state if needed
//     if (users.length === 0) {
//         container.innerHTML = '<div class="no-contacts">No contacts found</div>';
//         return;
//     }
    
//     // Create user list HTML
//     let html = '';
//     users.forEach(user => {
//         profile_picture = imageExists(window.baseUrl+'/'+user.profile_picture)?window.baseUrl+'/'+user.profile_picture: '/images/user-profile-default.png';
//         html += `
//         <div class="user-item ${user.id == activeContactId ? 'active' : ''}" 
//              data-user-id="${user.id}">
//             <img src="${profile_picture}" alt="${user.display_name}">
//             <div class="user-info">
//                 <h5>${user.display_name}</h5>
//                 ${user.lastMessage ? `
//                 <p class="last-message">${user.lastMessage}</p>
//                 <small>${formatTime(user.lastMessageTime)}</small>
//                 ` : `
//                 <p class="new-contact">New contact</p>
//                 `}
//             </div>
//         </div>`;
//     });
    
//     container.innerHTML = html;
//     setupContactEvents();
// }

// /**
//  * Updates a contact's last message without reloading the whole contact list
//  */
// function updateContactLastMessage(contactId, messageText) {
//     const contactEl = document.querySelector(`.user-item[data-user-id="${contactId}"]`);
//     if (contactEl) {
//         // Update last message text
//         const lastMessageEl = contactEl.querySelector('.last-message');
//         if (lastMessageEl) {
//             lastMessageEl.textContent = messageText;
//         } else {
//             // If no last message element exists, create one
//             const userInfo = contactEl.querySelector('.user-info');
//             if (userInfo) {
//                 // Replace "New contact" with last message
//                 const newContactEl = userInfo.querySelector('.new-contact');
//                 if (newContactEl) {
//                     newContactEl.remove();
//                 }
                
//                 const lastMessageP = document.createElement('p');
//                 lastMessageP.className = 'last-message';
//                 lastMessageP.textContent = messageText;
                
//                 const timeEl = document.createElement('small');
//                 timeEl.textContent = formatTime(new Date());
                
//                 userInfo.appendChild(lastMessageP);
//                 userInfo.appendChild(timeEl);
//             }
//         }
        
//         // Update time
//         const timeEl = contactEl.querySelector('small');
//         if (timeEl) {
//             timeEl.textContent = formatTime(new Date());
//         }
        
//         // Move contact to top of list
//         const container = contactEl.parentElement;
//         if (container && container.firstChild !== contactEl) {
//             container.insertBefore(contactEl, container.firstChild);
//         }
//     }
// }