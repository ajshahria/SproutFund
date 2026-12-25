import { Footer } from "@/components/layout/Footer";
import { Sidebar } from "@/components/layout/Sidebar";
import { TopBar } from "@/components/layout/TopBar";
import { PrivateRoute } from "@/guards/PrivateRoute";

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <PrivateRoute>
      <TopBar />
      <div className="flex flex-1">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </div>
    </PrivateRoute>
  );
}
