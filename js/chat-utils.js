// /**
//  * Controls loading indicator
//  */
// function showLoading(show) {
//     const loader = document.getElementById('loading-indicator');
//     if (loader) {
//         loader.style.display = show ? 'block' : 'none';
//     }
// }

// /**
//  * Shows error message
//  */
// function showError(message) {
//     // Create or update error notification
//     let errorEl = document.getElementById('error-notification');
    
//     if (!errorEl) {
//         errorEl = document.createElement('div');
//         errorEl.id = 'error-notification';
//         errorEl.className = 'error-notification';
//         document.body.appendChild(errorEl);
//     }
    
//     errorEl.textContent = message;
//     errorEl.style.display = 'block';
    
//     // Auto-hide after 5 seconds
//     setTimeout(() => {
//         errorEl.style.display = 'none';
//     }, 5000);
// }

// /**
//  * Formats timestamp to readable format
//  */
// function formatTime(timestamp) {
//     if (!timestamp) return '';
//     const date = new Date(timestamp);
//     return date.toLocaleString();
// }

// /**
//  * Fix URL path and provide fallback paths
//  */
// function fixUrl(url) {
//     if (!url) return '';
    
//     // If it's already a full URL
//     if (url.startsWith('http')) {
//         // Just fix any double slashes in the path portion
//         let cleanUrl = url.replace(/([^:]\/)\/+/g, "$1");
//         return cleanUrl;
//     }
    
//     // For relative URLs
//     // 1. Remove any leading slashes
//     let cleanUrl = url.replace(/^\/+/, '');
    
//     // 2. If it's an uploads URL, convert to our image endpoint
//     if (!cleanUrl.startsWith('mykentswap/message/image/') && 
//         (cleanUrl.startsWith('uploads/') || cleanUrl.includes('/uploads/'))) {
//         const fileName = cleanUrl.split('/').pop();
//         if (fileName) {
//             cleanUrl = 'mykentswap/message/image/' + fileName;
//         }
//     }
    
//     // 3. Combine with base URL
//     let fullUrl = window.baseUrl ? `${window.baseUrl}/${cleanUrl}` : `/${cleanUrl}`;
    
//     // 4. Fix any double slashes
//     return fullUrl.replace(/([^:]\/)\/+/g, "$1");
// }

// /**
//  * Checks if an image exists at the specified URL
//  */
// function imageExists(url) {
//     try {
//         const http = new XMLHttpRequest();
//         http.open('HEAD', url, false);
//         http.send();
//         return http.status != 404;
//     } catch(e) {
//         return false;
//     }
// }