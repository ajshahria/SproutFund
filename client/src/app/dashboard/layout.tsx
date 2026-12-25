import { PrivateRoute } from "@/guards/PrivateRoute";

export default function DashboardLayout({
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <PrivateRoute>
      <main className="flex-1">{children}</main>
    </PrivateRoute>
  );
}
