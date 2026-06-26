/**
 * Create seed users for testing
 *
 * This script creates test users in Supabase auth.users
 * The user_profiles are created automatically by database trigger
 *
 * Usage: npx tsx scripts/create-seed-users.ts
 *
 * Requirements:
 * - Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 * - The roles must already exist (run supabase/seed-roles.sql first)
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  console.error('Set these in .env.local');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

interface SeedUser {
  email: string;
  password: string;
  name: string;
  roles: string[];
  isAdmin?: boolean;
  isSuperadmin?: boolean;
  isClient?: boolean;
}

const SEED_USERS: SeedUser[] = [
  {
    email: 'superadmin@test.local',
    password: 'Test1234!',
    name: 'SuperAdmin User',
    roles: ['aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'],
    isSuperadmin: true,
  },
  {
    email: 'exec@test.local',
    password: 'Test1234!',
    name: 'Executive Director',
    roles: ['dddddddd-dddd-dddd-dddd-dddddddddddd'],
  },
  {
    email: 'manager@test.local',
    password: 'Test1234!',
    name: 'Account Manager',
    roles: ['eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'],
  },
  {
    email: 'pm@test.local',
    password: 'Test1234!',
    name: 'Project Manager',
    roles: ['ffffffff-ffff-ffff-ffff-ffffffffffff'],
  },
  {
    email: 'admin@test.local',
    password: 'Test1234!',
    name: 'Admin User',
    roles: ['77777777-7777-7777-7777-777777777777'],
    isAdmin: true,
  },
  {
    email: 'designer@test.local',
    password: 'Test1234!',
    name: 'Senior Designer',
    roles: ['10101010-1010-1010-1010-101010101010'],
  },
  {
    email: 'dev@test.local',
    password: 'Test1234!',
    name: 'Senior Developer',
    roles: ['30303030-3030-3030-3030-303030303030'],
  },
  {
    email: 'contributor@test.local',
    password: 'Test1234!',
    name: 'Contributor',
    roles: ['70707070-7070-7070-7070-707070707070'],
  },
  {
    email: 'client@test.local',
    password: 'Test1234!',
    name: 'Client User',
    roles: ['bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'],
    isClient: true,
  },
];

async function createSeedUsers() {
  console.log('🌱 Creating seed users in Supabase...\n');

  let created = 0;
  let skipped = 0;
  let failed = 0;

  for (const user of SEED_USERS) {
    try {
      console.log(`📝 Creating ${user.email}...`);

      // Create user - Supabase will handle duplicates
      const { data, error } = await supabase.auth.admin.createUser({
        email: user.email,
        password: user.password,
        email_confirm: true,
        user_metadata: {
          name: user.name,
        },
      });

      if (error) {
        // Check if user already exists
        if (error.message?.includes('already registered') || error.message?.includes('User already')) {
          console.log(`⏭️  Skipping ${user.email} (already exists)`);
          skipped++;
          continue;
        }
        console.error(`   ❌ Failed: ${error.message}`);
        failed++;
        continue;
      }

      if (!data.user) {
        console.error(`   ❌ Failed: No user returned`);
        failed++;
        continue;
      }

      console.log(`   ✓ Created (ID: ${data.user.id})`);

      // Update user_profiles with additional metadata
      const { error: profileError } = await supabase
        .from('user_profiles')
        .update({
          name: user.name,
          is_superadmin: user.isSuperadmin ?? false,
          is_client: user.isClient ?? false,
        })
        .eq('id', data.user.id);

      if (profileError) {
        console.error(`   ⚠️  Profile update failed: ${profileError.message}`);
      }

      // Assign roles
      if (user.roles.length > 0) {
        const roleAssignments = user.roles.map((roleId) => ({
          user_id: data.user!.id,
          role_id: roleId,
        }));

        const { error: rolesError } = await supabase
          .from('user_roles')
          .insert(roleAssignments);

        if (rolesError) {
          console.error(`   ⚠️  Role assignment failed: ${rolesError.message}`);
        } else {
          console.log(`   ✓ Assigned ${user.roles.length} role(s)`);
        }
      }

      created++;
    } catch (error) {
      console.error(`   ❌ Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      failed++;
    }
  }

  console.log(`\n✅ Summary:`);
  console.log(`   Created: ${created}`);
  console.log(`   Skipped: ${skipped}`);
  console.log(`   Failed: ${failed}`);

  if (created > 0) {
    console.log(
      `\n🎉 Test users created! You can now login at /login with email: test.local password: Test1234!`,
    );
  }

  process.exit(failed > 0 ? 1 : 0);
}

createSeedUsers().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
