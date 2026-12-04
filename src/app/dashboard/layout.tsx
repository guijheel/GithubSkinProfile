import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardSidebar } from "@/components/dashboard/sidebar";
import { DashboardTopbar } from "@/components/dashboard/topbar";
import { getCurrentUser } from "@/lib/session";
import { db } from "@/lib/db";
import { I18nProvider } from "@/i18n/provider";
import { getServerI18n } from "@/i18n/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const connection = await db.gitHubConnection
    .findUnique({ where: { userId: user.id }, select: { id: true } })
    .catch(() => null);
  const { locale } = await getServerI18n();

  return (
    <I18nProvider initialLocale={locale}>
      <div className="min-h-screen bg-background">
        <DashboardSidebar />
        <div className="lg:ps-[248px]">
          <DashboardTopbar
            username={user.username}
            avatar={user.avatar}
            name={user.name}
            connected={Boolean(connection)}
          />
          <main id="main" className="mx-auto max-w-[1400px] px-4 pb-16 pt-6 sm:px-6 lg:px-8">
            {children}
          </main>
        </div>
      </div>
    </I18nProvider>
  );
}
