// function loadUsers() {
//     $.ajax({
//         url: '/api/friends', // Adjust this if the endpoint is different
//         type: 'GET',
//         success: function(response) {
//             const usersList = response.users;
//             $('#usersContainer').empty(); // Clear existing users list

//             usersList.forEach(user => {
//                 $('#usersContainer').append(`
//                     <div class="user-item">
//                         <span>${user.username}</span>
//                         <button onclick="messageUser(${user.id})">Message</button>
//                     </div>
//                 `);
//             });
//         },
//         error: function(xhr, status, error) {
//             console.error('Error loading users:', error);
//             alert('Failed to load users: ' + xhr.responseJSON.message);
//         }
//     });
// }

// function messageUser(userId) {
//     // Logic to initiate messaging with the selected user
//     alert('Initiating chat with user ID: ' + userId);
//     // You can redirect to a messaging interface or open a chat window here
// }