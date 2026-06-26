'use client';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Shield } from 'lucide-react';
import { RoleGuard } from '@/components/role-guard';
import { Permission } from '@/lib/permissions';
import { UsersTable } from '@/components/admin/users-table';
import { RolesList } from '@/components/admin/roles-list';

/**
 * Admin Dashboard Page
 *
 * Central administration interface for managing users and roles.
 * Protected by RoleGuard with MANAGE_USER_ROLES permission.
 *
 * Route: /admin (via (main) route group)
 * Guard: Permission.MANAGE_USER_ROLES
 *
 * Features:
 * - User management: search, filter, delete
 * - Role management: view, edit inline, hierarchy visualization
 * - Real-time data synchronization via SWR
 * - Permission-based access control
 */
export default function AdminDashboardPage() {
  return (
    <RoleGuard requiredPermission={Permission.MANAGE_USER_ROLES}>
      <div className="container mx-auto py-6 space-y-6">
        {/* Page Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Administration</h1>
          <p className="text-muted-foreground mt-2">
            Manage users and roles for your organization
          </p>
        </div>

        {/* Admin Dashboard Card */}
        <Card>
          <CardHeader>
            <CardTitle>Admin Panel</CardTitle>
            <CardDescription>
              Control and manage system users and roles
            </CardDescription>
          </CardHeader>

          <CardContent>
            {/* Tabs Navigation */}
            <Tabs defaultValue="users" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="users" className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Users
                </TabsTrigger>
                <TabsTrigger value="roles" className="flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Roles
                </TabsTrigger>
              </TabsList>

              {/* Users Tab Content */}
              <TabsContent value="users" className="mt-6">
                <UsersTable />
              </TabsContent>

              {/* Roles Tab Content */}
              <TabsContent value="roles" className="mt-6">
                <RolesList />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </RoleGuard>
  );
}
