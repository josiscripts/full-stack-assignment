const { NextRequest, NextResponse } = require('next/server');
const { createApiSupabaseClient } = require('@/lib/supabase-server');
const { requireAuthAndPermission, handleGuardError } = require('@/lib/server-guards');
const { Permission } = require('@/lib/permissions');
const { logger } = require('@/lib/debug-logger');
const { isValidUUID } = require('@/lib/validation-helpers');

/**
 * DELETE /api/users/[id]
 *
 * Delete a user from the organization.
 *
 * Requirements:
 * - Authenticated user with MANAGE_USER_ROLES permission
 * - Valid UUID for user ID
 *
 * Process:
 * 1. Validate user ID format
 * 2. Check authentication and permission
 * 3. Verify user exists
 * 4. Delete user_roles (foreign key constraint)
 * 5. Delete user_profile record
 *
 * Returns:
 * - 200: User deleted successfully
 * - 400: Invalid user ID format
 * - 401: Unauthorized (no auth token)
 * - 403: Forbidden (insufficient permissions)
 * - 404: User not found
 * - 500: Database error
 */
async function DELETE(request, { params }) {
  try {
    const { id: userId } = await params;

    // Validate user ID format
    if (!isValidUUID(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID format' },
        { status: 400 }
      );
    }

    // Check authentication and MANAGE_USER_ROLES permission
    await requireAuthAndPermission(Permission.MANAGE_USER_ROLES, {}, request);

    // Create authenticated Supabase client
    const supabase = createApiSupabaseClient(request);
    if (!supabase) {
      logger.error('Supabase client not available', {
        action: 'deleteUser',
        userId,
      });
      return NextResponse.json(
        { error: 'Database connection failed' },
        { status: 500 }
      );
    }

    // Verify user exists and get details
    const { data: user, error: fetchError } = await supabase
      .from('user_profiles')
      .select('id, name, email, is_superadmin')
      .eq('id', userId)
      .single();

    if (fetchError || !user) {
      logger.warn('User not found for deletion', {
        action: 'deleteUser',
        userId,
      });
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    // Prevent deletion of superadmin users
    if (user.is_superadmin) {
      logger.warn('Attempted to delete superadmin user', {
        action: 'deleteUser',
        userId,
        userName: user.name,
      });
      return NextResponse.json(
        { error: 'Cannot delete superadmin users' },
        { status: 403 }
      );
    }

    // Delete user roles first (foreign key constraint)
    const { error: rolesDeleteError } = await supabase
      .from('user_roles')
      .delete()
      .eq('user_id', userId);

    if (rolesDeleteError) {
      logger.error('Error deleting user roles', {
        action: 'deleteUser',
        userId,
        error: rolesDeleteError.message,
      });
      return NextResponse.json(
        { error: 'Failed to remove user roles' },
        { status: 500 }
      );
    }

    // Delete user profile
    const { error: userDeleteError } = await supabase
      .from('user_profiles')
      .delete()
      .eq('id', userId);

    if (userDeleteError) {
      logger.error('Error deleting user profile', {
        action: 'deleteUser',
        userId,
        error: userDeleteError.message,
      });
      return NextResponse.json(
        { error: 'Failed to delete user' },
        { status: 500 }
      );
    }

    // Log successful deletion
    logger.info('User deleted successfully', {
      action: 'deleteUser',
      userId,
      userName: user.name,
      userEmail: user.email,
    });

    return NextResponse.json({
      success: true,
      message: `User ${user.name} deleted successfully`,
    });
  } catch (error) {
    return handleGuardError(error);
  }
}

// Export the DELETE handler
exports.DELETE = DELETE;
