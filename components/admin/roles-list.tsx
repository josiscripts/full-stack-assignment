'use client';

import { useState, useRef, useEffect } from 'react';
import useSWR from 'swr';
import { toast } from 'sonner';
import { AlertCircle, Shield, Loader2, Edit2, Check, X } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Role } from '@/lib/rbac-types';
import { apiFetch } from '@/lib/api-config';

/**
 * API Response type for roles endpoint
 */
interface RolesResponse {
  roles: Array<
    Role & {
      user_count?: number;
      departments?: { id: string; name: string } | null;
    }
  >;
}

/**
 * RolesList Component
 *
 * Displays a table of system roles with inline editing capability.
 * Data is fetched from /api/roles via SWR.
 *
 * Features:
 * - List all roles sorted by hierarchy level (higher first)
 * - Inline editing of role names by clicking on the name
 * - Save changes via PATCH /api/roles/[roleId] with explicit Save button
 * - Cancel editing with Escape key or Cancel button
 * - Auto-focus and select on entering edit mode
 * - Validation: prevents saving empty or unchanged names
 * - Loading skeleton UI and error handling
 * - Toast notifications for success/error feedback
 * - Role statistics: total roles, system roles, users assigned
 * - Shows role metadata: description, department, hierarchy level, user count, type (system/custom)
 */
export function RolesList() {
  const [editingRoleId, setEditingRoleId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch roles via SWR
  const { data, isLoading, error, mutate } = useSWR<RolesResponse>(
    '/api/roles',
    undefined,
    {
      revalidateOnFocus: false,
      dedupingInterval: 30000,
    }
  );

  // Auto-focus and select input when entering edit mode
  useEffect(() => {
    if (editingRoleId && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editingRoleId]);

  // Sort roles by hierarchy_level (descending: higher level first)
  const sortedRoles = data?.roles
    ? [...data.roles].sort((a, b) => b.hierarchy_level - a.hierarchy_level)
    : [];

  /**
   * Save role name changes via PATCH request
   */
  const handleSaveRoleName = async (roleId: string, newName: string) => {
    // Validate input
    if (!newName.trim()) {
      toast.error('Role name cannot be empty');
      return;
    }

    // Check if name actually changed
    const originalRole = data?.roles.find((r) => r.id === roleId);
    if (newName === originalRole?.name) {
      setEditingRoleId(null);
      return;
    }

    setIsSaving(true);
    try {
      const response = await apiFetch(`/api/roles/${roleId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newName.trim() }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update role');
      }

      // Revalidate roles list
      await mutate();

      toast.success('Role updated successfully');
      setEditingRoleId(null);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      toast.error(errorMessage);
      console.error('Error updating role:', err);
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Handle keyboard events in edit mode
   */
  const handleInputKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    roleId: string
  ) => {
    if (e.key === 'Enter') {
      handleSaveRoleName(roleId, editingName);
    } else if (e.key === 'Escape') {
      setEditingRoleId(null);
    }
  };

  /**
   * Handle blur (focus loss) - auto-save if name changed
   */
  const handleInputBlur = (roleId: string) => {
    const originalRole = data?.roles.find((r) => r.id === roleId);
    if (editingName.trim() && editingName !== originalRole?.name) {
      handleSaveRoleName(roleId, editingName);
    } else {
      setEditingRoleId(null);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-2">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-14 w-full" />
        ))}
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>
          Failed to load roles. Please try again later.
        </AlertDescription>
      </Alert>
    );
  }

  const roles = data?.roles || [];

  return (
    <div className="space-y-6">
      {/* Roles Table */}
      {sortedRoles.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-sm text-muted-foreground">
            No roles in the system
          </p>
        </div>
      ) : (
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50 hover:bg-muted/50">
                <TableHead className="font-semibold">Role Name</TableHead>
                <TableHead className="font-semibold">Description</TableHead>
                <TableHead className="font-semibold">Department</TableHead>
                <TableHead className="text-center font-semibold">
                  Level
                </TableHead>
                <TableHead className="text-center font-semibold">
                  Users
                </TableHead>
                <TableHead className="text-right font-semibold">Type</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedRoles.map((role) => (
                <TableRow key={role.id} className="hover:bg-muted/50">
                  {/* Role Name - Inline Editable */}
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-muted-foreground" />

                      {editingRoleId === role.id ? (
                        // Edit Mode
                        <div className="flex items-center gap-2 flex-1">
                          <Input
                            ref={inputRef}
                            type="text"
                            value={editingName}
                            onChange={(e) => setEditingName(e.target.value)}
                            onKeyDown={(e) => handleInputKeyDown(e, role.id)}
                            disabled={isSaving}
                            className="h-8 w-40 text-sm"
                            placeholder="Enter role name"
                            autoComplete="off"
                          />
                          {/* Save Button */}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleSaveRoleName(role.id, editingName)}
                            disabled={isSaving || !editingName.trim()}
                            className="h-8 w-8 p-0 hover:bg-green-500/20 hover:text-green-600"
                            title="Save (Enter)"
                          >
                            {isSaving ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Check className="h-4 w-4" />
                            )}
                          </Button>

                          {/* Cancel Button */}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditingRoleId(null)}
                            disabled={isSaving}
                            className="h-8 w-8 p-0 hover:bg-red-500/20 hover:text-red-600"
                            title="Cancel (Esc)"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        // View Mode
                        <button
                          onClick={() => {
                            setEditingRoleId(role.id);
                            setEditingName(role.name);
                          }}
                          className="group flex items-center gap-2 hover:text-primary transition-colors"
                          title="Click to edit role name"
                        >
                          <span>{role.name}</span>
                          <Edit2 className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      )}
                    </div>
                  </TableCell>

                  {/* Description */}
                  <TableCell className="text-sm text-muted-foreground max-w-xs">
                    {role.description ? (
                      <span title={role.description} className="line-clamp-2">
                        {role.description}
                      </span>
                    ) : (
                      <span className="italic text-xs">No description</span>
                    )}
                  </TableCell>

                  {/* Department */}
                  <TableCell>
                    {role.departments ? (
                      <Badge variant="outline" className="text-xs">
                        {role.departments.name}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
                  </TableCell>

                  {/* Hierarchy Level */}
                  <TableCell className="text-center">
                    <div className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-muted text-sm font-medium">
                      {role.hierarchy_level}
                    </div>
                  </TableCell>

                  {/* User Count */}
                  <TableCell className="text-center">
                    <span className="font-semibold text-sm">
                      {role.user_count || 0}
                    </span>
                  </TableCell>

                  {/* Role Type */}
                  <TableCell className="text-right">
                    {role.is_system_role ? (
                      <Badge variant="secondary" className="text-xs">
                        System
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs">
                        Custom
                      </Badge>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Summary Statistics */}
      {sortedRoles.length > 0 && (
        <div className="grid grid-cols-3 gap-4 p-4 bg-muted rounded-lg">
          <div className="text-center">
            <p className="text-2xl font-bold">{sortedRoles.length}</p>
            <p className="text-xs text-muted-foreground">Total Roles</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">
              {sortedRoles.filter((r) => r.is_system_role).length}
            </p>
            <p className="text-xs text-muted-foreground">System Roles</p>
          </div>
          <div className="text-center">
            <p className="text-2xl font-bold">
              {sortedRoles.reduce((sum, r) => sum + (r.user_count || 0), 0)}
            </p>
            <p className="text-xs text-muted-foreground">Users Assigned</p>
          </div>
        </div>
      )}
    </div>
  );
}
