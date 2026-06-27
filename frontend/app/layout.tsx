import "./globals.css";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "@/lib/theme";

export const metadata = {
  title: "API Client Platform",
  description: "A Postman-style API client — build, send, and inspect HTTP requests.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ThemeProvider>
          {children}
          <Toaster position="bottom-right" toastOptions={{ style: { background: "#262626", color: "#ECECEC", border: "1px solid #3A3A3A" } }} />
        </ThemeProvider>
      </body>
    </html>
  );
}
