import "./globals.css";
export const metadata = { title: "Campaign Planner | Connected University" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body className="min-h-screen bg-slate-50 text-slate-900">
    <header className="bg-teal-950 px-8 py-5 font-semibold text-white">Connected University</header>
    {children}
  </body></html>;
}
