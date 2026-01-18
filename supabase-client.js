// =====================================================
// Supabase Client Configuration
// =====================================================

// TODO: Replace with your Supabase credentials
const SUPABASE_URL = 'https://sqxneetuyvacqcamvqiy.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_TEd_OKGCvyYbV0MoerQ_Kw_wtgGhJry';

// Initialize Supabase client
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// =====================================================
// Authentication Functions
// =====================================================

const SupabaseAuth = {
    // Sign up new user
    async signUp(email, password, userData) {
        try {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        name: userData.name,
                        name_en: userData.nameEn,
                        phone: userData.phone,
                        city: userData.city,
                        role: userData.role || 'pending'
                    }
                }
            });

            if (error) throw error;
            return { success: true, data };
        } catch (error) {
            console.error('Sign up error:', error);
            return { success: false, error: error.message };
        }
    },

    // Sign in existing user
    async signIn(email, password) {
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password
            });

            if (error) throw error;

            // Fetch user profile
            const profile = await SupabaseDB.getProfile(data.user.id);

            return { success: true, user: data.user, profile };
        } catch (error) {
            console.error('Sign in error:', error);
            return { success: false, error: error.message };
        }
    },

    // Sign out
    async signOut() {
        try {
            const { error } = await supabase.auth.signOut();
            if (error) throw error;
            return { success: true };
        } catch (error) {
            console.error('Sign out error:', error);
            return { success: false, error: error.message };
        }
    },

    // Get current session
    async getSession() {
        const { data: { session } } = await supabase.auth.getSession();
        return session;
    },

    // Get current user
    async getCurrentUser() {
        const { data: { user } } = await supabase.auth.getUser();
        return user;
    },

    // Listen to auth state changes
    onAuthStateChange(callback) {
        return supabase.auth.onAuthStateChange(callback);
    }
};

// =====================================================
// Database Operations
// =====================================================

const SupabaseDB = {
    // ==================== PROFILES ====================

    async getProfile(userId) {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', userId)
            .single();

        if (error) {
            console.error('Get profile error:', error);
            return null;
        }
        return data;
    },

    async updateProfile(userId, updates) {
        const { data, error } = await supabase
            .from('profiles')
            .update(updates)
            .eq('id', userId)
            .select()
            .single();

        if (error) {
            console.error('Update profile error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async deleteProfile(userId) {
        const { error } = await supabase
            .from('profiles')
            .delete()
            .eq('id', userId);

        if (error) {
            console.error('Delete profile error:', error);
            return { success: false, error: error.message };
        }
        return { success: true };
    },

    async updateProfileStatus(userId, status) {
        return this.updateProfile(userId, { role: status });
    },

    async getAllProfiles() {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Get profiles error:', error);
            return [];
        }
        return data;
    },

    async searchProfiles(searchTerm) {
        const { data, error } = await supabase
            .from('profiles')
            .select('*')
            .or(`name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,name_en.ilike.%${searchTerm}%`);

        if (error) {
            console.error('Search profiles error:', error);
            return [];
        }
        return data;
    },

    // ==================== FRIENDSHIPS ====================

    async sendFriendRequest(friendId) {
        const user = await SupabaseAuth.getCurrentUser();
        if (!user) return { success: false, error: 'Not authenticated' };

        const { data, error } = await supabase
            .from('friendships')
            .insert([
                {
                    user_id: user.id,
                    friend_id: friendId,
                    requested_by: user.id,
                    status: 'pending'
                }
            ])
            .select()
            .single();

        if (error) {
            console.error('Send friend request error:', error);
            return { success: false, error: error.message };
        }

        // Create notification for friend
        await this.createNotification(friendId, {
            title: 'طلب صداقة جديد',
            title_en: 'New Friend Request',
            message: 'لديك طلب صداقة جديد',
            message_en: 'You have a new friend request',
            type: 'friend_request',
            link: `/profile/${user.id}`
        });

        return { success: true, data };
    },

    async acceptFriendRequest(friendshipId) {
        const { data, error } = await supabase
            .from('friendships')
            .update({ status: 'accepted' })
            .eq('id', friendshipId)
            .select()
            .single();

        if (error) {
            console.error('Accept friend request error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async rejectFriendRequest(friendshipId) {
        const { data, error } = await supabase
            .from('friendships')
            .update({ status: 'rejected' })
            .eq('id', friendshipId)
            .select()
            .single();

        if (error) {
            console.error('Reject friend request error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async removeFriend(friendshipId) {
        const { error } = await supabase
            .from('friendships')
            .delete()
            .eq('id', friendshipId);

        if (error) {
            console.error('Remove friend error:', error);
            return { success: false, error: error.message };
        }
        return { success: true };
    },

    async getFriends(userId) {
        const { data, error } = await supabase
            .from('friendships')
            .select(`
                *,
                friend:friend_id(id, name, name_en, email, avatar_type, avatar_color, points, level)
            `)
            .eq('user_id', userId)
            .eq('status', 'accepted');

        if (error) {
            console.error('Get friends error:', error);
            return [];
        }
        return data;
    },

    async getPendingFriendRequests(userId) {
        const { data, error } = await supabase
            .from('friendships')
            .select(`
                *,
                requester:requested_by(id, name, name_en, email, avatar_type, avatar_color)
            `)
            .eq('friend_id', userId)
            .eq('status', 'pending');

        if (error) {
            console.error('Get pending requests error:', error);
            return [];
        }
        return data;
    },

    // ==================== COURSES ====================

    async createCourse(courseData) {
        const { data, error } = await supabase
            .from('courses')
            .insert([courseData])
            .select()
            .single();

        if (error) {
            console.error('Create course error:', error);
            return { success: false, error: error.message };
        }

        await this.logActivity({
            activity_type: 'course_created',
            description: `تم إنشاء دورة جديدة: ${courseData.name}`,
            description_en: `New course created: ${courseData.name_en || courseData.name}`
        });

        return { success: true, data };
    },

    async updateCourse(courseId, updates) {
        const { data, error } = await supabase
            .from('courses')
            .update(updates)
            .eq('id', courseId)
            .select()
            .single();

        if (error) {
            console.error('Update course error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async deleteCourse(courseId) {
        const { error } = await supabase
            .from('courses')
            .delete()
            .eq('id', courseId);

        if (error) {
            console.error('Delete course error:', error);
            return { success: false, error: error.message };
        }
        return { success: true };
    },

    async getAllCourses() {
        const { data, error } = await supabase
            .from('courses')
            .select(`
                *,
                teacher:teacher_id(id, name, name_en, email)
            `)
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Get courses error:', error);
            return [];
        }
        return data;
    },

    async enrollStudent(studentId, courseId) {
        const { data, error } = await supabase
            .from('course_enrollments')
            .insert([{ student_id: studentId, course_id: courseId }])
            .select()
            .single();

        if (error) {
            console.error('Enroll student error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async getStudentCourses(studentId) {
        const { data, error } = await supabase
            .from('course_enrollments')
            .select(`
                *,
                course:course_id(*)
            `)
            .eq('student_id', studentId);

        if (error) {
            console.error('Get student courses error:', error);
            return [];
        }
        return data;
    },

    // ==================== PAYMENTS ====================

    async createPayment(paymentData) {
        const { data, error } = await supabase
            .from('payments')
            .insert([paymentData])
            .select()
            .single();

        if (error) {
            console.error('Create payment error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async updatePayment(paymentId, updates) {
        const { data, error } = await supabase
            .from('payments')
            .update(updates)
            .eq('id', paymentId)
            .select()
            .single();

        if (error) {
            console.error('Update payment error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async getStudentPayments(studentId) {
        const { data, error } = await supabase
            .from('payments')
            .select(`
                *,
                course:course_id(name, name_en)
            `)
            .eq('student_id', studentId);

        if (error) {
            console.error('Get student payments error:', error);
            return [];
        }
        return data;
    },

    // ==================== POSTS ====================

    async createPost(content, images = []) {
        const user = await SupabaseAuth.getCurrentUser();
        if (!user) return { success: false, error: 'Not authenticated' };

        const { data, error } = await supabase
            .from('posts')
            .insert([{
                user_id: user.id,
                content,
                images
            }])
            .select()
            .single();

        if (error) {
            console.error('Create post error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async getPosts(limit = 50) {
        const { data, error } = await supabase
            .from('posts')
            .select(`
                *,
                user:user_id(id, name, name_en, avatar_type, avatar_color)
            `)
            .eq('is_public', true)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) {
            console.error('Get posts error:', error);
            return [];
        }
        return data;
    },

    async likePost(postId) {
        const user = await SupabaseAuth.getCurrentUser();
        if (!user) return { success: false, error: 'Not authenticated' };

        const { data, error } = await supabase
            .from('post_likes')
            .insert([{ post_id: postId, user_id: user.id }])
            .select()
            .single();

        if (error) {
            console.error('Like post error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async unlikePost(postId) {
        const user = await SupabaseAuth.getCurrentUser();
        if (!user) return { success: false, error: 'Not authenticated' };

        const { error } = await supabase
            .from('post_likes')
            .delete()
            .eq('post_id', postId)
            .eq('user_id', user.id);

        if (error) {
            console.error('Unlike post error:', error);
            return { success: false, error: error.message };
        }
        return { success: true };
    },

    async commentOnPost(postId, content) {
        const user = await SupabaseAuth.getCurrentUser();
        if (!user) return { success: false, error: 'Not authenticated' };

        const { data, error } = await supabase
            .from('post_comments')
            .insert([{
                post_id: postId,
                user_id: user.id,
                content
            }])
            .select()
            .single();

        if (error) {
            console.error('Comment error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async getPostComments(postId) {
        const { data, error } = await supabase
            .from('post_comments')
            .select(`
                *,
                user:user_id(id, name, name_en, avatar_type, avatar_color)
            `)
            .eq('post_id', postId)
            .order('created_at', { ascending: true });

        if (error) {
            console.error('Get comments error:', error);
            return [];
        }
        return data;
    },

    // ==================== MESSAGES ====================

    async sendMessage(receiverId, content) {
        const user = await SupabaseAuth.getCurrentUser();
        if (!user) return { success: false, error: 'Not authenticated' };

        const { data, error } = await supabase
            .from('messages')
            .insert([{
                sender_id: user.id,
                receiver_id: receiverId,
                content
            }])
            .select()
            .single();

        if (error) {
            console.error('Send message error:', error);
            return { success: false, error: error.message };
        }

        // Create notification
        await this.createNotification(receiverId, {
            title: 'رسالة جديدة',
            title_en: 'New Message',
            message: content.substring(0, 50) + '...',
            message_en: content.substring(0, 50) + '...',
            type: 'message',
            link: `/messages/${user.id}`
        });

        return { success: true, data };
    },

    async getConversation(userId1, userId2) {
        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .or(`and(sender_id.eq.${userId1},receiver_id.eq.${userId2}),and(sender_id.eq.${userId2},receiver_id.eq.${userId1})`)
            .order('created_at', { ascending: true });

        if (error) {
            console.error('Get conversation error:', error);
            return [];
        }
        return data;
    },

    async markMessageAsRead(messageId) {
        const { error } = await supabase
            .from('messages')
            .update({ is_read: true })
            .eq('id', messageId);

        if (error) {
            console.error('Mark as read error:', error);
            return { success: false, error: error.message };
        }
        return { success: true };
    },

    // ==================== NOTIFICATIONS ====================

    async createNotification(userId, notificationData) {
        const { data, error } = await supabase
            .from('notifications')
            .insert([{
                user_id: userId,
                ...notificationData
            }])
            .select()
            .single();

        if (error) {
            console.error('Create notification error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async getNotifications(userId) {
        const { data, error } = await supabase
            .from('notifications')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(50);

        if (error) {
            console.error('Get notifications error:', error);
            return [];
        }
        return data;
    },

    async markNotificationAsRead(notificationId) {
        const { error } = await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('id', notificationId);

        if (error) {
            console.error('Mark notification as read error:', error);
            return { success: false, error: error.message };
        }
        return { success: true };
    },

    // ==================== ACTIVITIES ====================

    async logActivity(activityData) {
        const user = await SupabaseAuth.getCurrentUser();

        const { data, error } = await supabase
            .from('activities')
            .insert([{
                user_id: user?.id,
                ...activityData
            }])
            .select()
            .single();

        if (error) {
            console.error('Log activity error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async getActivities(limit = 50) {
        const { data, error } = await supabase
            .from('activities')
            .select(`
                *,
                user:user_id(id, name, name_en, avatar_type, avatar_color)
            `)
            .order('created_at', { ascending: false })
            .limit(limit);

        if (error) {
            console.error('Get activities error:', error);
            return [];
        }
        return data;
    },

    // ==================== CERTIFICATES ====================

    async saveCertificate(userId, certData) {
        const { data, error } = await supabase
            .from('certificates')
            .insert([{
                student_id: userId,
                ...certData
            }])
            .select()
            .single();

        if (error) {
            console.error('Save certificate error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async verifyCertificate(serialNumber) {
        const { data, error } = await supabase
            .from('certificates')
            .select(`
                *,
                student:student_id(name, name_en)
            `)
            .eq('serial_number', serialNumber)
            .eq('is_valid', true)
            .single();

        if (error) {
            console.error('Verify certificate error:', error);
            return { success: false, error: 'Certificate not found or invalid' };
        }
        return { success: true, data };
    },

    // ==================== PAYMENTS & STUDENT MANAGEMENT ====================

    async getAllPayments() {
        const { data, error } = await supabase
            .from('payments')
            .select(`
                *,
                student:student_id(id, name, name_en, phone),
                course:course_id(name, name_en, teacher_id),
                approved_by_user:approved_by(name)
            `)
            .order('payment_date', { ascending: false });

        if (error) {
            console.error('Get all payments error:', error);
            return [];
        }
        return data;
    },

    async updatePaymentRemaining(paymentId, newPaidAmount) {
        // Get current payment
        const { data: current } = await supabase
            .from('payments')
            .select('paid_amount, total_amount')
            .eq('id', paymentId)
            .single();

        const updatedPaid = parseFloat(current.paid_amount) + parseFloat(newPaidAmount);
        const status = updatedPaid >= parseFloat(current.total_amount) ? 'completed' : 'partial';

        const { data, error } = await supabase
            .from('payments')
            .update({
                paid_amount: updatedPaid,
                status: status
            })
            .eq('id', paymentId)
            .select()
            .single();

        if (error) {
            console.error('Update payment error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    async updateStudentProfile(userId, profileData) {
        const { data, error } = await supabase
            .from('profiles')
            .update(profileData)
            .eq('id', userId)
            .select()
            .single();

        if (error) {
            console.error('Update profile error:', error);
            return { success: false, error: error.message };
        }
        return { success: true, data };
    },

    // ==================== REAL-TIME SUBSCRIPTIONS ====================

    subscribeToMessages(userId, callback) {
        return supabase
            .channel('messages')
            .on('postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'messages',
                    filter: `receiver_id=eq.${userId}`
                },
                callback
            )
            .subscribe();
    },

    subscribeToNotifications(userId, callback) {
        return supabase
            .channel('notifications')
            .on('postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'notifications',
                    filter: `user_id=eq.${userId}`
                },
                callback
            )
            .subscribe();
    },

    subscribeToFriendRequests(userId, callback) {
        return supabase
            .channel('friend_requests')
            .on('postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'friendships',
                    filter: `friend_id=eq.${userId}`
                },
                callback
            )
            .subscribe();
    }
};

// Export for use in other files
window.SupabaseAuth = SupabaseAuth;
window.SupabaseDB = SupabaseDB;
