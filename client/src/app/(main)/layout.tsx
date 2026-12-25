export default function MainLayout({ children }: LayoutProps<"/">) {
  return <main className="flex-1">{children}</main>;
}
