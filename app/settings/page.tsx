"use client";

import { useSession } from "next-auth/react";
import { signOut } from "next-auth/react";
import AuthenticatedLayout from "@/components/AuthenticatedLayout";
import { useToast } from "@/components/Toast";

export default function SettingsPage() {
  const { data: session } = useSession();
  const { showToast } = useToast();

  return (
    <AuthenticatedLayout headerTitle="Settings">
      <div className="space-y-6">
        {/* Account Settings */}
        <div className="rounded-lg bg-white p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Account Settings
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="email"
                value={session?.user?.email || ""}
                disabled
                className="block w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                User ID
              </label>
              <input
                type="text"
                value={session?.user?.id || ""}
                disabled
                className="block w-full rounded-md border border-gray-300 bg-gray-50 px-3 py-2 text-sm text-gray-500"
              />
            </div>
          </div>
        </div>

        {/* Preferences */}
        <div className="rounded-lg bg-white p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Preferences
          </h2>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Dark Mode
                </label>
                <p className="text-xs text-gray-500 mt-1">
                  Toggle dark mode (coming soon)
                </p>
              </div>
              <button
                disabled
                className="relative inline-flex h-6 w-11 flex-shrink-0 cursor-not-allowed rounded-full border-2 border-transparent bg-gray-200 transition-colors duration-200 ease-in-out"
              >
                <span className="translate-x-0 pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out" />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Email Notifications
                </label>
                <p className="text-xs text-gray-500 mt-1">
                  Receive email updates (coming soon)
                </p>
              </div>
              <button
                disabled
                className="relative inline-flex h-6 w-11 flex-shrink-0 cursor-not-allowed rounded-full border-2 border-transparent bg-gray-200 transition-colors duration-200 ease-in-out"
              >
                <span className="translate-x-0 pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out" />
              </button>
            </div>
          </div>
        </div>

        {/* Data Management */}
        <div className="rounded-lg bg-white p-6 shadow-sm border border-gray-100">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Data Management
          </h2>
          <div className="space-y-3">
            <button
              disabled
              className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Export All Snippets (coming soon)
            </button>
            <button
              disabled
              className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Import Snippets (coming soon)
            </button>
          </div>
        </div>

        {/* Danger Zone */}
        <div className="rounded-lg bg-white p-6 shadow-sm border border-red-200 bg-red-50">
          <h2 className="text-lg font-semibold text-red-900 mb-4">
            Danger Zone
          </h2>
          <div className="space-y-3">
            <button
              onClick={() => {
                if (confirm("Are you sure you want to delete all your snippets? This action cannot be undone.")) {
                  // Implement delete all functionality
                  showToast("This feature is not yet implemented", "info");
                }
              }}
              className="w-full rounded-md border border-red-300 bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 transition-colors"
            >
              Delete All Snippets
            </button>
            <button
              onClick={() => {
                signOut({ callbackUrl: "/auth/signin" });
              }}
              className="w-full rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </AuthenticatedLayout>
  );
}
