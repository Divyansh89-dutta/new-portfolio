import type { Metadata, Viewport } from "next";
import { Big_Shoulders, Hanken_Grotesk, Yellowtail } from "next/font/google";
import Shell from "@/components/Shell";
import "./globals.css";

const display = Big_Shoulders({ subsets: ["latin"], weight: "900", variable: "--f-display" });
const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--f-body" });
const script = Yellowtail({ subsets: ["latin"], weight: "400", variable: "--f-script" });

export const metadata: Metadata = {
  title: "Divyansh Duttaroy — Full Stack Software Engineer",
  description: "I don't just write code. I build experiences. Full-stack projects, case studies and a playable game by Divyansh Duttaroy.",
};
export const viewport: Viewport = { themeColor: "#08090B" };

// Runs before first paint so the hero never flashes ahead of the opening sequence. The timer guarantees content if scripts fail.
const intro = `try{if(location.pathname==="/"&&!location.hash&&!sessionStorage.getItem("dd-intro")&&!matchMedia("(prefers-reduced-motion: reduce)").matches){var h=document.documentElement;h.classList.add("intro");setTimeout(function(){h.classList.remove("intro")},8000)}}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} ${script.variable}`} suppressHydrationWarning>
      {/* extensions add attributes to body before hydration */}
      <body suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: intro }} />
        <Shell>{children}</Shell>
      </body>
    </html>
  );
}
