// =====================================================
// Friends System - Like Facebook
// =====================================================

const FriendsSystem = {
    // Current user's friends list
    friends: [],
    pendingRequests: [],
    sentRequests: [],

    // Initialize friends system
    async init() {
        const user = await SupabaseAuth.getCurrentUser();
        if (!user) return;

        await this.loadFriends();
        await this.loadPendingRequests();
        this.setupRealtimeSubscription();
    },

    // Load user's friends
    async loadFriends() {
        const user = await SupabaseAuth.getCurrentUser();
        if (!user) return;

        this.friends = await SupabaseDB.getFriends(user.id);
        this.updateFriendsUI();
    },

    // Load pending friend requests
    async loadPendingRequests() {
        const user = await SupabaseAuth.getCurrentUser();
        if (!user) return;

        this.pendingRequests = await SupabaseDB.getPendingFriendRequests(user.id);
        this.updatePendingRequestsUI();
    },

    // Send friend request
    async sendRequest(friendId) {
        const result = await SupabaseDB.sendFriendRequest(friendId);

        if (result.success) {
            showNotification(
                AppState.language === 'ar' ? 'تم إرسال طلب الصداقة' : 'Friend request sent',
                'success'
            );
            await this.loadFriends();
        } else {
            showNotification(
                AppState.language === 'ar' ? 'فشل إرسال الطلب' : 'Failed to send request',
                'error'
            );
        }

        return result;
    },

    // Accept friend request
    async acceptRequest(friendshipId) {
        const result = await SupabaseDB.acceptFriendRequest(friendshipId);

        if (result.success) {
            showNotification(
                AppState.language === 'ar' ? 'تم قبول طلب الصداقة' : 'Friend request accepted',
                'success'
            );
            await this.loadFriends();
            await this.loadPendingRequests();
        } else {
            showNotification(
                AppState.language === 'ar' ? 'فشل قبول الطلب' : 'Failed to accept request',
                'error'
            );
        }

        return result;
    },

    // Reject friend request
    async rejectRequest(friendshipId) {
        const result = await SupabaseDB.rejectFriendRequest(friendshipId);

        if (result.success) {
            showNotification(
                AppState.language === 'ar' ? 'تم رفض طلب الصداقة' : 'Friend request rejected',
                'success'
            );
            await this.loadPendingRequests();
        }

        return result;
    },

    // Remove friend
    async removeFriend(friendshipId) {
        const confirmed = confirm(
            AppState.language === 'ar'
                ? 'هل أنت متأكد من إزالة هذا الصديق؟'
                : 'Are you sure you want to remove this friend?'
        );

        if (!confirmed) return;

        const result = await SupabaseDB.removeFriend(friendshipId);

        if (result.success) {
            showNotification(
                AppState.language === 'ar' ? 'تم إزالة الصديق' : 'Friend removed',
                'success'
            );
            await this.loadFriends();
        }

        return result;
    },

    // Setup real-time subscription for friend requests
    setupRealtimeSubscription() {
        const user = SupabaseAuth.getCurrentUser();
        if (!user) return;

        SupabaseDB.subscribeToFriendRequests(user.id, (payload) => {
            console.log('New friend request:', payload);
            this.loadPendingRequests();

            // Show notification
            showNotification(
                AppState.language === 'ar'
                    ? 'لديك طلب صداقة جديد!'
                    : 'You have a new friend request!',
                'info'
            );
        });
    },

    // Update friends list UI
    updateFriendsUI() {
        const container = document.getElementById('friendsListContainer');
        if (!container) return;

        if (this.friends.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-user-friends"></i>
                    <p>${AppState.language === 'ar' ? 'لا يوجد أصدقاء حالياً' : 'No friends yet'}</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.friends.map(friendship => {
            const friend = friendship.friend;
            return `
                <div class="friend-card glass-card" data-friend-id="${friend.id}">
                    <div class="friend-avatar">
                        <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(friend.name)}&background=${friend.avatar_color?.replace('#', '')}&color=fff" 
                             alt="${friend.name}">
                        <div class="friend-status online"></div>
                    </div>
                    <div class="friend-info">
                        <h4>${AppState.language === 'ar' ? friend.name : friend.name_en || friend.name}</h4>
                        <p class="friend-level">${friend.level || 'Beginner'}</p>
                        <p class="friend-points">
                            <i class="fas fa-star"></i> ${friend.points || 0} ${AppState.language === 'ar' ? 'نقطة' : 'points'}
                        </p>
                    </div>
                    <div class="friend-actions">
                        <button class="btn btn-sm btn-primary" onclick="FriendsSystem.viewProfile('${friend.id}')">
                            <i class="fas fa-user"></i>
                            <span>${AppState.language === 'ar' ? 'الملف الشخصي' : 'Profile'}</span>
                        </button>
                        <button class="btn btn-sm btn-secondary" onclick="FriendsSystem.sendMessage('${friend.id}')">
                            <i class="fas fa-envelope"></i>
                            <span>${AppState.language === 'ar' ? 'رسالة' : 'Message'}</span>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="FriendsSystem.removeFriend('${friendship.id}')">
                            <i class="fas fa-user-minus"></i>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    },

    // Update pending requests UI
    updatePendingRequestsUI() {
        const container = document.getElementById('pendingRequestsContainer');
        if (!container) return;

        const badge = document.getElementById('friendRequestsBadge');
        if (badge) {
            badge.textContent = this.pendingRequests.length;
            badge.style.display = this.pendingRequests.length > 0 ? 'block' : 'none';
        }

        if (this.pendingRequests.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <p>${AppState.language === 'ar' ? 'لا توجد طلبات صداقة' : 'No pending requests'}</p>
                </div>
            `;
            return;
        }

        container.innerHTML = this.pendingRequests.map(request => {
            const requester = request.requester;
            return `
                <div class="friend-request-card glass-card">
                    <div class="request-avatar">
                        <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(requester.name)}&background=${requester.avatar_color?.replace('#', '')}&color=fff" 
                             alt="${requester.name}">
                    </div>
                    <div class="request-info">
                        <h4>${AppState.language === 'ar' ? requester.name : requester.name_en || requester.name}</h4>
                        <p class="request-email">${requester.email}</p>
                        <p class="request-time">${formatTimeAgo(request.created_at)}</p>
                    </div>
                    <div class="request-actions">
                        <button class="btn btn-sm btn-success" onclick="FriendsSystem.acceptRequest('${request.id}')">
                            <i class="fas fa-check"></i>
                            <span>${AppState.language === 'ar' ? 'قبول' : 'Accept'}</span>
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="FriendsSystem.rejectRequest('${request.id}')">
                            <i class="fas fa-times"></i>
                            <span>${AppState.language === 'ar' ? 'رفض' : 'Reject'}</span>
                        </button>
                    </div>
                </div>
            `;
        }).join('');
    },

    // View friend's profile
    viewProfile(friendId) {
        // Navigate to profile page
        navigateToPage('profile', { userId: friendId });
    },

    // Send message to friend
    sendMessage(friendId) {
        // Navigate to messages page
        navigateToPage('chat', { userId: friendId });
    },

    // Search for users to add as friends
    async searchUsers(searchTerm) {
        if (!searchTerm || searchTerm.length < 2) return [];

        const users = await SupabaseDB.searchProfiles(searchTerm);
        const currentUser = await SupabaseAuth.getCurrentUser();

        // Filter out current user and existing friends
        const friendIds = this.friends.map(f => f.friend_id);
        return users.filter(user =>
            user.id !== currentUser.id &&
            !friendIds.includes(user.id)
        );
    },

    // Render user search results
    renderSearchResults(users, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        if (users.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-search"></i>
                    <p>${AppState.language === 'ar' ? 'لا توجد نتائج' : 'No results found'}</p>
                </div>
            `;
            return;
        }

        container.innerHTML = users.map(user => `
            <div class="user-search-card glass-card">
                <div class="user-avatar">
                    <img src="https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=${user.avatar_color?.replace('#', '')}&color=fff" 
                         alt="${user.name}">
                </div>
                <div class="user-info">
                    <h4>${AppState.language === 'ar' ? user.name : user.name_en || user.name}</h4>
                    <p class="user-email">${user.email}</p>
                    <p class="user-role">
                        <i class="fas fa-${user.role === 'teacher' ? 'chalkboard-teacher' : user.role === 'admin' ? 'user-shield' : 'user-graduate'}"></i>
                        ${user.role}
                    </p>
                </div>
                <div class="user-actions">
                    <button class="btn btn-sm btn-primary" onclick="FriendsSystem.sendRequest('${user.id}')">
                        <i class="fas fa-user-plus"></i>
                        <span>${AppState.language === 'ar' ? 'إضافة صديق' : 'Add Friend'}</span>
                    </button>
                </div>
            </div>
        `).join('');
    }
};

// Helper function to format time ago
function formatTimeAgo(timestamp) {
    const now = new Date();
    const time = new Date(timestamp);
    const diff = Math.floor((now - time) / 1000); // seconds

    if (diff < 60) {
        return AppState.language === 'ar' ? 'الآن' : 'Just now';
    } else if (diff < 3600) {
        const mins = Math.floor(diff / 60);
        return AppState.language === 'ar'
            ? `منذ ${mins} دقيقة`
            : `${mins} minute${mins > 1 ? 's' : ''} ago`;
    } else if (diff < 86400) {
        const hours = Math.floor(diff / 3600);
        return AppState.language === 'ar'
            ? `منذ ${hours} ساعة`
            : `${hours} hour${hours > 1 ? 's' : ''} ago`;
    } else {
        const days = Math.floor(diff / 86400);
        return AppState.language === 'ar'
            ? `منذ ${days} يوم`
            : `${days} day${days > 1 ? 's' : ''} ago`;
    }
}

// Export for global use
window.FriendsSystem = FriendsSystem;
