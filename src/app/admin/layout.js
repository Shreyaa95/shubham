export const metadata = {
  title: "Command Center // Admin",
  robots: {
    index: false,
    follow: false,
    nocache: true,
  },
};

export default function AdminRootLayout({ children }) {
  return (
    <div className="min-h-screen bg-[#05060f] text-[#eaf6ff]">{children}</div>
  );
}
