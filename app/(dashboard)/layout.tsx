
import AppSidebar from "@/app/components/layout/AppSidebar";
import AppHeader from "@/app/components/layout/AppHeader";
import MobileNavigation from "@/app/components/layout/MobileNavigation";

export default function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="app-shell">
      <AppSidebar />

      <div className="main-area">
        <AppHeader />

        <main className="page-content">
          {children}
        </main>
      </div>

      <MobileNavigation />
    </div>
  );
}
